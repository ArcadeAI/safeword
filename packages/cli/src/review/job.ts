import { type ChildProcess, spawn, spawnSync } from 'node:child_process';
import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import {
  closeSync,
  existsSync,
  fstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync,
  writeSync,
} from 'node:fs';
import { homedir } from 'node:os';
import nodePath from 'node:path';

import type { ProgressReporter } from '../cli-protocol/handler.js';
import { createBestEffortByteSink } from '../cli-protocol/policy.js';
import { type CliResult, createResult, type NextAction } from '../cli-protocol/result.js';
import {
  executionPlanReviewIdentity,
  hasExecutionPlanDeliveryChecklist,
} from '../execution-plan/review-identity.js';
import { computeSkipMask, parseHeading } from '../utils/markdown-sections.js';
import { parseTicketMetadata } from '../utils/ticket-metadata.js';
import { retryCommand } from './command.js';
import {
  isReviewKind,
  type PlanningCorrectionFinding,
  type RedExecutionRequest,
  type ReviewerOutput,
  type ReviewFailure,
  type ReviewKind,
  type ReviewPacket,
  type ReviewPacketFile,
  type SupportedReviewAuthor,
} from './contract.js';
import { hostContinuationCompletion, terminalSafeReviewerText } from './coordinator.js';
import { validateExecutionPlanOutput } from './execution-plan-output.js';
import { intakeReceipt, needsIndependentIntakeReview } from './intake-receipt.js';
import { type PlanningContractUse, prepareReviewPacket, toReviewPath } from './packet.js';
import {
  isPendingReviewDecision,
  type PendingReviewDecision,
  reviewDispositionFindingFingerprint,
} from './planning-accepted-boundary.js';
import {
  createPlanningReviewIdentity,
  hasPlanningCorrectionEvidence,
  type PlanningDecisionBasis,
  planningDecisionBasis,
  productParentContextIdentity,
} from './planning-context-identity.js';
import { isPlanningReviewIdentity, type PlanningReviewIdentity } from './planning-role-context.js';
import {
  hasRequiredPlanningEvidence,
  hasValidReviewerOutputBody,
  reconcilePlanContract,
  reviewWorkerRunBoundMs,
} from './runtime.js';

type ReviewJobState = 'launching' | 'running' | 'completed' | 'failed' | 'canceled';
type WorkerInspection = 'match' | 'mismatch' | 'unavailable';

interface ReviewJobRecord {
  readonly schema_version: 1;
  readonly id: string;
  readonly state: ReviewJobState;
  readonly kind: ReviewKind;
  readonly targets: readonly string[];
  readonly context?: readonly string[];
  readonly execution?: RedExecutionRequest;
  readonly source_fingerprint: string;
  readonly review_identity?: PlanningReviewIdentity;
  readonly planning_decisions?: Readonly<Record<string, string>>;
  readonly pending_corrections?: readonly PlanningCorrectionFinding[];
  readonly started_at: string;
  readonly updated_at: string;
  readonly deadline_at?: string;
  readonly pid?: number;
  readonly result?: CliResult;
  readonly integrity?: string;
}

const COURTESY_WAIT_MS = 75_000;
const POLL_INTERVAL_MS = 100;
const WORKER_INSPECTION_INTERVAL_MS = 1000;
const JOB_LOCK_WAIT_MS = 2000;

function jobsDirectory(cwd: string): string {
  return nodePath.join(cwd, '.safeword', 'state', 'reviews');
}

function jobPath(cwd: string, id: string): string {
  if (!isJobId(id)) throw new Error('invalid review job id');
  return nodePath.join(jobsDirectory(cwd), `${id}.json`);
}

function integrityKeyPath(): string {
  const testRoot = process.env.SAFEWORD_REVIEW_KEY_ROOT;
  const stateRoot =
    process.env.NODE_ENV === 'test' && testRoot !== undefined
      ? testRoot
      : (process.env.XDG_STATE_HOME ?? nodePath.join(homedir(), '.local', 'state'));
  return nodePath.join(stateRoot, 'safeword', 'review-integrity.key');
}

/** Whether review jobs can be authenticated without creating observe-time state. */
export function reviewIntegrityKeyExists(): boolean {
  return existsSync(integrityKeyPath());
}

function readOrCreateIntegrityKey(): Buffer {
  const keyPath = integrityKeyPath();
  try {
    return decodeIntegrityKey(readFileSync(keyPath, 'utf8'));
  } catch {
    mkdirSync(nodePath.dirname(keyPath), { recursive: true, mode: 0o700 });
    const key = randomBytes(32);
    try {
      const descriptor = openSync(keyPath, 'wx', 0o600);
      try {
        writeFileSync(descriptor, `${key.toString('hex')}\n`);
      } finally {
        closeSync(descriptor);
      }
      return key;
    } catch (error) {
      if (!isFileExistsError(error)) throw error;
      return decodeIntegrityKey(readFileSync(keyPath, 'utf8'));
    }
  }
}

function decodeIntegrityKey(value: string): Buffer {
  const encoded = value.trim();
  if (!/^[a-f\d]{64}$/u.test(encoded)) throw new Error('invalid review integrity key');
  return Buffer.from(encoded, 'hex');
}

function unsignedRecord(record: ReviewJobRecord): Omit<ReviewJobRecord, 'integrity'> {
  // eslint-disable-next-line sonarjs/no-unused-vars -- destructuring is the typed omission seam
  const { integrity: _integrity, ...unsigned } = record;
  return unsigned;
}

function recordIntegrity(cwd: string, record: ReviewJobRecord): string {
  return createHmac('sha256', readOrCreateIntegrityKey())
    .update(realpathSync.native(cwd))
    .update('\0')
    .update(JSON.stringify(unsignedRecord(record)))
    .digest('hex');
}

