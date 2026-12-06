import { spawnSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import {
  closeSync,
  constants,
  existsSync,
  fstatSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readdirSync,
  readFileSync,
  readSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import nodePath from 'node:path';

import {
  createExecutionPlanDeliveryDefinition,
  hasCanonicalDeliveryContractIdentity,
  normalizedExecutionPlanDigest,
  parseDeliveryPlanContract,
} from '../execution-plan/delivery-checklist.js';
import {
  assertActivePlanningAuthorCopy,
  packagedPlanningAuthor,
  PlanningContractCopyError,
} from '../planning/author-copy.js';
import type { PlanningPhase } from '../planning/phase-contract.js';
import { PLANNING_DATA_GUIDE_PATH, SAFEWORD_SCHEMA } from '../schema.js';
import { resolveConfiguredPath, resolveTicketsDirectory } from '../utils/configured-paths.js';
import { getTemplatesDirectory } from '../utils/fs.js';
import { parseTicketMetadata } from '../utils/ticket-metadata.js';
import type {
  ExecutionPlanDeliveryDefinition,
  PlanContractPair,
  PlanningCorrectionFinding,
  RedExecutionAttestation,
  ReviewKind,
  ReviewPacket,
  ReviewPacketFile,
} from './contract.js';
import { EXECUTION_PLAN_REVIEW_RUBRIC } from './execution-plan-rubric.generated.js';
import { extractExecutionPlanReviewRubric } from './execution-plan-rubric.js';
import { parseGitProjectPrefix } from './git-prefix.js';
import { MAX_LOCKFILE_SOURCE_BYTES, prepareLockfileDiff } from './lockfile-diff.js';
import { ReviewPacketError } from './packet-error.js';
import { PLAN_REVIEW_RUBRIC } from './plan-rubric.generated.js';
import { extractPlanReviewRubric } from './plan-rubric.js';
import { reviewDispositionContext } from './planning-accepted-boundary.js';
import { PlanningContextError, type PlanningContextRole } from './planning-context-error.js';
import { planningEvidenceRecords } from './planning-context-identity.js';
import { type PlanningRoleContext, resolvePlanningRoleContext } from './planning-role-context.js';
import { planningTicketOwner } from './planning-ticket-owner.js';
import { PRODUCT_PLAN_REVIEW_RUBRIC } from './product-plan-rubric.generated.js';
import { extractProductPlanReviewRubric } from './product-plan-rubric.js';
import { recordFinalizedScope } from './scope.js';
import { decodeReviewText } from './text.js';
export {
  assertActivePlanningAuthorCopy,
  PlanningContractCopyError,
} from '../planning/author-copy.js';
export { ReviewPacketError } from './packet-error.js';
export { PlanningContextError } from './planning-context-error.js';

const MAX_FILE_COUNT = 64;
const MAX_FILE_BYTES = 256 * 1024;
const MAX_PACKET_BYTES = 1024 * 1024;

export interface PreparedReviewPacket {
  readonly packet: ReviewPacket;
  readonly excludedTargets: readonly string[];
  readonly sourceRoot: string;
  readonly workspace: string;
  readonly sourceChanged: () => boolean;
  readonly snapshotChanged: () => boolean;
  readonly cleanup: () => void;
}

const PLANNING_KNOWLEDGE_ROLES = ['principles', 'personas', 'surfaces'] as const;
type PlanningKnowledgeRole = (typeof PLANNING_KNOWLEDGE_ROLES)[number];
type RequiredPlanningContextRole = PlanningContextRole;

function planningOverrides(
  cwd: string,
  role: PlanningKnowledgeRole,
): Record<string, unknown> | undefined {
  const configPath = nodePath.join(cwd, '.safeword/config.json');
  if (!existsSync(configPath)) return undefined;
  let config: unknown;
  try {
    config = JSON.parse(readFileSync(configPath, 'utf8'));
  } catch {
    throw new PlanningContextError(role, '.safeword/config.json');
  }
  if (!planningConfigRecord(config)) throw new PlanningContextError(role, '.safeword/config.json');
  const overrides = config.paths;
  if (overrides === undefined) return undefined;
  if (!planningConfigRecord(overrides))
    throw new PlanningContextError(role, '.safeword/config.json:paths');
  return overrides;
}
function planningConfigRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function requireValidPlanningOverride(cwd: string, role: PlanningKnowledgeRole): void {
  const overrides = planningOverrides(cwd, role);
  if (overrides !== undefined && Object.hasOwn(overrides, role)) {
    const value = overrides[role];
    if (typeof value !== 'string' || value.trim() === '')
      throw new PlanningContextError(role, `.safeword/config.json:paths.${role}`);
  }
}

function requiredPlanningKnowledgeSource(cwd: string, role: PlanningKnowledgeRole): string {
  requireValidPlanningOverride(cwd, role);
  return requiredPlanningSource(cwd, role, resolveConfiguredPath(cwd, role));
}

/** Only the registered data guide may come from the trusted native package. */
function planningSource(
  cwd: string,
  source: string,
  allowPackagedGuide: boolean,
): { readonly root: string; readonly source: string } {
  const project = { root: cwd, source };
  if (
    !allowPackagedGuide ||
    toReviewPath(nodePath.relative(cwd, source)) !== PLANNING_DATA_GUIDE_PATH
  )
    return project;
  try {
    lstatSync(source);
    return project;
  } catch (error) {
    if (!(error instanceof Error) || !('code' in error) || error.code !== 'ENOENT') throw error;
  }
  const template = SAFEWORD_SCHEMA.ownedFiles[PLANNING_DATA_GUIDE_PATH]?.template;
  if (template === undefined) throw new Error('The planning data guide is not registered.');
  const root = realpathSync(getTemplatesDirectory());
  return { root, source: nodePath.join(root, template) };
}

function requiredPlanningSource(
  cwd: string,
  role: RequiredPlanningContextRole,
  source: string,
): string {
  const relative = nodePath.relative(cwd, source);
  try {
    const resolved = planningSource(cwd, source, role === 'data');
    if (escapes(resolved.root, resolved.source) || !lstatSync(resolved.source).isFile()) {
      throw new PlanningContextError(role, relative);
    }
    if (escapes(resolved.root, realpathSync(resolved.source)))
      throw new PlanningContextError(role, relative);
    // Oversized files are rejected by bounded packet capture. Do not read them
    // into memory merely to check for empty content.
    if (
      lstatSync(resolved.source).size <= MAX_FILE_BYTES &&
      readFileSync(resolved.source, 'utf8').trim() === ''
    ) {
      throw new PlanningContextError(role, relative);
    }
  } catch {
    throw new PlanningContextError(role, relative);
  }
  return relative;
}

function planningTicketMetadata(
  cwd: string,
  source: string,
  role: 'ticket' | 'parent',
): Record<string, unknown> {
  const relative = requiredPlanningSource(cwd, role, source);
  try {
    return parseTicketMetadata(readFileSync(source, 'utf8')).metadata;
  } catch {
    throw new PlanningContextError(role, relative);
  }
}

function declaredPlanningParent(
  ticket: Record<string, unknown>,
  ticketPath: string,
): string | undefined {
  if (!Object.hasOwn(ticket, 'parent')) return undefined;
  const parent = ticket.parent;
  if (
    typeof parent !== 'string' ||
    parent.trim() === '' ||
    parent !== parent.trim() ||
    /[\\/]/u.test(parent) ||
    parent === '.' ||
    parent === '..' ||
    parent === ticket.id
  ) {
    throw new PlanningContextError('parent', `${ticketPath}:parent`);
  }
  return parent;
}

function requiredProductParentContext(cwd: string, targets: readonly string[]): string[] {
  const target = targets[0];
  if (target === undefined) return [];
  const ticketSource = nodePath.join(nodePath.dirname(nodePath.resolve(cwd, target)), 'ticket.md');
  const ticket = planningTicketMetadata(cwd, ticketSource, 'ticket');
  const parent = declaredPlanningParent(ticket, nodePath.relative(cwd, ticketSource));
  if (parent === undefined) return [nodePath.relative(cwd, ticketSource)];
  const tickets = resolveTicketsDirectory(cwd);
  const candidates = readdirSync(tickets, { withFileTypes: true }).filter(
    entry => entry.isDirectory() && (entry.name === parent || entry.name.startsWith(`${parent}-`)),
  );
  const directory = candidates[0];
  if (candidates.length !== 1 || directory === undefined) {
    throw new PlanningContextError(
      'parent',
      nodePath.relative(cwd, nodePath.join(tickets, parent, 'spec.md')),
    );
  }
  const parentTicket = nodePath.join(tickets, directory.name, 'ticket.md');
  const parentMetadata = planningTicketMetadata(cwd, parentTicket, 'parent');
  if (parentMetadata.id !== parent || parentMetadata.type !== 'epic') {
    throw new PlanningContextError('parent', nodePath.relative(cwd, parentTicket));
  }
  const parentSpec = requiredPlanningSource(
    cwd,
    'parent',
    nodePath.join(tickets, directory.name, 'spec.md'),
  );
  return [nodePath.relative(cwd, ticketSource), nodePath.relative(cwd, parentTicket), parentSpec];
}

function requiredDownstreamProductContext(
  cwd: string,
  targets: readonly string[],
  planName: 'impl-plan.md' | 'execution-plan.md',
): string[] | undefined {
  const target = targets[0];
  if (targets.length !== 1 || target === undefined || nodePath.basename(target) !== planName)
    return [];
  const ticketDirectory = nodePath.dirname(nodePath.resolve(cwd, target));
  if (nodePath.dirname(ticketDirectory) !== resolveTicketsDirectory(cwd)) return [];
  if (!ownedPlanningTicket(cwd, target)) return undefined;
  const inherited = requiredProductParentContext(cwd, targets);
  const product = requiredPlanningSource(cwd, 'project', nodePath.join(ticketDirectory, 'spec.md'));
  const upstream =
    planName === 'execution-plan.md'
      ? [
          requiredPlanningSource(
            cwd,
            'accepted-upstream-plan',
            nodePath.join(ticketDirectory, 'impl-plan.md'),
          ),
        ]
      : [];
  // Capture the configured overview before deriving citations so discovery and
  // the reviewer both see the same bytes, even when the file is being edited.
  const architecture = resolveConfiguredPath(cwd, 'architecture');
  const overview = lstatSync(architecture, { throwIfNoEntry: false })?.isFile()
    ? [nodePath.relative(cwd, architecture)]
    : [];
  return [...inherited, product, ...upstream, ...overview];
}

function requiredPlanningBoundaryContext(
  cwd: string,
  kind: ReviewKind,
  targets: readonly string[],
  context: readonly string[],
  productPlan: boolean,
): string[] | undefined {
  if (productPlan) return requiredProductParentContext(cwd, targets);
  if (kind === 'scenario-gate') {
    const spec = context[0];
    if (
      spec === undefined ||
      nodePath.basename(spec) !== 'spec.md' ||
      !ownedPlanningTicket(cwd, spec)
    )
      return undefined;
    const inherited = requiredProductParentContext(cwd, [spec]);
    requiredPlanningSource(cwd, 'project', nodePath.resolve(cwd, spec));
    return inherited;
  }
  if (kind !== 'plan-implementation' && kind !== 'plan-execution') return undefined;
  const planName = kind === 'plan-implementation' ? 'impl-plan.md' : 'execution-plan.md';
  return requiredDownstreamProductContext(cwd, targets, planName);
}

function resolvedPlanningContext(
  cwd: string,
  kind: ReviewKind,
  targets: readonly string[],
  context: readonly string[],
  productPlan = false,
): readonly string[] {
  const inherited = requiredPlanningBoundaryContext(cwd, kind, targets, context, productPlan);
  if (inherited === undefined || inherited.length === 0) return context;
  const included = new Set([...targets, ...context].map(path => nodePath.resolve(cwd, path)));
  const resolved = [...context];
  const required = [
    ...inherited,
    ...PLANNING_KNOWLEDGE_ROLES.map(role => requiredPlanningKnowledgeSource(cwd, role)),
  ];
  for (const path of required) {
    const absolute = nodePath.resolve(cwd, path);
    if (!included.has(absolute)) {
      resolved.push(path);
      included.add(absolute);
    }
  }
  if (targets.length + resolved.length > MAX_FILE_COUNT) {
    throw new ReviewPacketError(`Review packet exceeds the ${MAX_FILE_COUNT}-file limit`);
  }
  return resolved;
}

interface CapturedFile {
  readonly source: string;
  readonly sourceRoot: string;
  readonly snapshot: string;
  readonly sha256: string;
  readonly device: number;
  readonly inode: number;
  readonly sourceSha256?: string;
  readonly sourceByteLimit?: number;
  readonly executable?: boolean;
  readonly baselineChanged?: () => boolean;
}

interface FileCandidate {
  readonly index: number;
  readonly source: string;
  readonly relative: string;
  readonly device: number;
  readonly inode: number;
  readonly size: number;
}

interface CapturedPacketFile {
  readonly index: number;
  readonly context: boolean;
  readonly file: ReviewPacketFile;
}

function serializedOverflowIndex(
  kind: ReviewKind,
  files: readonly CapturedPacketFile[],
  executionAttestation: RedExecutionAttestation | undefined,
): number | undefined {
  const logicalFiles: CapturedPacketFile['file'][] = [];
  const contextFiles: CapturedPacketFile['file'][] = [];
  for (const entry of files) {
    (entry.context ? contextFiles : logicalFiles).push(entry.file);
    const packet = {
      schema_version: 1,
      dispatch_id: '00000000-0000-0000-0000-000000000000',
      kind,
      logical_files: logicalFiles,
      ...(contextFiles.length > 0 && { context_files: contextFiles }),
      ...(executionAttestation !== undefined && { execution_attestation: executionAttestation }),
    };
    if (Buffer.byteLength(JSON.stringify(packet), 'utf8') > MAX_PACKET_BYTES) return entry.index;
  }
  return undefined;
}

function gitEnvironment(alternateObjects?: string): NodeJS.ProcessEnv {
  return {
    PATH: process.env.PATH,
    ...(process.platform === 'win32' && { SystemRoot: process.env.SystemRoot }),
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_ATTR_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: process.platform === 'win32' ? 'NUL' : '/dev/null',
    ...(alternateObjects !== undefined && { GIT_ALTERNATE_OBJECT_DIRECTORIES: alternateObjects }),
  };
}

function gitOutput(args: readonly string[], env: NodeJS.ProcessEnv): Buffer {
  const result = spawnSync('git', [...args], {
    env,
    encoding: 'buffer',
    timeout: 5000,
    maxBuffer: 256 * 1024,
  });
  if (result.status !== 0 || result.error !== undefined || !Buffer.isBuffer(result.stdout)) {
    throw new ReviewPacketError(
      'Git attributes could not be resolved for an oversized review target',
      'REVIEW_TARGET_ATTRIBUTE_UNAVAILABLE',
    );
  }
  return result.stdout;
}

function readRepoPrefix(root: string, env: NodeJS.ProcessEnv): string {
  const output = new TextDecoder('utf-8', { fatal: true }).decode(
    gitOutput(['-C', root, 'rev-parse', '--show-prefix'], env),
  );
  const prefix = parseGitProjectPrefix(output);
  if (prefix === undefined) {
    throw new ReviewPacketError(
      'Git attributes could not be resolved for an oversized review target',
      'REVIEW_TARGET_ATTRIBUTE_UNAVAILABLE',
    );
  }
  return prefix;
}

// The Git process and its exact binary response are one fail-closed trust boundary.
// eslint-disable-next-line complexity -- Each process and tuple check rejects unsafe classification.
function generatedTargets(root: string, files: readonly FileCandidate[]): Set<string> {
  if (files.length === 0) return new Set();
  try {
    const env = gitEnvironment();
    const commit = gitOutput(['-C', root, 'rev-parse', '--verify', 'HEAD^{commit}'], env)
      .toString('utf8')
      .trim();
    if (!/^[0-9a-f]{40,64}$/u.test(commit)) {
      throw new ReviewPacketError(
        'Git attributes could not be resolved for an oversized review target',
        'REVIEW_TARGET_ATTRIBUTE_UNAVAILABLE',
      );
    }
    const objectsPath = gitOutput(['-C', root, 'rev-parse', '--git-path', 'objects'], env)
      .toString('utf8')
      .trim();
    const objects = realpathSync(nodePath.resolve(root, objectsPath));
    const repoPrefix = readRepoPrefix(root, env);
    const repoPaths = files.map(file => `${repoPrefix}${file.relative}`);
    const isolatedGit = mkdtempSync(nodePath.join(tmpdir(), 'safeword-review-git-'));
    try {
      const bare = nodePath.join(isolatedGit, 'bare');
      const emptyTemplate = nodePath.join(isolatedGit, 'template');
      mkdirSync(emptyTemplate);
      gitOutput(['init', '--bare', '-q', `--template=${emptyTemplate}`, bare], env);
      const result = spawnSync(
        'git',
        [
          '--git-dir',
          bare,
          '-c',
          `core.attributesFile=${process.platform === 'win32' ? 'NUL' : '/dev/null'}`,
          'check-attr',
          `--source=${commit}`,
          '-z',
          '--stdin',
          'linguist-generated',
        ],
        {
          env: gitEnvironment(objects),
          input: Buffer.from(`${repoPaths.join('\0')}\0`),
          encoding: 'buffer',
          timeout: 5000,
          maxBuffer: 256 * 1024,
        },
      );
      if (result.status !== 0 || result.error !== undefined || !Buffer.isBuffer(result.stdout)) {
        throw new ReviewPacketError(
          'Git attributes could not be resolved for an oversized review target',
          'REVIEW_TARGET_ATTRIBUTE_UNAVAILABLE',
        );
      }
      const fields = new TextDecoder('utf-8', { fatal: true }).decode(result.stdout).split('\0');
      if (fields.pop() !== '' || fields.length !== files.length * 3) {
        throw new ReviewPacketError(
          'Git attributes returned an invalid response',
          'REVIEW_TARGET_ATTRIBUTE_UNAVAILABLE',
        );
      }
      const marked = new Set<string>();
      for (const [index, file] of files.entries()) {
        const offset = index * 3;
        if (fields[offset] !== repoPaths[index] || fields[offset + 1] !== 'linguist-generated') {
          throw new ReviewPacketError(
            'Git attributes returned an invalid response',
            'REVIEW_TARGET_ATTRIBUTE_UNAVAILABLE',
          );
        }
        if (fields[offset + 2] === 'true') marked.add(file.relative);
      }
      return marked;
    } finally {
      rmSync(isolatedGit, { recursive: true, force: true });
    }
  } catch (error) {
    if (error instanceof ReviewPacketError) throw error;
    throw new ReviewPacketError(
      'Git attributes could not be resolved for an oversized review target',
      'REVIEW_TARGET_ATTRIBUTE_UNAVAILABLE',
    );
  }
}

function oversizedState(root: string, file: FileCandidate): 'same' | 'outside' | 'changed' {
  try {
    const observed = lstatSync(file.source);
    if (escapes(root, realpathSync(file.source))) return 'outside';
    if (
      !observed.isFile() ||
      observed.dev !== file.device ||
      observed.ino !== file.inode ||
      observed.size !== file.size
    )
      return 'changed';
    return 'same';
  } catch {
    return 'changed';
  }
}

function collectOversizedOutcomes(
  root: string,
  files: readonly FileCandidate[],
  marked: ReadonlySet<string>,
  errors: { index: number; error: unknown }[],
  excluded: string[],
): void {
  for (const file of files) {
    const state = oversizedState(root, file);
    if (state !== 'same') {
      errors.push({
        index: file.index,
        error: new ReviewPacketError(
          state === 'outside'
            ? `Review target escapes the project: ${file.relative}`
            : `Review target changed while it was being classified: ${file.relative}`,
          state === 'outside' ? 'REVIEW_TARGET_OUTSIDE_PROJECT' : 'REVIEW_TARGET_CHANGED',
        ),
      });
      continue;
    }
    if (!marked.has(file.relative)) {
      errors.push({
        index: file.index,
        error: new ReviewPacketError(
          `Review target exceeds the ${MAX_FILE_BYTES}-byte limit: ${file.relative}`,
          'REVIEW_TARGET_TOO_LARGE',
        ),
      });
      continue;
    }
    excluded.push(file.relative);
  }
}

function requireScenarioTicketSpec(
  kind: ReviewKind,
  contextFiles: readonly { readonly path: string; readonly content: string }[],
): void {
  if (kind !== 'scenario-gate') return;
  const ticketSpec = contextFiles[0];
  if (
    ticketSpec === undefined ||
    nodePath.basename(ticketSpec.path) !== 'spec.md' ||
    ticketSpec.content.trim() === ''
  ) {
    throw new ReviewPacketError(
      'Scenario-gate review requires a non-blank spec.md as its first context file',
    );
  }
}

function requirePlanWorkArtifact(
  kind: ReviewKind,
  logicalFiles: readonly { readonly path: string; readonly content: string }[],
): void {
  if (kind !== 'plan-implementation') return;
  const plan = logicalFiles[0];
  if (
    logicalFiles.length !== 1 ||
    plan === undefined ||
    nodePath.basename(plan.path) !== 'impl-plan.md' ||
    plan.content.trim() === ''
  ) {
    throw new ReviewPacketError(
      'Plan-implementation review requires one non-blank impl-plan.md work file; pass supporting evidence with --context',
    );
  }
}

function requireExecutionPlanWorkArtifact(
  kind: ReviewKind,
  logicalFiles: readonly { readonly path: string; readonly content: string }[],
  contextFiles: readonly { readonly path: string; readonly content: string }[],
): void {
  if (kind !== 'plan-execution') return;
  const plan = logicalFiles[0];
  if (
    logicalFiles.length !== 1 ||
    plan === undefined ||
    nodePath.basename(plan.path) !== 'execution-plan.md' ||
    plan.content.trim() === ''
  ) {
    throw new ReviewPacketError(
      'Plan-execution review requires one non-blank execution-plan.md work file; pass supporting evidence with --context',
    );
  }
  const implementationPlan = contextFiles.find(
    file => nodePath.basename(file.path) === 'impl-plan.md' && file.content.trim() !== '',
  );
  const scenarios = contextFiles.find(
    file => nodePath.extname(file.path) === '.feature' && file.content.trim() !== '',
  );
  if (implementationPlan === undefined || scenarios === undefined) {
    throw new ReviewPacketError(
      'Plan-execution review requires a non-blank impl-plan.md and approved .feature scenarios as context',
    );
  }
}

function designApprovalGate(root: string): boolean {
  const configPath = nodePath.join(root, '.safeword', 'config.json');
  if (!existsSync(configPath)) return false;
  try {
    const value: unknown = JSON.parse(readFileSync(configPath, 'utf8'));
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      throw new Error('configuration root is not an object');
    }
    return (value as { readonly designApprovalGate?: unknown }).designApprovalGate === true;
  } catch {
    throw new ReviewPacketError(
      'Plan-execution review cannot read designApprovalGate from .safeword/config.json.',
    );
  }
}

function retainedDeliveryDefinition(
  kind: ReviewKind,
  logicalFiles: readonly { readonly content: string }[],
  root: string,
): ExecutionPlanDeliveryDefinition | undefined {
  if (kind !== 'plan-execution') return undefined;
  if (!hasCanonicalDeliveryContractIdentity()) {
    throw new ReviewPacketError(
      'Plan-execution review refused: installed package differs from the canonical delivery-contract identity.',
    );
  }
  const plan = logicalFiles[0];
  if (plan === undefined) return undefined;
  const parsed = parseDeliveryPlanContract(plan.content);
  if (!parsed.ok) throw new ReviewPacketError(`Plan-execution review refused: ${parsed.message}`);
  return createExecutionPlanDeliveryDefinition(parsed, designApprovalGate(root));
}

function designApprovalConfigChanged(
  kind: ReviewKind,
  root: string,
  retained: ExecutionPlanDeliveryDefinition | undefined,
): boolean {
  if (kind !== 'plan-execution' || retained === undefined) return false;
  try {
    return designApprovalGate(root) !== retained.design_approval_gate;
  } catch {
    return true;
  }
}

function packetDeliveryDefinition(definition: ExecutionPlanDeliveryDefinition | undefined): {
  readonly execution_plan_delivery_definition?: ExecutionPlanDeliveryDefinition;
} {
  return definition === undefined ? {} : { execution_plan_delivery_definition: definition };
}

function packetNormalizedPlanDigest(
  kind: ReviewKind,
  logicalFiles: readonly { readonly content: string }[],
): { readonly execution_plan_normalized_digest?: string } {
  const plan = logicalFiles[0];
  return kind === 'plan-execution' && plan !== undefined
    ? { execution_plan_normalized_digest: normalizedExecutionPlanDigest(plan.content) }
    : {};
}

function requireExecutableRedAttestation(
  kind: ReviewKind,
  attestation: RedExecutionAttestation | undefined,
): void {
  if (kind === 'executable-red' && attestation === undefined) {
    throw new ReviewPacketError('Executable-red review requires a trusted execution attestation');
  }
  if (kind !== 'executable-red' && attestation !== undefined) {
    throw new ReviewPacketError(
      'Trusted execution attestations are accepted only for executable-red review',
    );
  }
}

export type PlanningContractUse = 'dispatch' | 'currency';

interface ReviewPacketExecution {
  readonly pendingCorrections?: readonly PlanningCorrectionFinding[];
  /** Trusted status reconstruction only; never serialized or accepted from CLI input. */
  readonly planningContractUse?: PlanningContractUse;
  readonly attestation?: RedExecutionAttestation;
  readonly planContract?: PlanContractPair;
  /** Fingerprint preparation only: no review is dispatched from this packet. */
  readonly allowMissingExecutableRedAttestation?: boolean;
}

function packetPendingCorrections(execution: ReviewPacketExecution): Partial<ReviewPacket> {
  return execution.pendingCorrections === undefined
    ? {}
    : { pending_corrections: execution.pendingCorrections };
}

function checkedExecutionAttestation(
  kind: ReviewKind,
  execution: ReviewPacketExecution,
): RedExecutionAttestation | undefined {
  if (kind !== 'executable-red' || execution.allowMissingExecutableRedAttestation !== true) {
    requireExecutableRedAttestation(kind, execution.attestation);
  }
  return execution.attestation;
}

function digest(content: string | Buffer): string {
  return createHash('sha256').update(content).digest('hex');
}

function planObligations(contract: string): string[] {
  return Array.from(contract.matchAll(/^- \*\*([^*]+):\*\*/gmu), match => match[1]?.trim() ?? '');
}

/** Build the byte identities shared by plan authors and reviewers. */
export function assemblePlanContract(
  authorRubric?: string,
  reviewerRubric?: string,
): PlanContractPair {
  if (authorRubric === undefined || authorRubric.trim() === '') {
    throw new ReviewPacketError('The authoring contract copy is missing or blank.');
  }
  if (reviewerRubric === undefined || reviewerRubric.trim() === '') {
    throw new ReviewPacketError('The generated reviewer contract copy is missing or blank.');
  }
  return {
    author: { sha256: digest(authorRubric), obligations: planObligations(authorRubric) },
    reviewer: { sha256: digest(reviewerRubric), obligations: planObligations(reviewerRubric) },
  };
}

function packagedPlanAuthorRubric(): string {
  const source = packagedPlanningAuthor('plan-implementation');
  try {
    return extractPlanReviewRubric(source);
  } catch {
    throw new ReviewPacketError(
      'The packaged decision-quality contract is unavailable, so Safeword cannot author or approve an Implementation Plan. Run `bun run generate:plan-rubric`, rebuild the Safeword package, and retry.',
    );
  }
}

function packagedExecutionPlanAuthorRubric(): string {
  const source = packagedPlanningAuthor('plan-execution');
  try {
    return extractExecutionPlanReviewRubric(source);
  } catch {
    throw new ReviewPacketError(
      'The packaged Execution Planning authoring contract copy is unavailable, so Safeword cannot author or approve an Execution Plan. Run `bun run generate:execution-plan-rubric`, rebuild the Safeword package, and retry.',
    );
  }
}

export function packagedPlanContract(
  kind: 'plan-implementation' | 'plan-execution',
): PlanContractPair {
  const authorRubric =
    kind === 'plan-execution' ? packagedExecutionPlanAuthorRubric() : packagedPlanAuthorRubric();
  const reviewerRubric =
    kind === 'plan-execution' ? EXECUTION_PLAN_REVIEW_RUBRIC : PLAN_REVIEW_RUBRIC;
  return assemblePlanContract(authorRubric, reviewerRubric);
}

function ownedPlanningTicket(root: string, target: string): boolean {
  const ticketDirectory = nodePath.dirname(nodePath.resolve(root, target));
  if (nodePath.dirname(ticketDirectory) !== resolveTicketsDirectory(root)) return false;
  const ticketPath = nodePath.join(ticketDirectory, 'ticket.md');
  const metadata = planningTicketMetadata(root, ticketPath, 'ticket');
  return planningTicketOwner(
    metadata,
    nodePath.basename(ticketDirectory),
    nodePath.relative(root, ticketPath),
  );
}

function assertAuthorCopyForDispatch(
  cwd: string,
  phase: PlanningPhase,
  use: PlanningContractUse,
): void {
  if (use === 'dispatch') assertActivePlanningAuthorCopy(cwd, phase);
}

function contractForUse(kind: PlanningPhase, use: PlanningContractUse): PlanContractPair {
  const rubric = {
    'product-plan': PRODUCT_PLAN_REVIEW_RUBRIC,
    'plan-implementation': PLAN_REVIEW_RUBRIC,
    'plan-execution': EXECUTION_PLAN_REVIEW_RUBRIC,
  }[kind];
  if (use === 'currency') {
    // Read bounded installed rules rather than trusting compiled copies. Whole-file
    // integrity remains a separate dispatch/admission requirement.
    const source = packagedPlanningAuthor(kind, false);
    const extract = {
      'product-plan': extractProductPlanReviewRubric,
      'plan-implementation': extractPlanReviewRubric,
      'plan-execution': extractExecutionPlanReviewRubric,
    }[kind];
    const contract = assemblePlanContract(extract(source), rubric);
    if (contract.author.sha256 !== contract.reviewer.sha256)
      throw new ReviewPacketError(
        'The current canonical planning contract differs from the reviewed contract.',
      );
    return contract;
  }
  const contract =
    kind === 'product-plan'
      ? assemblePlanContract(extractProductPlanReviewRubric(packagedPlanningAuthor(kind)), rubric)
      : packagedPlanContract(kind);
  if (contract.author.sha256 !== contract.reviewer.sha256)
    throw new ReviewPacketError(
      `The stale generated reviewer contract copy for ${kind} differs from the packaged canonical contract-byte identity. Reinstall or reconcile the intact Safeword distribution, then retry.`,
    );
  return contract;
}

function upstreamPlanContract(
  planningTarget: boolean,
  kind: ReviewKind,
  use: PlanningContractUse,
): Pick<ReviewPacket, 'upstream_plan_contract'> {
  if (!planningTarget || kind !== 'plan-execution') return {};
  return { upstream_plan_contract: contractForUse('plan-implementation', use) };
}

function productPlanWorkTarget(
  cwd: string,
  kind: ReviewKind,
  files: readonly ReviewPacketFile[],
): boolean {
  if (kind !== 'quality-review' || files.length !== 1) return false;
  const target = files[0];
  if (target === undefined || nodePath.basename(target.path) !== 'spec.md') return false;
  const ticketDirectory = nodePath.dirname(nodePath.resolve(cwd, target.path));
  if (nodePath.dirname(ticketDirectory) !== resolveTicketsDirectory(cwd)) return false;
  const ticketPath = nodePath.join(ticketDirectory, 'ticket.md');
  const relativeTicketPath = nodePath.relative(cwd, ticketPath);
  const marked = target.content.includes('<!-- safeword:product-plan-contract:v1 -->');
  if (!existsSync(ticketPath)) {
    if (marked) throw new PlanningContextError('ticket', relativeTicketPath);
    return false;
  }
  const metadata = planningTicketMetadata(cwd, ticketPath, 'ticket');
  if (marked && metadata.product_plan_contract !== 'v1')
    throw new PlanningContextError('ticket', relativeTicketPath);
  return planningTicketOwner(metadata, nodePath.basename(ticketDirectory), relativeTicketPath);
}

function packetPlanContract(
  kind: ReviewKind,
  configured: PlanContractPair | undefined,
  cwd: string,
  targets: readonly string[],
  options: { readonly use: PlanningContractUse; readonly productTarget: boolean },
): Pick<ReviewPacket, 'planning_phase' | 'plan_contract' | 'upstream_plan_contract'> {
  if (options.productTarget) {
    assertAuthorCopyForDispatch(cwd, 'product-plan', options.use);
    return {
      planning_phase: 'product-plan',
      plan_contract: contractForUse('product-plan', options.use),
    };
  }
  if (kind !== 'plan-implementation' && kind !== 'plan-execution') return {};
  const target = targets.length === 1 ? targets[0] : undefined;
  assertAuthorCopyForDispatch(cwd, kind, options.use);
  const expected = kind === 'plan-implementation' ? 'impl-plan.md' : 'execution-plan.md';
  const planningTarget =
    target !== undefined &&
    nodePath.basename(target) === expected &&
    ownedPlanningTicket(cwd, target);
  return {
    ...(planningTarget && { planning_phase: kind }),
    plan_contract: configured ?? contractForUse(kind, options.use),
    ...upstreamPlanContract(planningTarget, kind, options.use),
  };
}

function fileDigest(path: string): string | undefined {
  let descriptor: number | undefined;
  try {
    descriptor = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
    const stat = fstatSync(descriptor);
    if (!stat.isFile() || stat.size > MAX_FILE_BYTES) return undefined;
    const bytes = readBounded(descriptor, MAX_FILE_BYTES);
    return bytes === undefined ? undefined : digest(bytes);
  } catch {
    // Integrity checks fail closed: deletion and unreadability both mean the
    // source can no longer be proven equal to the captured packet.
    return undefined;
  } finally {
    if (descriptor !== undefined) closeSync(descriptor);
  }
}

function readBounded(descriptor: number, maxBytes: number): Buffer | undefined {
  const buffer = Buffer.allocUnsafe(maxBytes + 1);
  let length = 0;
  while (length < buffer.length) {
    // eslint-disable-next-line unicorn/no-null -- Node uses null for the descriptor's current position.
    const read = readSync(descriptor, buffer, length, buffer.length - length, null);
    if (read === 0) return buffer.subarray(0, length);
    length += read;
  }
  return undefined;
}

function capturedSourceChanged(file: CapturedFile, descriptor: number, mode: number): boolean {
  if (file.executable !== undefined && Boolean(mode & 0o111) !== file.executable) return true;
  const bytes = readBounded(descriptor, file.sourceByteLimit ?? MAX_FILE_BYTES);
  if (bytes === undefined || digest(bytes) !== (file.sourceSha256 ?? file.sha256)) return true;
  return file.baselineChanged?.() ?? false;
}

function sourceFileChanged(file: CapturedFile): boolean {
  let descriptor: number | undefined;
  try {
    descriptor = openSync(file.source, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
    const current = fstatSync(descriptor);
    if (!current.isFile() || current.dev !== file.device || current.ino !== file.inode) return true;
    if (escapes(file.sourceRoot, realpathSync(file.source))) return true;
    return capturedSourceChanged(file, descriptor, current.mode);
  } catch {
    return true;
  } finally {
    if (descriptor !== undefined) closeSync(descriptor);
  }
}

function requireStableSources(files: readonly CapturedFile[]): void {
  if (files.some(file => sourceFileChanged(file))) {
    throw new ReviewPacketError(
      'Review target changed after packet capture',
      'REVIEW_TARGET_CHANGED',
    );
  }
}

function throwFirstTargetError(errors: { index: number; error: unknown }[]): void {
  if (errors.length === 0) return;
  errors.sort((left, right) => left.index - right.index);
  throw errors[0]?.error;
}

// eslint-disable-next-line complexity -- Each validation rejects a distinct unsafe capture state.
function readContainedText(
  root: string,
  source: string,
  target: string,
  packetBytesRemaining: number,
  maxFileBytes = MAX_FILE_BYTES,
): {
  readonly bytes: Buffer;
  readonly content: string;
  readonly device: number;
  readonly inode: number;
  readonly mode: number;
} {
  const descriptor = openSync(source, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
  try {
    const opened = fstatSync(descriptor);
    if (!opened.isFile()) {
      throw new ReviewPacketError(
        `Review target is not a regular file: ${target}`,
        'REVIEW_TARGET_NOT_REGULAR',
      );
    }
    if (opened.size > maxFileBytes) {
      throw new ReviewPacketError(
        `Review target changed while it was being captured: ${target}`,
        'REVIEW_TARGET_CHANGED',
      );
    }
    if (opened.size > packetBytesRemaining) {
      throw new ReviewPacketError(
        `Review packet exceeds the ${MAX_PACKET_BYTES}-byte limit`,
        'REVIEW_PACKET_TOO_LARGE',
      );
    }
    const resolved = realpathSync(source);
    if (escapes(root, resolved)) {
      throw new ReviewPacketError(
        `Review target escapes the project: ${target}`,
        'REVIEW_TARGET_OUTSIDE_PROJECT',
      );
    }
    const observed = lstatSync(resolved);
    if (opened.dev !== observed.dev || opened.ino !== observed.ino) {
      throw new ReviewPacketError(
        `Review target changed while it was being captured: ${target}`,
        'REVIEW_TARGET_CHANGED',
      );
    }
    const bytes = readBounded(descriptor, maxFileBytes);
    if (bytes?.byteLength !== opened.size) {
      throw new ReviewPacketError(
        `Review target changed while it was being captured: ${target}`,
        'REVIEW_TARGET_CHANGED',
      );
    }
    const content = decodeReviewText(bytes, target);
    return { bytes, content, device: opened.dev, inode: opened.ino, mode: opened.mode };
  } finally {
    closeSync(descriptor);
  }
}

type CapturePolicy = 'full' | 'lockfile' | 'deferred';
type CapturedText = Omit<CapturedFile, 'source' | 'sourceRoot' | 'snapshot' | 'sha256'> & {
  readonly bytes: Buffer;
  readonly file: ReviewPacketFile;
};

function capturePolicy(
  root: string,
  kind: ReviewKind,
  file: FileCandidate,
  allowGenerated: boolean,
): CapturePolicy {
  if (file.size <= MAX_FILE_BYTES) return 'full';
  if (!allowGenerated) {
    throw new ReviewPacketError(
      `Review target exceeds the ${MAX_FILE_BYTES}-byte limit: ${file.relative}`,
      'REVIEW_TARGET_TOO_LARGE',
    );
  }
  const eligible = kind === 'quality-review' && nodePath.basename(file.relative) === 'bun.lock';
  if (!eligible || generatedTargets(root, [file]).has(file.relative)) return 'deferred';
  if (file.size > MAX_LOCKFILE_SOURCE_BYTES) {
    throw new ReviewPacketError(
      `Lockfile source exceeds the ${MAX_LOCKFILE_SOURCE_BYTES}-byte capture limit: ${file.relative}`,
      'REVIEW_TARGET_TOO_LARGE',
    );
  }
  return 'lockfile';
}

function projectedText(root: string, sourceRoot: string, candidate: FileCandidate): CapturedText {
  const original = readContainedText(
    sourceRoot,
    candidate.source,
    candidate.relative,
    MAX_LOCKFILE_SOURCE_BYTES,
    MAX_LOCKFILE_SOURCE_BYTES,
  );
  if (
    original.device !== candidate.device ||
    original.inode !== candidate.inode ||
    original.bytes.length !== candidate.size
  ) {
    throw new ReviewPacketError(
      'Lockfile changed while it was being captured',
      'REVIEW_TARGET_CHANGED',
    );
  }
  const executable = Boolean(original.mode & 0o111);
  const projection = prepareLockfileDiff({
    root,
    relative: candidate.relative,
    bytes: original.bytes,
    executable,
    environment: gitEnvironment(),
    maxFileBytes: MAX_FILE_BYTES,
  });
  return {
    bytes: Buffer.from(projection.file.content),
    file: projection.file,
    device: original.device,
    inode: original.inode,
    sourceSha256: projection.file.representation.source_sha256,
    sourceByteLimit: MAX_LOCKFILE_SOURCE_BYTES,
    executable,
    baselineChanged: projection.baselineChanged,
  };
}

function captureText(
  root: string,
  sourceRoot: string,
  candidate: FileCandidate,
  policy: Exclude<CapturePolicy, 'deferred'>,
  remainingBytes: number,
): CapturedText {
  if (policy === 'lockfile') return projectedText(root, sourceRoot, candidate);
  const original = readContainedText(
    sourceRoot,
    candidate.source,
    candidate.relative,
    remainingBytes,
  );
  return {
    bytes: original.bytes,
    file: { path: candidate.relative, content: original.content },
    device: original.device,
    inode: original.inode,
  };
}

function escapes(root: string, candidate: string): boolean {
  const relative = nodePath.relative(root, candidate);
  return (
    relative === '..' || relative.startsWith(`..${nodePath.sep}`) || nodePath.isAbsolute(relative)
  );
}

export function toReviewPath(relative: string, separator = nodePath.sep): string {
  return relative.split(separator).join('/');
}

function snapshotEntries(root: string, directory = root): string[] {
  return readdirSync(directory).flatMap(name => {
    const path = nodePath.join(directory, name);
    const relative = nodePath.relative(root, path);
    const stats = lstatSync(path);
    if (stats.isDirectory()) return [`directory:${relative}`, ...snapshotEntries(root, path)];
    if (stats.isFile()) return [`file:${relative}`];
    return [`other:${relative}`];
  });
}

function planningRoleSources(
  cwd: string,
  context: PlanningRoleContext | undefined,
  included: ReadonlySet<string>,
): string[] {
  const sources = context?.dependencies.map(source =>
    requiredPlanningSource(cwd, source.role, nodePath.resolve(cwd, source.path)),
  );
  return [...new Set(sources).difference(included)];
}

function requirePacketFileCount(count: number): void {
  if (count > MAX_FILE_COUNT)
    throw new ReviewPacketError(`Review packet exceeds the ${MAX_FILE_COUNT}-file limit`);
}

function packetPlanningContext(context: PlanningRoleContext | undefined): Partial<ReviewPacket> {
  return context === undefined ? {} : { planning_context: context };
}

function packetRoleFile(
  context: PlanningRoleContext | undefined,
  files: readonly { readonly path: string; readonly content: string }[],
  role: 'ticket' | 'project',
): { readonly path: string; readonly content: string } | undefined {
  const path = context?.dependencies.find(source => source.role === role)?.path;
  if (path === undefined) return undefined;
  const file = files.find(candidate => candidate.path === path);
  if (file === undefined) throw new PlanningContextError(role, path);
  return file;
}

function packetDispositionContext(
  kind: ReviewKind,
  context: PlanningRoleContext | undefined,
  files: readonly { readonly path: string; readonly content: string }[],
): Partial<ReviewPacket> {
  const ticket = packetRoleFile(context, files, 'ticket');
  if (ticket === undefined) return {};
  if (parseTicketMetadata(ticket.content).metadata.review_dispositions === undefined) return {};
  const project = packetRoleFile(context, files, 'project');
  if (project === undefined) throw new PlanningContextError('project', 'spec.md');
  try {
    const disposition = reviewDispositionContext(ticket.content, project.content, kind);
    return disposition === undefined ? {} : { review_disposition_context: disposition };
  } catch {
    throw new PlanningContextError('ticket', ticket.path);
  }
}

function validatePlanEvidence(kind: ReviewKind, files: readonly ReviewPacketFile[]): void {
  if (kind !== 'plan-implementation' && kind !== 'plan-execution') return;
  for (const file of files)
    if (nodePath.basename(file.path) === 'impl-plan.md') planningEvidenceRecords(file.content);
}

// Keep validation, generated classification, and packet capture in one atomic preflight.
// eslint-disable-next-line complexity -- A partial packet must never escape this boundary.
function prepareReviewPacketUnsafe(
  cwd: string,
  kind: ReviewKind,
  targets: readonly string[],
  context: readonly string[] = [],
  execution: ReviewPacketExecution = {},
): PreparedReviewPacket {
  const executionAttestation = checkedExecutionAttestation(kind, execution);
  const canonicalRoot = realpathSync(cwd);
  const workspace = mkdtempSync(nodePath.join(tmpdir(), 'safeword-review-'));
  const tracked: CapturedFile[] = [];
  const oversized: FileCandidate[] = [];
  const captured: CapturedPacketFile[] = [];
  const targetErrors: { index: number; error: unknown }[] = [];
  const excludedTargets: string[] = [];
  const expectedSnapshotEntries = new Set<string>();
  let logicalFiles: { path: string; content: string }[];
  let contextFiles: { path: string; content: string }[];
  let planningContext: PlanningRoleContext | undefined;
  let planningContract: ReturnType<typeof packetPlanContract>;
  let dispositionContext: Partial<ReviewPacket>;
  let deliveryDefinition: ExecutionPlanDeliveryDefinition | undefined;
  try {
    let packetBytes = 0;
    const captureFiles = (
      files: readonly string[],
      allowGenerated: boolean,
      offset: number,
      allowPackagedGuide = false,
    ): { path: string; content: string }[] =>
      files.flatMap((target, index) => {
        try {
          const projectSource = nodePath.resolve(canonicalRoot, target);
          const relative = nodePath.relative(canonicalRoot, projectSource);
          if (escapes(canonicalRoot, projectSource)) {
            throw new ReviewPacketError(
              `Review target escapes the project: ${target}`,
              'REVIEW_TARGET_OUTSIDE_PROJECT',
            );
          }
          const { root: sourceRoot, source } = planningSource(
            canonicalRoot,
            projectSource,
            allowPackagedGuide,
          );
          const stats = lstatSync(source);
          if (escapes(sourceRoot, realpathSync(source))) {
            throw new ReviewPacketError(
              `Review target escapes the project: ${target}`,
              'REVIEW_TARGET_OUTSIDE_PROJECT',
            );
          }
          if (!stats.isFile()) {
            throw new ReviewPacketError(
              `Review target is not a regular file: ${target}`,
              'REVIEW_TARGET_NOT_REGULAR',
            );
          }
          const candidate: FileCandidate = {
            index: offset + index,
            source,
            relative: toReviewPath(relative),
            device: stats.dev,
            inode: stats.ino,
            size: stats.size,
          };
          const policy = capturePolicy(canonicalRoot, kind, candidate, allowGenerated);
          if (policy === 'deferred') {
            oversized.push(candidate);
            return [];
          }
          // Hard links remain regular contained files; capture copies exact bytes.
          const { file, bytes, ...identity } = captureText(
            canonicalRoot,
            sourceRoot,
            candidate,
            policy,
            MAX_PACKET_BYTES - packetBytes,
          );
          const fileBytes = bytes.byteLength;
          if (fileBytes > MAX_FILE_BYTES) {
            throw new Error(`Review target exceeds the ${MAX_FILE_BYTES}-byte limit: ${target}`);
          }
          packetBytes += fileBytes;
          if (packetBytes > MAX_PACKET_BYTES) {
            throw new ReviewPacketError(
              `Review packet exceeds the ${MAX_PACKET_BYTES}-byte limit`,
              'REVIEW_PACKET_TOO_LARGE',
            );
          }
          const snapshot = nodePath.join(workspace, relative);
          mkdirSync(nodePath.dirname(snapshot), { recursive: true });
          writeFileSync(snapshot, bytes, { mode: 0o600 });
          let parent = nodePath.dirname(relative);
          while (parent !== '.') {
            expectedSnapshotEntries.add(`directory:${parent}`);
            parent = nodePath.dirname(parent);
          }
          expectedSnapshotEntries.add(`file:${relative}`);
          tracked.push({ source, sourceRoot, snapshot, sha256: digest(bytes), ...identity });
          captured.push({ index: offset + index, context: !allowGenerated, file });
          return [file];
        } catch (error) {
          targetErrors.push({ index: offset + index, error });
          return [];
        }
      });
    const seen = new Set<string>();
    const rejectDuplicate = (target: string): void => {
      const relative = nodePath.relative(canonicalRoot, nodePath.resolve(canonicalRoot, target));
      if (seen.has(relative)) {
        throw new Error(`Review packet contains a duplicate file: ${target}`);
      }
      seen.add(relative);
    };
    const uniqueTargets: string[] = [];
    for (const target of targets) {
      const relative = nodePath.relative(canonicalRoot, nodePath.resolve(canonicalRoot, target));
      if (seen.has(relative)) continue;
      rejectDuplicate(target);
      uniqueTargets.push(target);
    }
    requirePacketFileCount(uniqueTargets.length + context.length);
    logicalFiles = captureFiles(uniqueTargets, true, 0);
    const productTarget = productPlanWorkTarget(canonicalRoot, kind, logicalFiles);
    context = resolvedPlanningContext(canonicalRoot, kind, uniqueTargets, context, productTarget);
    for (const target of context) rejectDuplicate(target);
    if (uniqueTargets.length + context.length > MAX_FILE_COUNT) {
      throw new ReviewPacketError(
        `Review packet exceeds the ${MAX_FILE_COUNT}-file limit`,
        'REVIEW_PACKET_TOO_LARGE',
      );
    }
    contextFiles = captureFiles(context, false, uniqueTargets.length);
    requireStableSources(tracked);
    const overflowIndex = serializedOverflowIndex(kind, captured, executionAttestation);
    if (overflowIndex !== undefined) {
      targetErrors.push({
        index: overflowIndex,
        error: new ReviewPacketError(
          `Review packet exceeds the ${MAX_PACKET_BYTES}-byte limit`,
          'REVIEW_PACKET_TOO_LARGE',
        ),
      });
    }
    let marked: Set<string>;
    try {
      marked = generatedTargets(canonicalRoot, oversized);
    } catch (error) {
      const firstOversizedIndex = oversized[0]?.index ?? Infinity;
      const earlierFailure = targetErrors
        .filter(failure => failure.index < firstOversizedIndex)
        .toSorted((left, right) => left.index - right.index)[0];
      throw earlierFailure?.error ?? error;
    }
    collectOversizedOutcomes(canonicalRoot, oversized, marked, targetErrors, excludedTargets);
    requireStableSources(tracked);
    throwFirstTargetError(targetErrors);
    if (logicalFiles.length === 0) {
      throw new ReviewPacketError(
        targets.length === 0
          ? 'Review has no submitted targets'
          : 'Review has no eligible targets after generated outputs are excluded',
        'REVIEW_NO_ELIGIBLE_TARGETS',
      );
    }
    validatePlanEvidence(kind, [...logicalFiles, ...contextFiles]);
    requireScenarioTicketSpec(kind, contextFiles);
    requirePlanWorkArtifact(kind, logicalFiles);
    requireExecutionPlanWorkArtifact(kind, logicalFiles, contextFiles);
    deliveryDefinition = retainedDeliveryDefinition(kind, logicalFiles, canonicalRoot);
    planningContract = packetPlanContract(
      kind,
      execution.planContract,
      canonicalRoot,
      uniqueTargets,
      { use: execution.planningContractUse ?? 'dispatch', productTarget },
    );
    planningContext = resolvePlanningRoleContext(
      canonicalRoot,
      kind,
      planningContract.planning_phase,
      logicalFiles,
      contextFiles,
    );
    const additional = planningRoleSources(canonicalRoot, planningContext, seen);
    requirePacketFileCount(uniqueTargets.length + context.length + additional.length);
    contextFiles.push(
      ...captureFiles(additional, false, uniqueTargets.length + context.length, true),
    );
    requireStableSources(tracked);
    throwFirstTargetError(targetErrors);
    dispositionContext = packetDispositionContext(kind, planningContext, [
      ...logicalFiles,
      ...contextFiles,
    ]);
  } catch (error) {
    rmSync(workspace, { recursive: true, force: true });
    throw error;
  }
  const packet: ReviewPacket = {
    ...packetPendingCorrections(execution),
    schema_version: 1,
    dispatch_id: randomUUID(),
    kind,
    logical_files: logicalFiles,
    ...(contextFiles.length > 0 && { context_files: contextFiles }),
    ...planningContract,
    ...packetPlanningContext(planningContext),
    ...dispositionContext,
    ...packetDeliveryDefinition(deliveryDefinition),
    ...packetNormalizedPlanDigest(kind, logicalFiles),
    ...(executionAttestation !== undefined && { execution_attestation: executionAttestation }),
  };
  if (Buffer.byteLength(JSON.stringify(packet), 'utf8') > MAX_PACKET_BYTES) {
    rmSync(workspace, { recursive: true, force: true });
    throw new ReviewPacketError(
      `Review packet exceeds the ${MAX_PACKET_BYTES}-byte limit`,
      'REVIEW_PACKET_TOO_LARGE',
    );
  }
  return {
    packet,
    excludedTargets,
    sourceRoot: canonicalRoot,
    workspace,
    sourceChanged: () =>
      tracked.some(file => sourceFileChanged(file)) ||
      designApprovalConfigChanged(kind, canonicalRoot, deliveryDefinition),
    snapshotChanged: () => {
      if (tracked.some(file => fileDigest(file.snapshot) !== file.sha256)) return true;
      try {
        const actualEntries = snapshotEntries(workspace);
        return (
          actualEntries.length !== expectedSnapshotEntries.size ||
          actualEntries.some(entry => !expectedSnapshotEntries.has(entry))
        );
      } catch {
        return true;
      }
    },
    cleanup: () => {
      rmSync(workspace, { recursive: true, force: true });
    },
  };
}

export function prepareReviewPacket(
  cwd: string,
  kind: ReviewKind,
  targets: readonly string[],
  context: readonly string[] = [],
  execution: ReviewPacketExecution = {},
): PreparedReviewPacket {
  try {
    const prepared = prepareReviewPacketUnsafe(cwd, kind, targets, context, execution);
    recordFinalizedScope(prepared.excludedTargets);
    return prepared;
  } catch (error) {
    if (error instanceof ReviewPacketError) throw error;
    const message = error instanceof Error ? error.message : '';
    throw new ReviewPacketError(
      message.startsWith('Review ')
        ? message
        : 'Review packet could not be prepared. Check that every target and context path exists and is readable.',
    );
  }
}

/** Keep required-context and author-copy recovery typed at public dispatch boundaries. */
export function planningPacketError(
  error: unknown,
): PlanningContractCopyError | PlanningContextError | undefined {
  return error instanceof PlanningContractCopyError || error instanceof PlanningContextError
    ? error
    : undefined;
}