function hasValidIntegrity(cwd: string, record: ReviewJobRecord): boolean {
  if (record.integrity === undefined || !/^[a-f\d]{64}$/u.test(record.integrity)) return false;
  try {
    const actual = Buffer.from(record.integrity, 'hex');
    const expected = Buffer.from(recordIntegrity(cwd, record), 'hex');
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

function withRecordIntegrity(cwd: string, record: ReviewJobRecord): ReviewJobRecord {
  const unsigned = { ...record, integrity: undefined };
  return { ...unsigned, integrity: recordIntegrity(cwd, unsigned) };
}

export function scenarioDecisionTag(cwd: string, content: string): string {
  return createHmac('sha256', readOrCreateIntegrityKey())
    .update(realpathSync.native(cwd))
    .update('\0scenario-handoff\0')
    .update(content)
    .digest('hex');
}

/** Bind a completed CKWE2D replay to the same profile-owned review key. */
export function retrospectiveCloseTag(cwd: string, content: string): string {
  return createHmac('sha256', readOrCreateIntegrityKey())
    .update(realpathSync.native(cwd))
    .update('\0retrospective-close\0')
    .update(content)
    .digest('hex');
}

export function validRetrospectiveCloseTag(cwd: string, content: string, tag: string): boolean {
  if (!/^[a-f\d]{64}$/u.test(tag)) return false;
  try {
    return timingSafeEqual(
      Buffer.from(tag, 'hex'),
      Buffer.from(retrospectiveCloseTag(cwd, content), 'hex'),
    );
  } catch {
    return false;
  }
}

interface LedgerFingerprintContext {
  readonly context: readonly string[];
  readonly missing: boolean;
}

function ledgerFingerprintContext(
  cwd: string,
  targets: readonly string[],
  context: readonly string[],
  execution?: RedExecutionRequest,
): LedgerFingerprintContext {
  if (execution === undefined) return { context, missing: false };

  const canonicalRoot = realpathSync.native(cwd);
  const ledgerPath = nodePath.resolve(canonicalRoot, execution.ledger);
  if (pathEscapes(canonicalRoot, ledgerPath)) {
    throw new Error(`Executable RED ledger escapes the project: ${execution.ledger}`);
  }

  const missing = !existsSync(ledgerPath);
  const included = [...targets, ...context].some(
    target => nodePath.resolve(canonicalRoot, target) === ledgerPath,
  );
  return {
    context: included || missing ? context : [...context, execution.ledger],
    missing,
  };
}

function planningFingerprintContext(
  packet: Parameters<typeof productParentContextIdentity>[0],
  planningIdentity: PlanningReviewIdentity | undefined,
): ReadonlyMap<string, string> | undefined {
  if (planningIdentity === undefined) return productParentContextIdentity(packet);
  // The complete identity already binds each role's semantic digest. Hashing its
  // captured raw bytes again would turn cosmetic changes into false staleness.
  return new Map(
    planningIdentity.dependencies.map(source => [source.path, 'planning-role-dependency']),
  );
}

function planningIdentityFingerprint(identity: PlanningReviewIdentity | undefined): string {
  return identity === undefined ? '' : `planning-review-identity-v1\0${JSON.stringify(identity)}\0`;
}

function representationDomain(packet: ReviewPacket): string {
  return packet.logical_files.some(file => file.representation !== undefined)
    ? 'represented-review-packet-v1\0'
    : '';
}

function fileFingerprint(file: ReviewPacketFile, content: string, domain: string): string {
  // Normal packets retain their historical identity. Represented packets use
  // a distinct domain and unambiguous framing for every file, including context.
  return domain === ''
    ? `${file.path}\0${content}`
    : JSON.stringify({ path: file.path, content, representation: file.representation });
}

function packetWithTicketPreimage(
  packet: ReviewPacket,
  preimage: { readonly path: string; readonly content: string } | undefined,
): ReviewPacket {
  if (preimage === undefined) return packet;
  return {
    ...packet,
    logical_files: packet.logical_files.map(file =>
      file.path === preimage.path ? { ...file, content: preimage.content } : file,
    ),
    context_files: packet.context_files?.map(file =>
      file.path === preimage.path ? { ...file, content: preimage.content } : file,
    ),
  };
}

function reviewIdentity(
  cwd: string,
  kind: ReviewKind,
  targets: readonly string[],
  context: readonly string[],
  options: {
    readonly execution?: RedExecutionRequest;
    readonly planningContractUse: PlanningContractUse;
    readonly ticketPreimage?: { readonly path: string; readonly content: string };
  },
): {
  fingerprint: string;
  excludedTargets: readonly string[];
  reviewIdentity?: PlanningReviewIdentity;
  decisionBasis?: PlanningDecisionBasis;
} {
  const { execution, planningContractUse } = options;
  // A GREEN receipt is bound to the reviewed scenario's ledger block, not just
  // its human-readable label. Other scenarios share this progress ledger, so
  // their later GREEN/REFACTOR updates are outputs rather than proof inputs.
  const ledger = ledgerFingerprintContext(cwd, targets, context, execution);
  const prepared = prepareReviewPacket(cwd, kind, targets, ledger.context, {
    allowMissingExecutableRedAttestation: true,
    planningContractUse,
  });
  try {
    const packet = packetWithTicketPreimage(prepared.packet, options.ticketPreimage);
    const planningIdentity = createPlanningReviewIdentity(packet);
    const projectedContext = planningFingerprintContext(packet, planningIdentity);
    const hash = createHash('sha256');
    const domain = representationDomain(prepared.packet);
    hash.update(domain);
    hash.update(`kind\0${kind}\0`);
    hash.update(planningIdentityFingerprint(planningIdentity));
    if (execution !== undefined) hash.update(`execution\0${JSON.stringify(execution)}\0`);
    if (ledger.missing) hash.update('ledger\0missing\0');
    const executionPlanTarget =
      kind === 'plan-execution'
        ? prepared.packet.logical_files.find(file =>
            hasExecutionPlanDeliveryChecklist(file.content),
          )
        : undefined;
    const executionPlanFingerprint =
      executionPlanTarget === undefined
        ? undefined
        : executionPlanReviewIdentity(executionPlanTarget.content, cwd);
    for (const [section, files] of [
      ['targets', packet.logical_files],
      ['context', packet.context_files ?? []],
    ] as const) {
      hash.update(`${section}\0${files.length}\0`);
      for (const file of files) {
        const content = reviewFingerprintContent(section, file.path, file.content, {
          projectedContext,
          executionPlanTargetPath: executionPlanTarget?.path,
          executionPlanFingerprint,
          executableRedScenario: executableRedScenarioForFile(cwd, file.path, execution),
        });
        hash.update(fileFingerprint(file, content, domain));
        hash.update('\0');
      }
    }
    return {
      fingerprint: hash.digest('hex'),
      excludedTargets: prepared.excludedTargets,
      reviewIdentity: planningIdentity,
      decisionBasis: ['plan-implementation', 'plan-execution'].includes(kind)
        ? planningDecisionBasis(packet.logical_files)
        : undefined,
    };
  } finally {
    prepared.cleanup();
  }
}

interface ReviewFingerprintOptions {
  readonly projectedContext?: ReadonlyMap<string, string>;
  readonly executionPlanTargetPath?: string;
  readonly executionPlanFingerprint?: string;
  readonly executableRedScenario?: string;
}

function fingerprint(
  cwd: string,
  kind: ReviewKind,
  targets: readonly string[],
  context: readonly string[] = [],
  execution?: RedExecutionRequest,
): string {
  return reviewIdentity(cwd, kind, targets, context, { execution, planningContractUse: 'dispatch' })
    .fingerprint;
}

function reviewFingerprintContent(
  section: 'targets' | 'context',
  path: string,
  content: string,
  options: ReviewFingerprintOptions,
): string {
  if (
    section === 'targets' &&
    path === options.executionPlanTargetPath &&
    options.executionPlanFingerprint !== undefined
  ) {
    return options.executionPlanFingerprint;
  }
  if (options.executableRedScenario !== undefined) {
    return executableRedLedgerIdentity(content, options.executableRedScenario);
  }
  if (section === 'context') return options.projectedContext?.get(path) ?? content;
  return content;
}

function executableRedScenarioForFile(
  cwd: string,
  file: string,
  execution: RedExecutionRequest | undefined,
): string | undefined {
  if (execution === undefined) return undefined;
  return nodePath.resolve(cwd, file) === nodePath.resolve(cwd, execution.ledger)
    ? execution.scenario
    : undefined;
}

interface LedgerHeading {
  readonly index: number;
  readonly level: number;
  readonly text: string;
  readonly line: string;
}

function ledgerHeadings(lines: readonly string[], skipped: readonly boolean[]): LedgerHeading[] {
  return lines.flatMap((line, index) => {
    if (skipped.at(index) === true) return [];
    const heading = parseHeading(line);
    return heading === undefined ? [] : [{ index, line, ...heading }];
  });
}

function executableRedLedgerIdentity(content: string, scenario: string): string {
  const lines = content.split('\n');
  const skipped = computeSkipMask(lines);
  const headings = ledgerHeadings(lines, skipped);
  const featureSources = lines.filter(
    (line, index) =>
      skipped.at(index) !== true && /^\s*(?:\*\*)?Feature source:(?:\*\*)?\s*`[^`]+`/iu.test(line),
  );
  const matches = headings.filter(heading => heading.text === scenario);

  // Missing or duplicate bindings are ambiguous. Hash the whole ledger so no
  // normalization can make a stale receipt look current.
  if (matches.length !== 1) return content;
  const [match] = matches;
  if (match === undefined) return content;
  const end =
    headings.find(heading => heading.index > match.index && heading.level <= match.level)?.index ??
    lines.length;
  const parent = headings.findLast(
    heading => heading.index < match.index && heading.level < match.level,
  );
  const rule = parent?.text.startsWith('Rule:') === true ? parent.line : undefined;
  return [
    ...featureSources,
    ...(rule === undefined ? [] : [rule]),
    ...lines.slice(match.index, end),
  ].join('\n');
}

function pathEscapes(root: string, candidate: string): boolean {
  const relative = nodePath.relative(root, candidate);
  return (
    relative === '..' || relative.startsWith(`..${nodePath.sep}`) || nodePath.isAbsolute(relative)
  );
}

function writeJob(cwd: string, record: ReviewJobRecord): ReviewJobRecord {
  const secured = withRecordIntegrity(cwd, record);
  if (!isReviewJobRecord(secured)) throw new Error('invalid review job record');
  const directory = jobsDirectory(cwd);
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const destination = jobPath(cwd, secured.id);
  const temporary = `${destination}.${process.pid}.tmp`;
  writeFileSync(temporary, `${JSON.stringify(secured)}\n`, { mode: 0o600 });
  renameSync(temporary, destination);
  return secured;
}

function withJobLock<T>(cwd: string, id: string, operation: () => T): T {
  return withFileLock(`${jobPath(cwd, id)}.lock`, operation);
}

export function withFileLock<T>(lock: string, operation: () => T): T {
  const deadline = Date.now() + JOB_LOCK_WAIT_MS;
  let descriptor: number | undefined;
  while (descriptor === undefined) {
    try {
      descriptor = openSync(lock, 'wx', 0o600);
      try {
        writeFileSync(descriptor, String(process.pid));
      } catch (error) {
        closeSync(descriptor);
        descriptor = undefined;
        try {
          unlinkSync(lock);
        } catch {
          // The failed lock may already have been removed.
        }
        throw error;
      }
    } catch (error) {
      if (!isFileExistsError(error) || Date.now() >= deadline) throw error;
      recoverStaleLock(lock);
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10);
    }
  }
  try {
    return operation();
  } finally {
    const ownedLock = fstatSync(descriptor);
    closeSync(descriptor);
    try {
      const currentLock = statSync(lock);
      if (currentLock.dev === ownedLock.dev && currentLock.ino === ownedLock.ino) unlinkSync(lock);
    } catch {
      // A stale-lock recovery may already have removed this lock.
    }
  }
}

function recoverStaleLock(lock: string): void {
  try {
    const inspected = statSync(lock);
    const owner = Number(readFileSync(lock, 'utf8'));
    const invalidOwnerIsOld =
      !isProcessId(owner) && Date.now() - statSync(lock).mtimeMs >= JOB_LOCK_WAIT_MS;
    if ((isProcessId(owner) && !processExists(owner)) || invalidOwnerIsOld) {
      const current = statSync(lock);
      if (current.dev === inspected.dev && current.ino === inspected.ino) unlinkSync(lock);
    }
  } catch {
    // Another process may have released or replaced the lock while inspecting it.
  }
}

function isFileExistsError(error: unknown): boolean {
  return error instanceof Error && 'code' in error && error.code === 'EEXIST';
}

function updateActiveJob(
  cwd: string,
  id: string,
  update: (record: ReviewJobRecord) => ReviewJobRecord,
): ReviewJobRecord {
  return withJobLock(cwd, id, () => {
    const latest = readJob(cwd, id);
    if (latest.state !== 'launching' && latest.state !== 'running') return latest;
    const next = update(latest);
    return writeJob(cwd, next);
  });
}

function isReviewJobRecord(value: unknown): value is ReviewJobRecord {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const candidate = value as Record<string, unknown>;
  return hasReviewJobIdentity(candidate) && hasReviewJobLifecycle(candidate);
}

function hasMatchingPlanningIdentity(candidate: Record<string, unknown>): boolean {
  const identity = candidate.review_identity;
  if (identity === undefined) return true;
  return (
    isPlanningReviewIdentity(identity) &&
    identity.review_kind === candidate.kind &&
    JSON.stringify(identity.targets.map(target => target.path)) ===
      JSON.stringify(candidate.targets)
  );
}

function hasReviewJobContext(candidate: Record<string, unknown>): boolean {
  return (
    isOptional(candidate.context, isStringArray) &&
    isOptional(candidate.planning_decisions, isPlanningDecisions) &&
    isOptional(candidate.pending_corrections, hasPendingCorrections) &&
    hasMatchingPlanningIdentity(candidate)
  );
}

function hasReviewJobIdentity(candidate: Record<string, unknown>): boolean {
  const hasStrings = ['id', 'source_fingerprint', 'started_at', 'updated_at'].every(
    key => typeof candidate[key] === 'string',
  );
  return (
    candidate.schema_version === 1 &&
    hasStrings &&
    isStringArray(candidate.targets) &&
    hasReviewJobContext(candidate) &&
    (candidate.kind === 'executable-red'
      ? isRedExecutionRequest(candidate.execution)
      : candidate.execution === undefined) &&
    isOptional(
      candidate.deadline_at,
      value => typeof value === 'string' && Number.isFinite(Date.parse(value)),
    ) &&
    isReviewKind(candidate.kind)
  );
}

function isRedExecutionRequest(value: unknown): value is RedExecutionRequest {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const candidate = value as Record<string, unknown>;
  return (
    ['scenario', 'ledger', 'cwd', 'expectedFailure'].every(
      key => typeof candidate[key] === 'string' && candidate[key].length > 0,
    ) &&
    Array.isArray(candidate.argv) &&
    candidate.argv.length > 0 &&
    candidate.argv.every(argument => typeof argument === 'string') &&
    ['pure-contract', 'simulated-host', 'local-live-host', 'external-live-host'].includes(
      candidate.evidenceClass as string,
    ) &&
    Number.isSafeInteger(candidate.timeoutMs) &&
    (candidate.timeoutMs as number) > 0
  );
}

function hasReviewJobLifecycle(candidate: Record<string, unknown>): boolean {
  if (!isJobState(candidate.state)) return false;
  switch (candidate.state) {
    case 'launching':
    case 'running': {
      return isProcessId(candidate.pid) && candidate.result === undefined;
    }
    case 'completed': {
      return isCoherentTerminalResult(candidate, false);
    }
    case 'failed': {
      return isCoherentTerminalResult(candidate, true);
    }
    case 'canceled': {
      return candidate.result === undefined;
    }
  }
}

function isCoherentTerminalResult(candidate: Record<string, unknown>, failed: boolean): boolean {
  return (
    isCliResult(candidate.result) &&
    (candidate.result.state === 'failed') === failed &&
    hasContinuationJobIdentity(candidate) &&
    typeof candidate.integrity === 'string'
  );
}

// eslint-disable-next-line complexity -- Persisted continuation identity must bind the packet to this planning job.
function hasContinuationJobIdentity(record: Record<string, unknown>): boolean {
  const result = plainRecord(record.result);
  const data = plainRecord(result?.data);
  if (data?.status !== 'continuation_required') return true;
  const continuation = plainRecord(data.continuation);
  const packet = plainRecord(continuation?.packet);
  const logicalFiles = packet?.logical_files;
  const targets = record.targets;
  return (
    packet?.kind === record.kind &&
    (record.kind === 'scenario-gate' ||
      record.kind === 'plan-implementation' ||
      record.kind === 'plan-execution' ||
      (record.kind === 'quality-review' && packet?.planning_phase === 'product-plan')) &&
    Array.isArray(targets) &&
    Array.isArray(logicalFiles) &&
    JSON.stringify(logicalFiles.map(file => plainRecord(file)?.path)) === JSON.stringify(targets)
  );
}

function isOptional(value: unknown, predicate: (candidate: unknown) => boolean): boolean {
  return value === undefined || predicate(value);
}

function hasPendingCorrections(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.every(item => {
      const row = plainRecord(item);
      return (
        row !== undefined &&
        ['review_id', 'finding_fingerprint', 'finding_message', 'origin_agent'].every(
          key => typeof row[key] === 'string',
        ) &&
        Array.isArray(row.corrections)
      );
    })
  );
}

function isPlanningDecisions(value: unknown): boolean {
  const record = plainRecord(value);
  return record !== undefined && Object.values(record).every(item => typeof item === 'string');
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(item => typeof item === 'string');
}

function isProcessId(value: unknown): value is number {
  return Number.isSafeInteger(value) && Number(value) > 1;
}

function isJobState(value: unknown): value is ReviewJobState {
  return ['launching', 'running', 'completed', 'failed', 'canceled'].includes(String(value));
}

function isCliResult(value: unknown): value is CliResult {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const candidate = value as Record<string, unknown>;
  const state = candidate.state;
  const effects = candidate.effects;
  const data = candidate.data;
  const expectedOk = state !== 'failed';
  const expectedChanged = state === 'changed';
  const hasHeader =
    candidate.schemaVersion === 1 &&
    candidate.ok === expectedOk &&
    candidate.changed === expectedChanged;
  const hasState = ['healthy', 'changed', 'action_required', 'failed'].includes(String(state));
  const hasArrays = ['findings', 'errors', 'recovery', 'nextActions'].every(key =>
    Array.isArray(candidate[key]),
  );
  return (
    hasHeader && hasState && hasArrays && isEffects(effects) && isReviewResultData(data, state)
  );
}

function isEffects(value: unknown): boolean {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  return ['files', 'packages', 'configuration', 'network', 'destructive'].every(key =>
    Array.isArray((value as Record<string, unknown>)[key]),
  );
}

function isReviewResultData(value: unknown, state: unknown): boolean {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const data = value as Record<string, unknown>;
  if (!['review run', 'review status'].includes(String(data.command))) return false;
  if (typeof data.status !== 'string') return false;
  if (data.command === 'review status') return ['failed', 'stale'].includes(data.status);
  if (data.status === 'continuation_required') return isContinuationResultData(data, state);
  if (data.status !== 'approved' && data.status !== 'changes_requested')
    return ['blocked', 'existing_route', 'failed', 'stale'].includes(data.status);
  return isCompletedReviewData(data, state);
}

// eslint-disable-next-line complexity -- Every required field is part of the sealed continuation contract.
function isContinuationResultData(data: Record<string, unknown>, state: unknown): boolean {
  const continuation = plainRecord(data.continuation);
  const packet = plainRecord(continuation?.packet);
  const files = packet?.logical_files;
  return (
    state === 'action_required' &&
    data.review_policy === 'prefer' &&
    data.independence === 'none' &&
    ['claude', 'codex', 'cursor', 'opencode'].includes(String(data.author_agent)) &&
    ['fresh-context', 'self-review'].includes(String(continuation?.tier)) &&
    typeof continuation?.instructions === 'string' &&
    continuation.instructions.length > 0 &&
    packet?.schema_version === 1 &&
    typeof packet.dispatch_id === 'string' &&
    packet.dispatch_id.length > 0 &&
    Array.isArray(files) &&
    files.length > 0 &&
    files.every(
      file =>
        typeof plainRecord(file)?.path === 'string' &&
        typeof plainRecord(file)?.content === 'string',
    ) &&
    hasExhaustedRoutesForHostContinuation(data.review_routes)
  );
}

function hasExhaustedRoutesForHostContinuation(value: unknown): boolean {
  // Any planning review that no reviewer completed may continue on the host;
  // the routes are retained as evidence of what was tried, not as a gate.
  return Array.isArray(value) && value.every(route => plainRecord(route) !== undefined);
}

function isCompletedReviewData(data: Record<string, unknown>, state: unknown): boolean {
  const output = data.reviewer_output;
  if (typeof output !== 'object' || output === null || Array.isArray(output)) return false;
  const reviewer = output as Record<string, unknown>;
  const verdict = data.status === 'approved' ? 'approve' : 'request_changes';
  return (
    hasReviewerIdentity(reviewer) &&
    reviewer.verdict === verdict &&
    typeof reviewer.summary === 'string' &&
    Array.isArray(reviewer.findings) &&
    state === (data.status === 'approved' ? 'healthy' : 'action_required')
  );
}

function hasReviewerIdentity(reviewer: Record<string, unknown>): boolean {
  return (
    typeof reviewer.dispatch_id === 'string' &&
    reviewer.dispatch_id.length > 0 &&
    ['claude', 'codex', 'cursor', 'opencode'].includes(String(reviewer.reviewer_agent))
  );
}

function readJob(cwd: string, id: string): ReviewJobRecord {
  const parsed: unknown = JSON.parse(readFileSync(jobPath(cwd, id), 'utf8'));
  if (!isReviewJobRecord(parsed) || parsed.id !== id || !hasValidIntegrity(cwd, parsed))
    throw new Error('invalid review job record');
  return parsed;
}

function plainRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

interface HistoricalPlanApproval {
  readonly contractDigest: string;
  readonly completedAt: string;
  readonly author: string;
  readonly reviewer: string;
  readonly independence: string;
}

/** readJob checks the job signature, typed verdict and identity/target agreement. */
export function historicalPlanApproval(
  cwd: string,
  id: string,
  planPath: string,
  planDigest: string,
): HistoricalPlanApproval | undefined {
  const record = readJob(cwd, id);
  const identity = record.review_identity;
  if (record.state !== 'completed' || identity?.review_kind !== 'plan-implementation')
    return undefined;
  const [target] = identity.targets;
  if (identity.targets.length !== 1 || target?.path !== planPath || target.digest !== planDigest)
    return undefined;
  const data = plainRecord(record.result?.data);
  const provenance = approvedPlanReviewer(data);
  if (!provenance) return undefined;
  return {
    ...provenance,
    contractDigest: identity.canonical_contract_digest,
    completedAt: record.updated_at,
  };
}

function approvedPlanReviewer(
  data: Record<string, unknown> | undefined,
): Pick<HistoricalPlanApproval, 'author' | 'reviewer' | 'independence'> | undefined {
  const output = plainRecord(data?.reviewer_output);
  if (
    data?.status !== 'approved' ||
    !output ||
    !hasValidReviewerOutputBody(output, 'plan-implementation')
  )
    return undefined;
  const { author_agent: author, actual_reviewer: reviewer, independence } = data;
  if (
    typeof author !== 'string' ||
    typeof reviewer !== 'string' ||
    typeof independence !== 'string' ||
    output.reviewer_agent !== reviewer
  )
    return undefined;
  return { author, reviewer, independence };
}

function authenticatedTerminalReceipt(
  cwd: string,
  id: string,
):
  | {
      readonly kind: ReviewKind;
      readonly targets: readonly string[];
      readonly result: unknown;
    }
  | undefined {
  try {
    const parsed: unknown = JSON.parse(readFileSync(jobPath(cwd, id), 'utf8'));
    const candidate = plainRecord(parsed);
    if (
      candidate?.id !== id ||
      candidate.state !== 'completed' ||
      !hasReviewJobIdentity(candidate) ||
      !hasValidIntegrity(cwd, candidate as unknown as ReviewJobRecord)
    ) {
      return undefined;
    }
    return {
      kind: candidate.kind as ReviewKind,
      targets: candidate.targets as readonly string[],
      result: candidate.result,
    };
  } catch {
    return undefined;
  }
}

/** Read authenticated terminal receipt data without requiring a valid reviewer payload. */
function authenticatedReviewReceiptData(
  cwd: string,
  id: string,
): Record<string, unknown> | undefined {
  const receipt = authenticatedTerminalReceipt(cwd, id);
  const result = plainRecord(receipt?.result);
  const data = plainRecord(result?.data);
  if (receipt === undefined || data === undefined) return undefined;
  return {
    ...data,
    review_id: id,
    review_kind: receipt.kind,
    review_targets: receipt.targets,
  };
}

function pendingResult(record: ReviewJobRecord): CliResult {
  return createResult({
    state: 'action_required',
    findings: [
      {
        code: 'REVIEW_PENDING',
        message:
          record.kind === 'quality-review' &&
          record.review_identity?.targets.length === 1 &&
          record.review_identity.targets[0]?.path.endsWith('/spec.md')
            ? 'The Product Plan review is pending. Stay in intake. Run the returned status command before writing scenarios, tests, or code.'
            : 'The independent review is still working in the background. Collect its result when it finishes.',
        severity: 'info',
      },
    ],
    nextActions: [
      {
        command: reviewStatusCommand(record.id),
        mutates: false,
        requiresHuman: false,
      },
    ],
    data: {
      command: 'review run',
      status: 'pending',
      review_id: record.id,
      started_at: record.started_at,
    },
  });
}

function shellQuote(value: string): string {
  if (/^[\w./-]+$/u.test(value)) return value;
  return `'${value.replaceAll("'", "'\"'\"'")}'`;
}

function reviewStatusCommand(id: string): string {
  return `${shellQuote(process.execPath)} ${shellQuote(cliEntrypoint())} review status ${id}`;
}

/**
 * Planning sources whose recorded digest differs from the current identity, so
 * a stale result can say what changed instead of sending the agent to diff
 * files itself (issue #5766). Empty when either identity is unavailable.
 */
export function changedPlanningSources(
  recorded: PlanningReviewIdentity | undefined,
  current: PlanningReviewIdentity | undefined,
): readonly string[] {
  if (recorded === undefined || current === undefined) return [];
  const before = planningSourceDigests(recorded);
  const after = planningSourceDigests(current);
  return [...new Set([...before.keys(), ...after.keys()])].filter(
    key => before.get(key) !== after.get(key),
  );
}

function planningSourceDigests(identity: PlanningReviewIdentity): ReadonlyMap<string, string> {
  return new Map([
    ...identity.targets.map(target => [`target ${target.path}`, target.digest] as const),
    ...identity.dependencies.map(
      source => [`${source.role} ${source.path}`, source.semantic_digest] as const,
    ),
  ]);
}

function staleMessage(changed: readonly string[]): string {
  return changed.length === 0
    ? 'The reviewed source changed after this review started; run a fresh review.'
    : `The reviewed source changed after this review started (${changed.join(', ')}); run a fresh review.`;
}

function staleResult(record: ReviewJobRecord, changed: readonly string[] = []): CliResult {
  return createResult({
    state: 'action_required',
    findings: [
      {
        code: 'REVIEW_STALE',
        message: staleMessage(changed),
        severity: 'warning',
      },
    ],
    nextActions: [
      {
        command: retryCommand(record.kind, record.targets, record.context, record.execution),
        mutates: true,
        requiresHuman: false,
      },
    ],
    data: {
      command: 'review status',
      status: 'stale',
      review_id: record.id,
      ...(record.review_identity !== undefined && { review_identity: record.review_identity }),
    },
  });
}

function currentResult(cwd: string, record: ReviewJobRecord): CliResult {
  if (isActiveJobPastDeadline(record)) return failTimedOutJob(cwd, record);
  if (record.state === 'launching') {
    if (record.pid !== undefined && processExists(record.pid)) return pendingResult(record);
    return failExitedJob(cwd, record);
  }
  if (record.state === 'running') {
    if (workerDefinitelyMismatches(record)) {
      return failExitedJob(cwd, record);
    }
    return pendingResult(record);
  }
  return terminalResult(cwd, record);
}

function isActiveJobPastDeadline(record: ReviewJobRecord): boolean {
  if (record.state !== 'launching' && record.state !== 'running') return false;
  const deadline = record.deadline_at === undefined ? NaN : Date.parse(record.deadline_at);
  return Number.isFinite(deadline) && Date.now() >= deadline;
}

function failActiveJob(
  cwd: string,
  record: ReviewJobRecord,
  error: { readonly code: string; readonly message: string },
): CliResult {
  const failed = createResult({
    state: 'failed',
    errors: [{ code: error.code, message: error.message, retryable: true }],
    data: { command: 'review status', status: 'failed', review_id: record.id },
  });
  const latest = updateActiveJob(cwd, record.id, current => ({
    ...current,
    state: 'failed',
    result: failed,
    updated_at: new Date().toISOString(),
  }));
  return latest.state === 'failed' && latest.result === failed
    ? failed
    : terminalResult(cwd, latest);
}

function failTimedOutJob(cwd: string, record: ReviewJobRecord): CliResult {
  if (record.pid !== undefined && inspectReviewWorker(record.pid, record.id) === 'match') {
    terminateReviewWorker(record.pid);
  }
  return failActiveJob(cwd, record, {
    code: 'REVIEW_WORKER_TIMED_OUT',
    message: 'The background review worker exceeded its deadline before recording a result.',
  });
}

function failExitedJob(cwd: string, record: ReviewJobRecord): CliResult {
  return failActiveJob(cwd, record, {
    code: 'REVIEW_WORKER_EXITED',
    message: 'The background review worker exited before recording a result.',
  });
}

// A signed acceptance may append exactly one decision to its reviewed ticket.
// Restore the authenticated preimage only while checking the reviews it names.
interface ScenarioDecisionPreimage {
  ticket: string;
  stage: string;
  logged?: string;
  originalTicket?: string;
  revision?: { ids?: string[]; files?: Record<string, string> };
}

function scenarioTicketDigest(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

function scenarioPreimageMatches(
  decision: ScenarioDecisionPreimage,
  ticket: string,
  record: ReviewJobRecord,
  current: string,
): boolean {
  if (decision.ticket !== ticket || !['recording', 'accepted'].includes(decision.stage))
    return false;
  if (!decision.revision?.ids?.includes(record.id) || typeof decision.originalTicket !== 'string')
    return false;
  return (
    scenarioTicketDigest(decision.originalTicket) === decision.revision.files?.[ticket] &&
    scenarioTicketDigest(current) === decision.logged
  );
}

// A false result means the signed state is absent or invalid.
// eslint-disable-next-line sonarjs/function-return-type -- false is the fail-closed sentinel.
function ticketPreimageForReview(cwd: string, ticket: string, record: ReviewJobRecord) {
  try {
    const key = createHash('sha256').update(ticket).digest('hex');
    const file = nodePath.join(cwd, '.safeword/state/scenario-handoff', key, 'decision.json');
    const envelope = JSON.parse(readFileSync(file, 'utf8')) as { body: string; tag: string };
    if (
      typeof envelope.body !== 'string' ||
      scenarioDecisionTag(cwd, envelope.body) !== envelope.tag
    )
      return false;
    const decision = JSON.parse(envelope.body) as ScenarioDecisionPreimage;
    const current = readFileSync(nodePath.join(cwd, ticket), 'utf8');
    if (
      !scenarioPreimageMatches(decision, ticket, record, current) ||
      decision.originalTicket === undefined
    )
      return false;
    return { path: toReviewPath(ticket), content: decision.originalTicket };
  } catch {
    return false;
  }
}

// eslint-disable-next-line sonarjs/function-return-type -- false is the fail-closed sentinel.
function acceptedScenarioTicketPreimage(cwd: string, record: ReviewJobRecord) {
  if (record.kind !== 'quality-review' && record.kind !== 'scenario-gate') return false;
  const inputs = [
    ...record.targets,
    ...(record.context ?? []),
    ...(record.review_identity?.dependencies.map(source => source.path) ?? []),
  ];
  for (const input of inputs) {
    if (nodePath.basename(input) !== 'ticket.md') continue;
    const canonicalRoot = realpathSync.native(cwd);
    const canonicalTicket = realpathSync.native(nodePath.resolve(cwd, input));
    if (pathEscapes(canonicalRoot, canonicalTicket)) continue;
    const ticket = nodePath.relative(canonicalRoot, canonicalTicket);
    const preimage = ticketPreimageForReview(cwd, ticket, record);
    if (preimage !== false) return preimage;
  }
  return false;
}

function acceptedScenarioResult(cwd: string, record: ReviewJobRecord): CliResult | undefined {
  const ticketPreimage = acceptedScenarioTicketPreimage(cwd, record);
  if (ticketPreimage === false || record.result === undefined) return;
  const accepted = reviewIdentity(cwd, record.kind, record.targets, record.context ?? [], {
    execution: record.execution,
    planningContractUse: 'currency',
    ticketPreimage,
  });
  if (accepted.fingerprint !== record.source_fingerprint) return;
  return withReviewProvenance(cwd, record, record.result, accepted.excludedTargets);
}

function terminalResult(cwd: string, record: ReviewJobRecord): CliResult {
  if (!hasValidIntegrity(cwd, record)) return invalidJobResult(record.id);
  if (record.state === 'canceled') {
    return createResult({
      state: 'action_required',
      findings: [
        { code: 'REVIEW_CANCELED', message: 'The review was canceled.', severity: 'warning' },
      ],
      data: { command: 'review status', status: 'canceled', review_id: record.id },
    });
  }
  try {
    const current = reviewIdentity(cwd, record.kind, record.targets, record.context ?? [], {
      execution: record.execution,
      planningContractUse: 'currency',
    });
    if (current.fingerprint !== record.source_fingerprint) {
      const accepted = acceptedScenarioResult(cwd, record);
      if (accepted !== undefined) return accepted;
      return staleResult(
        record,
        changedPlanningSources(record.review_identity, current.reviewIdentity),
      );
    }
    if (record.result !== undefined)
      return withReviewProvenance(cwd, record, record.result, current.excludedTargets);
  } catch {
    return staleResult(record);
  }
  return createResult({
    state: 'failed',
    errors: [
      { code: 'REVIEW_JOB_INVALID', message: 'The review job has no result.', retryable: true },
    ],
    data: { command: 'review status', status: 'failed', review_id: record.id },
  });
}

/**
 * Name the review behind a terminal verdict (ticket PB1GMZ). The agent that
 * stamps a phase or artifact has to cite the review that approved it, and until
 * this the happy path was the one result that never carried its own id — only
 * the pending and failed paths did. `kind` and effective targets come from
 * the integrity-checked record and its excluded-target report, so a stamp
 * names what the reviewer actually saw.
 */
function effectiveReviewTargets(
  cwd: string,
  record: ReviewJobRecord,
): readonly string[] | undefined {
  const data = record.result?.data;
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return record.targets;
  const excluded = (data as Record<string, unknown>).excluded_targets;
  if (excluded === undefined) return record.targets;
  if (!Array.isArray(excluded) || excluded.some(target => typeof target !== 'string'))
    return undefined;
  const excludedPaths = new Set<string>(excluded);
  const root = realpathSync.native(cwd);
  return record.targets.filter(target => {
    const relative = nodePath.relative(root, nodePath.resolve(root, target));
    return !excludedPaths.has(toReviewPath(relative));
  });
}

/** Exclusions waive coverage only when the packet classifier confirms them now. */
function verifiedExcludedTargets(
  record: ReviewJobRecord,
  current: readonly string[],
): readonly string[] {
  const data = record.result?.data as Record<string, unknown> | undefined;
  const recorded = data?.excluded_targets;
  if (!Array.isArray(recorded) || recorded.some(target => typeof target !== 'string')) return [];
  if (recorded.length === 0) return [];
  const recordedPaths = new Set<string>(recorded);
  return current.filter(target => recordedPaths.has(target));
}

function intakeNextAction(
  cwd: string,
  data: unknown,
  record: ReviewJobRecord,
): { action: NextAction; needsReview: boolean } | undefined {
  try {
    const receipt = intakeReceipt(cwd, data);
    if (receipt === undefined) return undefined;
    const { metadata } = parseTicketMetadata(readFileSync(receipt.ticketPath, 'utf8'));
    if (
      metadata.type !== 'feature' ||
      metadata.status !== 'in_progress' ||
      metadata.phase !== 'intake'
    )
      return undefined;
    const needsReview = needsIndependentIntakeReview(cwd, receipt);
    return {
      needsReview,
      action: {
        command: needsReview
          ? retryCommand(record.kind, record.targets, record.context)
          : `${shellQuote(process.execPath)} ${shellQuote(cliEntrypoint())} review advance-intake ${shellQuote(receipt.id)} --cwd ${shellQuote(cwd)}`,
        mutates: true,
        requiresHuman: false,
      },
    };
  } catch {
    // A ticket that cannot be opened does not invalidate the review itself.
    return undefined;
  }
}

function withReviewProvenance(
  cwd: string,
  record: ReviewJobRecord,
  result: CliResult,
  currentExclusions: readonly string[],
): CliResult {
  const source =
    typeof result.data === 'object' && result.data !== null && !Array.isArray(result.data)
      ? (result.data as Record<string, unknown>)
      : {};
  const data = {
    ...source,
    review_id: record.id,
    review_kind: record.kind,
    review_started_at: record.started_at,
    review_completed_at: record.updated_at,
    review_targets: effectiveReviewTargets(cwd, record) ?? [],
    review_excluded_targets: verifiedExcludedTargets(record, currentExclusions),
    ...(record.review_identity !== undefined && { review_identity: record.review_identity }),
  };
  const next = intakeNextAction(cwd, data, record);
  if (next?.needsReview) {
    return {
      ...result,
      state: 'action_required',
      data,
      findings: [
        ...result.findings,
        {
          code: 'INTAKE_INDEPENDENT_REVIEW_REQUIRED',
          message:
            'Intake remains open. Retry the plan review when the independent reviewer is available.',
          severity: 'warning',
        },
      ],
      nextActions: [next.action],
    };
  }
  return {
    ...result,
    data,
    ...(next !== undefined && { nextActions: [next.action, ...result.nextActions] }),
  };
}

function invalidJobResult(id: string): CliResult {
  return createResult({
    state: 'failed',
    errors: [
      {
        code: 'REVIEW_JOB_INVALID',
        message: 'The review job could not be verified as Safeword-produced.',
        retryable: true,
      },
    ],
    data: { command: 'review status', status: 'failed', review_id: id },
  });
}

function processExists(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error instanceof Error && 'code' in error && error.code === 'EPERM';
  }
}

function processTool(name: 'powershell.exe' | 'ps' | 'taskkill'): string {
  const [baseName] = name.split('.', 1);
  const testOverride = process.env[`SAFEWORD_REVIEW_${baseName?.toUpperCase()}_PATH`];
  if (process.env.NODE_ENV === 'test' && testOverride !== undefined) return testOverride;
  if (process.platform !== 'win32') return `/bin/${name}`;
  const systemRoot = process.env.SystemRoot ?? String.raw`C:\Windows`;
  return name === 'powershell.exe'
    ? nodePath.join(systemRoot, 'System32', 'WindowsPowerShell', 'v1.0', name)
    : nodePath.join(systemRoot, 'System32', name);
}

function configuredCourtesyWait(): number {
  const raw = process.env.SAFEWORD_REVIEW_FOREGROUND_MS;
  const value = raw === undefined || raw.trim() === '' ? NaN : Number(raw);
  return Number.isFinite(value) && value >= 0 ? Math.min(value, 540_000) : COURTESY_WAIT_MS;
}

function cliEntrypoint(): string {
  const configured = process.env.SAFEWORD_CLI_ENTRYPOINT;
  if (configured !== undefined && process.env.NODE_ENV === 'test') return configured;
  const invoked = process.argv[1];
  if (invoked !== undefined && /^cli\.(?:js|ts)$/u.test(nodePath.basename(invoked))) return invoked;
  const bundled = nodePath.join(import.meta.dirname, 'cli.js');
  if (existsSync(bundled)) return bundled;
  const developmentBuild = nodePath.resolve(import.meta.dirname, '../../dist/cli.js');
  if (existsSync(developmentBuild)) return developmentBuild;
  throw new Error('Safeword CLI entrypoint is unavailable');
}

function launchReviewWorker(input: {
  readonly context: readonly string[];
  readonly cwd: string;
  readonly entrypoint: string;
  readonly id: string;
  readonly kind: ReviewKind;
  readonly managedProgress: boolean;
  readonly targets: readonly string[];
}) {
  return spawn(
    process.execPath,
    [
      input.entrypoint,
      'review',
      'run',
      input.kind,
      ...(input.managedProgress ? ['--json'] : []),
      '--worker-job-id',
      input.id,
      ...input.context.flatMap(target => ['--context', target]),
      '--',
      ...input.targets,
    ],
    {
      cwd: input.cwd,
      env: {
        ...process.env,
        SAFEWORD_REVIEW_JOB_ID: input.id,
        SAFEWORD_REVIEW_WORKER: '1',
        ...(input.managedProgress && { SAFEWORD_REVIEW_PROGRESS: '1' }),
      },
      detached: true,
      // Managed progress is relayed only while the foreground command owns it. Inheriting
      // stderr would keep a caller's capture pipe open for the detached worker's lifetime.
      stdio: input.managedProgress ? ['ignore', 'ignore', 'pipe'] : 'ignore',
    },
  );
}

function closeNoManagedProgress(): void {
  return;
}

function containManagedRelayError(): void {
  // Managed progress is advisory. A child-pipe read failure must not escape
  // this relay and bypass the CLI's typed result boundary.
}

export function relayManagedWorkerStderr(child: ChildProcess, enabled: boolean): () => void {
  const stderr = child.stderr;
  if (!enabled || stderr === null) return closeNoManagedProgress;
  const writeBytes = createBestEffortByteSink((buffer, offset, length) =>
    writeSync(2, buffer, offset, length),
  );
  const forward = (chunk: Buffer | string): void => {
    writeBytes(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  };
  stderr.on('data', forward);
  stderr.on('error', containManagedRelayError);
  return () => {
    stderr.off('data', forward);
    stderr.once('close', () => stderr.off('error', containManagedRelayError));
    stderr.destroy();
  };
}

function workerLaunchSettled(child: ChildProcess): Promise<void> {
  return new Promise(resolve => {
    child.once('spawn', resolve);
    child.once('error', resolve);
  });
}

function announceBackgroundProgress(
  progress: Pick<ProgressReporter, 'heartbeat' | 'start'> | undefined,
  managedProgress: boolean,
): void {
  if (managedProgress) return;
  progress?.start('Running the independent review in the background…');
  progress?.heartbeat?.('Still waiting for the independent review…');
}

function canonicalReviewTargets(
  identity: PlanningReviewIdentity | undefined,
  requested: readonly string[],
): readonly string[] {
  return identity === undefined ? requested : identity.targets.map(target => target.path);
}

export async function startReviewJob(input: {
  readonly cwd: string;
  readonly kind: ReviewKind;
  readonly targets: readonly string[];
  readonly context?: readonly string[];
  readonly execution?: RedExecutionRequest;
  readonly progress?: Pick<ProgressReporter, 'heartbeat' | 'managed' | 'start'>;
}): Promise<CliResult> {
  const context = input.context ?? [];
  const {
    fingerprint: sourceFingerprint,
    reviewIdentity: planningIdentity,
    decisionBasis,
  } = reviewIdentity(input.cwd, input.kind, input.targets, context, {
    execution: input.execution,
    planningContractUse: 'dispatch',
  });
  const targets = canonicalReviewTargets(planningIdentity, input.targets);
  mkdirSync(jobsDirectory(input.cwd), { recursive: true, mode: 0o700 });
  const reserved = withFileLock(nodePath.join(jobsDirectory(input.cwd), 'start.lock'), () => {
    const refusal = unchangedPlanningRefusal(input.cwd, input.kind, {
      sourceFingerprint,
      identity: planningIdentity,
      decisionBasis,
    });
    if (refusal !== undefined) return { kind: 'refused' as const, result: refusal };
    const existing =
      runningJob(input.cwd, input.kind, sourceFingerprint) ??
      reusableApprovedJob(input.cwd, input.kind, sourceFingerprint);
    if (existing !== undefined) return { kind: 'existing' as const, record: existing };
    const now = new Date().toISOString();
    const record: ReviewJobRecord = {
      schema_version: 1,
      planning_decisions: decisionBasis?.decisions,
      pending_corrections: pendingPlanningCorrections(input.cwd, planningIdentity, decisionBasis),
      id: randomUUID(),
      state: 'launching',
      kind: input.kind,
      targets,
      context,
      execution: input.execution,
      source_fingerprint: sourceFingerprint,
      ...(planningIdentity !== undefined && { review_identity: planningIdentity }),
      started_at: now,
      updated_at: now,
      deadline_at: new Date(Date.now() + reviewWorkerRunBoundMs()).toISOString(),
      pid: process.pid,
    };
    writeJob(input.cwd, record);
    return { kind: 'new' as const, record };
  });
  if (reserved.kind !== 'new') return settledReservationResult(input.cwd, reserved);
  const record = reserved.record;
  const id = record.id;
  const entrypoint = cliEntrypoint();
  const managedProgress = input.progress?.managed === true;
  const child = launchReviewWorker({
    context,
    cwd: input.cwd,
    entrypoint,
    id,
    kind: input.kind,
    managedProgress,
    targets,
  });
  const closeManagedProgress = relayManagedWorkerStderr(child, managedProgress);
  const launchSettled = workerLaunchSettled(child);
  child.once('error', error => {
    const failed = createResult({
      state: 'failed',
      errors: [
        {
          code: 'REVIEW_WORKER_START_FAILED',
          message: `The background review worker could not start: ${error.message}`,
          retryable: true,
        },
      ],
      data: { command: 'review run', status: 'failed', review_id: id },
    });
    try {
      updateActiveJob(input.cwd, id, latest => ({
        ...latest,
        state: 'failed',
        result: failed,
        updated_at: new Date().toISOString(),
      }));
    } catch {
      // The initiating command cannot recover a record removed after spawning.
    }
  });
  child.unref();
  try {
    if (child.pid === undefined) {
      const failed = createResult({
        state: 'failed',
        errors: [
          {
            code: 'REVIEW_WORKER_START_FAILED',
            message: 'The background review worker could not be started.',
            retryable: true,
          },
        ],
        data: { command: 'review run', status: 'failed', review_id: id },
      });
      writeJob(input.cwd, {
        ...record,
        state: 'failed',
        result: failed,
        updated_at: new Date().toISOString(),
      });
      return failed;
    }
    updateActiveJob(input.cwd, id, current => ({
      ...current,
      state: 'running',
      pid: child.pid,
      updated_at: new Date().toISOString(),
    }));
    await launchSettled;
    const observed = readJob(input.cwd, id);
    if (!isActivatedChild(observed, child.pid)) {
      terminateUnactivatedWorker(observed, child.pid);
      return currentResult(input.cwd, observed);
    }
    announceBackgroundProgress(input.progress, managedProgress);
    const deadline = Date.now() + configuredCourtesyWait();
    let nextInspectionAt = 0;
    while (Date.now() < deadline) {
      const latest = readJob(input.cwd, id);
      if (latest.state !== 'running') return currentResult(input.cwd, latest);
      const now = Date.now();
      if (now >= nextInspectionAt) {
        if (workerDefinitelyMismatches(latest)) return failExitedJob(input.cwd, latest);
        nextInspectionAt = now + WORKER_INSPECTION_INTERVAL_MS;
      }
      await new Promise(resolve => setTimeout(resolve, POLL_INTERVAL_MS));
    }
    return currentResult(input.cwd, readJob(input.cwd, id));
  } finally {
    closeManagedProgress();
  }
}

function isActivatedChild(record: ReviewJobRecord, pid: number): boolean {
  return record.state === 'running' && record.pid === pid;
}

function workerDefinitelyMismatches(record: ReviewJobRecord): boolean {
  return record.pid !== undefined && inspectReviewWorker(record.pid, record.id) === 'mismatch';
}

function terminateUnactivatedWorker(record: ReviewJobRecord, pid: number): void {
  // A cancellation can win after spawn but before the worker PID is published.
  // Completed/failed records won the race legitimately and must remain untouched.
  if (
    record.state !== 'completed' &&
    record.state !== 'failed' &&
    inspectReviewWorker(pid, record.id) === 'match'
  )
    terminateReviewWorker(pid);
}

function terminateReviewWorker(pid: number): void {
  if (process.platform === 'win32') {
    spawnSync(processTool('taskkill'), ['/PID', String(pid), '/T', '/F'], {
      stdio: 'ignore',
      timeout: 5000,
      windowsHide: true,
    });
    return;
  }
  try {
    process.kill(-pid, 'SIGTERM');
  } catch {
    // The child may have exited before the canceled launch was observed.
  }
}

export function completeReviewJob(cwd: string, id: string, result: CliResult): void {
  withJobLock(cwd, id, () => {
    const record = readJob(cwd, id);
    if (record.state === 'completed') {
      const invalidated = createResult({
        state: 'failed',
        errors: [
          {
            code: 'REVIEW_JOB_PREEMPTED',
            message: 'The review record completed before its worker published the result.',
            retryable: true,
          },
        ],
        data: { command: 'review run', status: 'failed', review_id: id },
      });
      writeJob(cwd, {
        ...record,
        state: 'failed',
        result: invalidated,
        updated_at: new Date().toISOString(),
      });
      return;
    }
    if (record.state !== 'launching' && record.state !== 'running') return;
    const completed: ReviewJobRecord = {
      ...record,
      state: result.state === 'failed' ? 'failed' : 'completed',
      result,
      updated_at: new Date().toISOString(),
    };
    writeJob(cwd, completed);
  });
}

function continuationFailure(id: string, code: string, message: string): CliResult {
  return createResult({
    state: 'failed',
    errors: [{ code, message, retryable: false }],
    data: { command: 'review status', status: 'failed', review_id: id },
  });
}

function failedHostContinuation(
  record: ReviewJobRecord,
  tier: 'fresh-context' | 'self-review',
  failure: ReviewFailure,
): CliResult {
  const data = record.result?.data as Record<string, unknown>;
  const continuation = data.continuation as Record<string, unknown>;
  const nextTier = tier === 'fresh-context' ? 'self-review' : undefined;
  return createResult({
    state: 'action_required',
    findings: [
      {
        code: nextTier === undefined ? 'REVIEW_ROUTES_EXHAUSTED' : 'REVIEW_SELF_REVIEW_REQUIRED',
        message:
          nextTier === undefined
            ? 'The final host review did not return valid output; this review remains blocked.'
            : 'The fresh-context review did not return valid output. One self-review of the same sealed packet remains.',
        severity: 'warning',
      },
    ],
    effects: { ...record.result?.effects, network: [] },
    data: {
      ...data,
      status: nextTier === undefined ? 'blocked' : 'continuation_required',
      independence: 'none',
      continuation: { ...continuation, ...(nextTier !== undefined && { tier: nextTier }) },
      continuation_attempts: [
        ...((data.continuation_attempts as readonly unknown[] | undefined) ?? []),
        { tier, failure },
      ],
    },
  });
}

function validatedHostOutput(
  value: unknown,
  kind: ReviewKind,
  packet: Record<string, unknown>,
  author: unknown,
): ReviewerOutput | undefined {
  if (
    !hasValidReviewerOutputBody(value, kind) ||
    !hasRequiredPlanningEvidence(
      value,
      kind,
      packet.planning_phase as ReviewPacket['planning_phase'],
    )
  )
    return undefined;
  const reviewer = value as ReviewerOutput;
  if (reviewer.dispatch_id !== packet.dispatch_id || reviewer.reviewer_agent !== author)
    return undefined;
  const sealedPacket = packet as unknown as ReviewPacket;
  if (kind !== 'plan-execution')
    return reconcilePlanContract(sealedPacket, reviewer) as ReviewerOutput;
  const validated = validateExecutionPlanOutput(
    reviewer,
    sealedPacket.execution_plan_delivery_definition,
    sealedPacket.execution_plan_normalized_digest,
  );
  if (validated.kind === 'invalid_output') return undefined;
  return reconcilePlanContract(sealedPacket, validated.output) as ReviewerOutput;
}

/** Atomically consume one authenticated, current host continuation. */
export function submitReviewContinuation(
  cwd: string,
  id: string,
  tier: 'fresh-context' | 'self-review',
  output: unknown,
  options: { readonly origin: SupportedReviewAuthor; readonly failure?: ReviewFailure },
): CliResult {
  try {
    // eslint-disable-next-line complexity -- Each refusal protects a distinct authenticated continuation invariant.
    return withJobLock(cwd, id, () => {
      const record = readJob(cwd, id);
      const pending = record.result;
      if (pending === undefined) return invalidJobResult(id);
      const data = plainRecord(pending.data);
      if (data?.status !== 'continuation_required')
        return continuationFailure(
          id,
          'REVIEW_CONTINUATION_ALREADY_USED',
          'This review has no pending continuation.',
        );
      if (!hasCurrentFingerprint(cwd, record)) return staleResult(record);
      if (data.author_agent !== options.origin)
        return continuationFailure(
          id,
          'REVIEW_CONTINUATION_ORIGIN_UNVERIFIED',
          'The current agent origin does not match the review author.',
        );
      const continuation = plainRecord(data.continuation);
      const packet = plainRecord(continuation?.packet);
      if (continuation?.tier !== tier || packet === undefined)
        return continuationFailure(
          id,
          'REVIEW_CONTINUATION_TIER_INVALID',
          'This continuation tier is not pending.',
        );
      const validated =
        options.failure === undefined
          ? validatedHostOutput(output, record.kind, packet, data.author_agent)
          : undefined;
      if (validated === undefined) {
        const result = failedHostContinuation(record, tier, options.failure ?? 'invalid_output');
        const updated = writeJob(cwd, {
          ...record,
          result,
          updated_at: new Date().toISOString(),
        });
        return terminalResult(cwd, updated);
      }
      const result = hostContinuationCompletion({
        pending,
        output: validated,
        tier,
        cwd,
        kind: record.kind,
        targets: record.targets,
      });
      const completed = writeJob(cwd, {
        ...record,
        result,
        updated_at: new Date().toISOString(),
      });
      return terminalResult(cwd, completed);
    });
  } catch {
    return invalidJobResult(id);
  }
}

export function reviewJobWorkerInput(
  cwd: string,
  id: string,
): {
  readonly kind: ReviewKind;
  readonly targets: readonly string[];
  readonly context: readonly string[];
  readonly execution?: RedExecutionRequest;
  readonly pendingCorrections?: readonly PlanningCorrectionFinding[];
  readonly sourceFingerprint: string;
} {
  const record = withJobLock(cwd, id, () => {
    const current = readJob(cwd, id);
    if (current.state !== 'launching' && current.state !== 'running')
      throw new Error('review job is not active');
    const claimed: ReviewJobRecord = {
      ...current,
      state: 'running',
      pid: process.pid,
      updated_at: new Date().toISOString(),
    };
    writeJob(cwd, claimed);
    return claimed;
  });
  return {
    kind: record.kind,
    targets: record.targets,
    context: record.context ?? [],
    execution: record.execution,
    pendingCorrections: record.pending_corrections,
    sourceFingerprint: record.source_fingerprint,
  };
}

/** Authenticated scenario review attempts, including newer objections and unfinished jobs. */
export function scenarioReviews(cwd: string, sources: readonly string[]) {
  const directory = jobsDirectory(cwd);
  if (!existsSync(directory)) return [];
  return readdirSync(directory)
    .filter(name => isJobId(name.slice(0, -5)) && name.endsWith('.json'))
    .map(name => readJob(cwd, name.slice(0, -5)))
    .filter(
      record =>
        (record.kind === 'scenario-gate' || record.kind === 'quality-review') &&
        record.targets.some(target =>
          sources.includes(nodePath.relative(cwd, nodePath.resolve(cwd, target))),
        ),
    )
    .toSorted((left, right) => left.started_at.localeCompare(right.started_at));
}

function latestJobId(cwd: string): string | undefined {
  const directory = jobsDirectory(cwd);
  if (!existsSync(directory)) return undefined;
  return readdirSync(directory)
    .flatMap(name => {
      if (!/^[a-f\d-]{36}\.json$/u.test(name)) return [];
      try {
        return [{ record: readJob(cwd, name.slice(0, -5)) }];
      } catch {
        return [];
      }
    })
    .toSorted((left, right) =>
      right.record.started_at < left.record.started_at
        ? -1
        : Number(right.record.started_at > left.record.started_at),
    )[0]?.record.id;
}

export interface ReviewRouteProof {
  readonly reviewer: string;
  readonly model?: string;
  readonly runtime_default: boolean;
  readonly proof: 'proven' | 'known_failure';
  readonly failure?: string;
  readonly observed_at: string;
}

// eslint-disable-next-line complexity -- Integrity proof requires each route field to be validated independently.
function routeProofFromValue(
  value: unknown,
  actualReviewer: unknown,
  observedAt: string,
): ReviewRouteProof | undefined {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined;
  const route = value as Record<string, unknown>;
  if (
    typeof route.reviewer !== 'string' ||
    !['attempted', 'unavailable'].includes(String(route.status))
  )
    return undefined;
  const model = typeof route.model === 'string' ? route.model : undefined;
  const failure = typeof route.failure === 'string' ? route.failure : undefined;
  const proven = failure === undefined && actualReviewer === route.reviewer;
  if (!proven && failure === undefined) return undefined;
  return {
    reviewer: route.reviewer,
    ...(model !== undefined && { model }),
    runtime_default: model === undefined,
    proof: proven ? 'proven' : 'known_failure',
    ...(failure !== undefined && { failure }),
    observed_at: observedAt,
  };
}

function routeProofsFromRecord(record: ReviewJobRecord): readonly ReviewRouteProof[] {
  const data = record.result?.data;
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return [];
  const resultData = data as Record<string, unknown>;
  const routes = resultData.review_routes;
  return Array.isArray(routes)
    ? routes.flatMap(value => {
        const proof = routeProofFromValue(value, resultData.actual_reviewer, record.updated_at);
        return proof === undefined ? [] : [proof];
      })
    : [];
}

/** Most recent integrity-validated evidence for each exact reviewer/model route. */
export function readReviewRouteProofs(cwd: string): readonly ReviewRouteProof[] {
  const directory = jobsDirectory(cwd);
  // Status evidence is observational: without an existing integrity key it
  // cannot validate prior jobs and must not create state merely by reading.
  if (!existsSync(directory) || !existsSync(integrityKeyPath())) return [];
  let entries: string[];
  try {
    entries = readdirSync(directory);
  } catch {
    return [];
  }
  const records = entries
    .flatMap(name => {
      if (!/^[a-f\d-]{36}\.json$/u.test(name)) return [];
      try {
        return [readJob(cwd, name.slice(0, -5))];
      } catch {
        return [];
      }
    })
    .toSorted((left, right) => right.updated_at.localeCompare(left.updated_at));
  const proofs = new Map<string, ReviewRouteProof>();
  for (const record of records) {
    for (const proof of routeProofsFromRecord(record)) {
      const key = `${proof.reviewer}\0${proof.model ?? '<runtime-default>'}`;
      if (!proofs.has(key)) proofs.set(key, proof);
    }
  }
  return proofs.values().toArray();
}

function settledReservationResult(
  cwd: string,
  reservation:
    | { readonly kind: 'refused'; readonly result: CliResult }
    | { readonly kind: 'existing'; readonly record: ReviewJobRecord },
): CliResult {
  return reservation.kind === 'refused'
    ? reservation.result
    : currentResult(cwd, reservation.record);
}

interface PlanningRetryInputs {
  readonly sourceFingerprint: string;
  readonly identity: PlanningReviewIdentity | undefined;
  readonly decisionBasis: PlanningDecisionBasis | undefined;
}

function samePlanningOwner(record: ReviewJobRecord, identity: PlanningReviewIdentity): boolean {
  const prior = record.review_identity;
  return (
    prior?.ticket_id === identity.ticket_id &&
    prior.ticket_path === identity.ticket_path &&
    JSON.stringify(record.targets) === JSON.stringify(identity.targets.map(target => target.path))
  );
}

function retryHasUncorrectedTarget(record: ReviewJobRecord, input: PlanningRetryInputs): boolean {
  if (record.source_fingerprint === input.sourceFingerprint) return true;
  if (input.decisionBasis === undefined) return false;
  if (
    record.review_identity?.targets.some(
      (target, index) => target.digest !== input.identity?.targets[index]?.digest,
    )
  )
    return true;
  // Arbitrary raw context is not a material change to the typed planning basis.
  return (
    JSON.stringify(record.review_identity?.dependencies) ===
    JSON.stringify(input.identity?.dependencies)
  );
}

function recordedPlanningDisputes(
  cwd: string,
  identity: PlanningReviewIdentity,
): PendingReviewDecision[] {
  const { metadata } = parseTicketMetadata(
    readFileSync(nodePath.join(cwd, identity.ticket_path), 'utf8'),
  );
  const records = Array.isArray(metadata.review_dispositions) ? metadata.review_dispositions : [];
  return records
    .filter(isPendingReviewDecision)
    .filter(
      record =>
        record.ticket_id === identity.ticket_id &&
        record.review_kind === identity.review_kind &&
        record.disposition === 'unresolved-blocking',
    );
}

function matchesPendingFinding(
  output: ReviewerOutput,
  data: Record<string, unknown>,
  decision: PendingReviewDecision,
): boolean {
  const finding = output.findings[decision.finding_number - 1];
  return (
    finding?.severity === 'error' &&
    finding.message === decision.finding_message &&
    reviewDispositionFindingFingerprint(finding.severity, finding.message) ===
      decision.finding_fingerprint &&
    output.reviewer_agent === decision.origin_agent &&
    data.actual_reviewer === decision.origin_agent
  );
}

function authenticatedPendingFinding(
  cwd: string,
  identity: PlanningReviewIdentity,
  decision: PendingReviewDecision,
): PlanningCorrectionFinding | undefined {
  try {
    const original = readJob(cwd, decision.review_id);
    const data = original.result?.data as Record<string, unknown> | undefined;
    if (
      !samePlanningOwner(original, identity) ||
      original.kind !== identity.review_kind ||
      original.state !== 'completed' ||
      data?.status !== 'changes_requested' ||
      !hasValidReviewerOutputBody(data.reviewer_output, original.kind)
    )
      return undefined;
    const output = data.reviewer_output as ReviewerOutput;
    if (!matchesPendingFinding(output, data, decision)) return undefined;
    return {
      review_id: original.id,
      finding_fingerprint: decision.finding_fingerprint,
      finding_message: decision.finding_message,
      origin_agent: output.reviewer_agent,
      corrections: [],
    };
  } catch {
    return undefined; // Copied or unauthenticated history can display pending, never resolve it.
  }
}

function pendingPlanningCorrections(
  cwd: string,
  identity: PlanningReviewIdentity | undefined,
  basis: PlanningDecisionBasis | undefined,
): readonly PlanningCorrectionFinding[] | undefined {
  if (identity === undefined || basis === undefined) return undefined;
  const findings = recordedPlanningDisputes(cwd, identity).flatMap(decision => {
    const finding = authenticatedPendingFinding(cwd, identity, decision);
    if (finding === undefined) return [];
    return [
      {
        ...finding,
        corrections: basis.corrections.filter(
          record =>
            record.review_id === decision.review_id &&
            record.finding_fingerprint === decision.finding_fingerprint,
        ),
      },
    ];
  });
  return findings.length === 0 ? undefined : findings;
}

function freshResolutionCovers(
  fresh: ReviewJobRecord,
  finding: PlanningCorrectionFinding,
  output: ReviewerOutput,
): boolean {
  const supplied = fresh.pending_corrections?.some(
    row =>
      row.review_id === finding.review_id &&
      row.finding_fingerprint === finding.finding_fingerprint &&
      row.finding_message === finding.finding_message &&
      row.origin_agent === finding.origin_agent,
  );
  if (supplied !== true) return false;
  const rows =
    output.finding_resolutions?.filter(
      row =>
        row.review_id === finding.review_id &&
        row.finding_fingerprint === finding.finding_fingerprint,
    ) ?? [];
  return rows.length === 1 && rows[0]?.judgment === 'addressed';
}

function currentResolutionCovers(
  fresh: ReviewJobRecord,
  current: Record<string, unknown> | undefined,
  finding: PlanningCorrectionFinding | undefined,
): boolean {
  if (
    current?.status !== 'approved' ||
    finding === undefined ||
    !hasValidReviewerOutputBody(current.reviewer_output, fresh.kind)
  )
    return false;
  return freshResolutionCovers(fresh, finding, current.reviewer_output as ReviewerOutput);
}

/** Existing authenticated jobs own resolution; a generic current pass grants nothing. */
export function hasRecordedPlanningBasis(cwd: string, reviewId: string): boolean {
  return readJob(cwd, reviewId).planning_decisions !== undefined;
}

export function unresolvedPlanningCorrection(cwd: string, reviewId: string): string | undefined {
  const fresh = readJob(cwd, reviewId);
  const identity = fresh.review_identity;
  if (identity === undefined || !['plan-implementation', 'plan-execution'].includes(fresh.kind))
    return undefined;
  const decisions = recordedPlanningDisputes(cwd, identity);
  if (decisions.length === 0) return undefined;
  const current = currentResult(cwd, fresh).data as Record<string, unknown> | undefined;
  for (const decision of decisions) {
    const finding = authenticatedPendingFinding(cwd, identity, decision);
    if (currentResolutionCovers(fresh, current, finding)) continue;
    return `The ${terminalSafeReviewerText(decision.origin_agent)} finding remains unresolved: ${terminalSafeReviewerText(decision.finding_message)} The author must obtain a fresh review that explicitly judges this correction for the current plan and accepted boundary.`;
  }
  return undefined;
}

/** Only a recorded dispute on this plan can change ordinary retry policy. */
function unchangedPlanningRefusal(
  cwd: string,
  kind: ReviewKind,
  input: PlanningRetryInputs,
): CliResult | undefined {
  if (input.identity === undefined || input.decisionBasis === undefined) return undefined;
  for (const decision of recordedPlanningDisputes(cwd, input.identity)) {
    const finding = authenticatedPendingFinding(cwd, input.identity, decision);
    if (finding === undefined) continue;
    const original = readJob(cwd, finding.review_id);
    if (
      retryHasUncorrectedTarget(original, input) &&
      !hasPlanningCorrectionEvidence(input.decisionBasis, original.planning_decisions, {
        reviewId: finding.review_id,
        fingerprint: finding.finding_fingerprint,
      })
    ) {
      return planningRetryRefusal(
        kind,
        original,
        original.result?.data as Record<string, unknown>,
        { severity: 'error', message: finding.finding_message },
      );
    }
  }
  return undefined;
}

function planningRetryRefusal(
  kind: ReviewKind,
  record: ReviewJobRecord,
  data: Record<string, unknown>,
  finding: ReviewerOutput['findings'][number],
): CliResult {
  const origin =
    typeof data.actual_reviewer === 'string'
      ? data.actual_reviewer
      : (data.reviewer_output as ReviewerOutput).reviewer_agent;
  const action = 'Correct the plan or review basis before requesting a fresh review.';
  return createResult({
    state: 'action_required',
    findings: [
      {
        code: 'PLANNING_REVIEW_UNCHANGED',
        severity: 'warning',
        message: `The ${terminalSafeReviewerText(origin)} finding remains unresolved: ${terminalSafeReviewerText(finding.message)} The author must correct the plan or review basis before fresh review.`,
      },
    ],
    data: {
      command: 'review run',
      status: 'blocked',
      review_id: record.id,
      review_kind: kind,
      finding: finding.message,
      finding_fingerprint: reviewDispositionFindingFingerprint(finding.severity, finding.message),
      origin_agent: origin,
      action_owner: 'author',
      author_agent: data.author_agent,
      action,
    },
  });
}

function runningJob(
  cwd: string,
  kind: ReviewKind,
  sourceFingerprint: string,
): ReviewJobRecord | undefined {
  const directory = jobsDirectory(cwd);
  if (!existsSync(directory)) return undefined;
  for (const name of readdirSync(directory)) {
    if (!/^[a-f\d-]{36}\.json$/u.test(name)) continue;
    try {
      const record = readJob(cwd, name.slice(0, -5));
      if (
        isActiveReviewJob(record) &&
        record.kind === kind &&
        record.source_fingerprint === sourceFingerprint
      ) {
        return record;
      }
    } catch {
      // Corrupt records cannot deduplicate a new review.
    }
  }
  return undefined;
}

function reusableApprovedExecutableRedJob(
  cwd: string,
  sourceFingerprint: string,
): ReviewJobRecord | undefined {
  const directory = jobsDirectory(cwd);
  if (!existsSync(directory)) return undefined;
  for (const name of readdirSync(directory)) {
    if (!/^[a-f\d-]{36}\.json$/u.test(name)) continue;
    try {
      const record = readJob(cwd, name.slice(0, -5));
      if (
        record.kind === 'executable-red' &&
        record.source_fingerprint === sourceFingerprint &&
        approvedCrossAgentReceipt(record)
      )
        return record;
    } catch {
      // Invalid receipts cannot cover a new proof request.
    }
  }
  return undefined;
}

function reusableApprovedJob(
  cwd: string,
  kind: ReviewKind,
  sourceFingerprint: string,
): ReviewJobRecord | undefined {
  if (kind === 'executable-red') return reusableApprovedExecutableRedJob(cwd, sourceFingerprint);
  if (kind === 'delivery-compatibility')
    return reusableApprovedCompatibilityJob(cwd, sourceFingerprint);
  return undefined;
}

function reusableApprovedCompatibilityJob(
  cwd: string,
  sourceFingerprint: string,
): ReviewJobRecord | undefined {
  const directory = jobsDirectory(cwd);
  if (!existsSync(directory)) return undefined;
  for (const name of readdirSync(directory)) {
    if (!/^[a-f\d-]{36}\.json$/u.test(name)) continue;
    try {
      const record = readJob(cwd, name.slice(0, -5));
      const data = record.result?.data as Record<string, unknown> | undefined;
      if (
        record.kind === 'delivery-compatibility' &&
        record.source_fingerprint === sourceFingerprint &&
        record.state === 'completed' &&
        hasIndependentApproval(data)
      ) {
        return record;
      }
    } catch {
      // Invalid receipts cannot cover a new compatibility request.
    }
  }
  return undefined;
}

function hasIndependentApproval(data: Record<string, unknown> | undefined): boolean {
  const reviewerOutput = data?.reviewer_output as Record<string, unknown> | undefined;
  const actualReviewer = data?.actual_reviewer;
  return [
    data?.status === 'approved',
    data?.independence === 'cross-agent',
    typeof data?.author_agent === 'string',
    ['claude', 'codex', 'cursor', 'opencode'].includes(actualReviewer as string),
    data?.author_agent !== actualReviewer,
    reviewerOutput?.reviewer_agent === actualReviewer,
  ].every(Boolean);
}

function hasFailingExecutionAttestation(
  attestation: Record<string, unknown> | undefined,
  sourceFingerprint: string,
): boolean {
  const expectedFailure = attestation?.expected_failure as Record<string, unknown> | undefined;
  const termination = attestation?.termination as Record<string, unknown> | undefined;
  return [
    attestation?.source_fingerprint === sourceFingerprint,
    expectedFailure?.matched === true,
    typeof termination?.exit_code === 'number',
    termination?.exit_code !== 0,
    termination?.timed_out === false,
  ].every(Boolean);
}

function approvedCrossAgentReceipt(record: ReviewJobRecord): boolean {
  const data = record.result?.data as Record<string, unknown> | undefined;
  const attestation = data?.execution_attestation as Record<string, unknown> | undefined;
  return (
    record.state === 'completed' &&
    (record.pid === undefined || inspectReviewWorker(record.pid, record.id) !== 'match') &&
    hasIndependentApproval(data) &&
    hasFailingExecutionAttestation(attestation, record.source_fingerprint)
  );
}

function executableRedJobsForScenario(
  cwd: string,
  scenario: string,
  ledger: string,
): ReviewJobRecord[] {
  const directory = jobsDirectory(cwd);
  if (!existsSync(directory)) return [];
  return readdirSync(directory).flatMap(name => {
    if (!/^[a-f\d-]{36}\.json$/u.test(name)) return [];
    try {
      const record = readJob(cwd, name.slice(0, -5));
      return record.kind === 'executable-red' &&
        record.execution?.scenario === scenario &&
        nodePath.resolve(cwd, record.execution.ledger) === nodePath.resolve(cwd, ledger)
        ? [record]
        : [];
    } catch {
      return []; // Invalid or fabricated records cannot authorize GREEN.
    }
  });
}

function hasCurrentFingerprint(cwd: string, record: ReviewJobRecord): boolean {
  try {
    return (
      fingerprint(cwd, record.kind, record.targets, record.context, record.execution) ===
      record.source_fingerprint
    );
  } catch {
    return false;
  }
}

/** Authenticated review identity for the CKWE2D migration gate. */
export function approvedRetrospectiveReview(
  cwd: string,
  id: string,
  kind: 'retrospective-eligibility' | 'retrospective-proof',
): readonly string[] | undefined {
  try {
    const record = readJob(cwd, id);
    const data = record.result?.data as Record<string, unknown> | undefined;
    return record.kind === kind &&
      record.state === 'completed' &&
      hasCurrentFingerprint(cwd, record) &&
      hasIndependentApproval(data)
      ? effectiveReviewTargets(cwd, record)
      : undefined;
  } catch {
    return undefined;
  }
}

function approvedExecutableRedGateResult(
  record: ReviewJobRecord,
  scenario: string,
  ledger: string,
): CliResult {
  return createResult({
    state: 'healthy',
    findings: [
      {
        code: 'EXECUTABLE_RED_GATE_APPROVED',
        message: `GREEN is authorized for ${scenario} by a fresh independent executable RED review.`,
        severity: 'info',
      },
    ],
    data: {
      command: 'review gate executable-red',
      status: 'approved',
      review_id: record.id,
      scenario,
      ledger,
    },
  });
}

export function executableRedGate(cwd: string, scenario: string, ledger: string): CliResult {
  const matching = executableRedJobsForScenario(cwd, scenario, ledger);
  const current = matching.filter(record => hasCurrentFingerprint(cwd, record));
  const approved = current.find(record => approvedCrossAgentReceipt(record));
  if (approved !== undefined) return approvedExecutableRedGateResult(approved, scenario, ledger);

  let reason =
    matching.length > 0
      ? `The current executable RED review for ${scenario} is not an approved independent receipt.`
      : `No trusted executable RED receipt matches ${scenario}.`;
  reason =
    matching.length > 0 && current.length === 0
      ? `The executable RED approval for ${scenario} is stale because its declared proof inputs changed.`
      : reason;
  return createResult({
    state: 'action_required',
    findings: [{ code: 'EXECUTABLE_RED_GATE_BLOCKED', message: reason, severity: 'warning' }],
    data: { command: 'review gate executable-red', status: 'blocked', scenario, ledger },
  });
}

function isActiveReviewJob(record: ReviewJobRecord): boolean {
  if (record.pid === undefined) return false;
  // Active records are integrity-protected before reaching this point. A
  // launching PID is the authenticated initiating process; once the worker is
  // published, command-line inspection binds it to this exact review id.
  if (record.state === 'launching') return processExists(record.pid);
  return record.state === 'running' && inspectReviewWorker(record.pid, record.id) !== 'mismatch';
}

function validatedReviewJobStatus(cwd: string, id: string): CliResult {
  let record: ReviewJobRecord;
  try {
    record = readJob(cwd, id);
  } catch {
    const exists = isJobId(id) && existsSync(jobPath(cwd, id));
    return createResult({
      state: 'failed',
      errors: [
        {
          code: exists ? 'REVIEW_JOB_INVALID' : 'REVIEW_JOB_NOT_FOUND',
          message: exists ? `Review job ${id} is invalid.` : `Review job ${id} was not found.`,
          retryable: false,
        },
      ],
      data: { command: 'review status', review_id: id },
    });
  }
  try {
    const result = currentResult(cwd, record);
    return { ...result, effects: { ...result.effects, network: [] } };
  } catch {
    return createResult({
      state: 'action_required',
      findings: [
        {
          code: 'REVIEW_STATUS_FAILED',
          message: 'The review exists, but its current status could not be validated or saved.',
          severity: 'warning',
        },
      ],
      data: { command: 'review status', status: 'blocked', review_id: id },
    });
  }
}

export function reviewJobStatus(
  cwd: string,
  requestedId?: string,
  options: { readonly allowMalformedReviewerOutput?: boolean } = {},
): CliResult {
  let id: string | undefined;
  try {
    id = requestedId ?? latestJobId(cwd);
  } catch {
    id = requestedId;
  }
  if (id === undefined) {
    return createResult({
      state: 'failed',
      errors: [
        { code: 'REVIEW_JOB_NOT_FOUND', message: 'No review job was found.', retryable: false },
      ],
      data: { command: 'review status' },
    });
  }
  if (options.allowMalformedReviewerOutput === true) {
    const data = authenticatedReviewReceiptData(cwd, id);
    if (data !== undefined) return createResult({ state: 'healthy', data });
  }
  return validatedReviewJobStatus(cwd, id);
}

export function cancelReviewJob(cwd: string, requestedId?: string): CliResult {
  try {
    const id = requestedId ?? latestJobId(cwd);
    if (id === undefined) return asCancelResult(reviewJobStatus(cwd, id));
    const canceled = withJobLock(cwd, id, () => {
      const record = readJob(cwd, id);
      if (record.state !== 'launching' && record.state !== 'running') return record;
      if (
        record.state === 'running' &&
        record.pid !== undefined &&
        inspectReviewWorker(record.pid, record.id) === 'match'
      ) {
        terminateReviewWorker(record.pid);
      }
      const next: ReviewJobRecord = {
        ...record,
        state: 'canceled',
        updated_at: new Date().toISOString(),
      };
      return writeJob(cwd, next);
    });
    return asCancelResult(currentResult(cwd, canceled));
  } catch {
    return asCancelResult(reviewJobStatus(cwd, requestedId));
  }
}

function asCancelResult(result: CliResult): CliResult {
  return {
    ...result,
    effects: { ...result.effects, network: [] },
    data: { ...(result.data as Record<string, unknown>), command: 'review cancel' },
  };
}

function isJobId(value: string): boolean {
  return /^[a-f\d-]{36}$/u.test(value);
}

function inspectReviewWorker(pid: number, id: string): WorkerInspection {
  const inspected =
    process.platform === 'win32'
      ? spawnSync(
          processTool('powershell.exe'),
          [
            '-NoProfile',
            '-NonInteractive',
            '-Command',
            `(Get-CimInstance Win32_Process -Filter "ProcessId = ${pid}").CommandLine`,
          ],
          { encoding: 'utf8', timeout: 1000, windowsHide: true },
        )
      : spawnSync(processTool('ps'), ['-ww', '-p', String(pid), '-o', 'command='], {
          encoding: 'utf8',
          timeout: 1000,
        });
  if (inspected.status !== 0) return processExists(pid) ? 'unavailable' : 'mismatch';
  return /\breview run\b/u.test(inspected.stdout) &&
    inspected.stdout.includes(`--worker-job-id ${id}`)
    ? 'match'
    : 'mismatch';
}
