import { createHash, randomUUID } from 'node:crypto';
import {
  appendFileSync,
  closeSync,
  constants,
  existsSync,
  fsyncSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  unlinkSync,
  writeFileSync,
  writeSync,
} from 'node:fs';
import nodePath from 'node:path';

import {
  type CompatibilityChange,
  compatibilityHistory,
} from '../../templates/hooks/lib/approval-compatibility.js';

export type DesignDecision = 'approved' | 'declined';

export interface DesignApprovalBasis {
  readonly contractDigest: string;
  readonly contextDigest: string;
  readonly contextVersion: 1;
}

function basisKey(basis: DesignApprovalBasis | undefined): string {
  return basis === undefined
    ? ''
    : JSON.stringify([basis.contextVersion, basis.contractDigest, basis.contextDigest]);
}

interface DecisionIdentity {
  readonly basis?: DesignApprovalBasis;
  readonly authorityRef: string;
  readonly decision: DesignDecision;
  readonly planDigest: string;
  readonly ticket: string;
}

interface DecisionEvent extends DecisionIdentity {
  readonly appendPosition: number;
  readonly fencingGeneration: number;
  readonly idempotencyKey: string;
  readonly kind: 'design-decision' | 'design-decision:v2';
  readonly phase: 'plan-implementation';
  readonly timestamp: string;
}

interface PositionedLedgerEvent {
  readonly appendPosition: number;
  readonly fencingGeneration: number;
}

interface DeliveryProofStream {
  readonly bytes: number;
  readonly sha256: string;
}

export interface DeliveryProofIdentity {
  readonly ticket: string;
  readonly itemId: string;
  readonly proofId: string;
  readonly method: 'command' | 'review_receipt';
  readonly scope: 'unit' | 'integration' | 'E2E' | 'eval';
  readonly boundary: string;
  readonly qualification: 'real_boundary' | 'partial_or_structural';
  readonly producingRevision: string;
  readonly definitionDigest: string;
  readonly invocationDigest: string;
  readonly outcome: 'passed';
  readonly stdout?: DeliveryProofStream;
  readonly stderr?: DeliveryProofStream;
  readonly sourceReviewId?: string;
}

export interface DeliveryProofEvent extends DeliveryProofIdentity, PositionedLedgerEvent {
  readonly id: string;
  readonly idempotencyKey: string;
  readonly kind: 'delivery-proof:v1';
  readonly timestamp: string;
}

export interface DeliveryCompatibilityIdentity {
  readonly ticket: string;
  readonly itemId: string;
  readonly proofId: string;
  readonly definitionDigest: string;
  readonly deliveryReceiptId: string;
  readonly reasonDigest: string;
  readonly producingRevision: string;
  readonly reviewedRevision: string;
  readonly requestDigest: string;
  readonly sourceReviewId: string;
}

export type DeliveryCompatibilityEvent = DeliveryCompatibilityIdentity &
  PositionedLedgerEvent & {
    readonly idempotencyKey: string;
    readonly kind: 'delivery-compatibility:v1';
    readonly timestamp: string;
  };

interface LockOwner {
  readonly generation?: number;
  readonly leaseExpiresAt: number;
  readonly pid: number;
  readonly token: string;
}

type AppendStatus = 'existing' | 'pending' | 'written';

export type AppendDecisionResult = { readonly status: AppendStatus };

export interface AppendDeliveryProofResult {
  readonly status: 'existing' | 'pending' | 'written';
  readonly receiptId?: string;
}

export type AppendDeliveryCompatibilityResult = { readonly status: AppendStatus };

const LOCK_RETRY_MS = 10;
const LOCK_TIMEOUT_MS = 2000;
const LOCK_LEASE_MS = 10_000;
const waiter = new Int32Array(new SharedArrayBuffer(4));

function lockTimeoutMs(): number {
  const configured = Number(process.env.SAFEWORD_APPROVAL_LOCK_TIMEOUT_MS);
  return Number.isFinite(configured) && configured >= 1 && configured <= 30_000
    ? configured
    : LOCK_TIMEOUT_MS;
}

const decisionLinePattern =
  /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z) cli (design-decision(?::v2)?):(\{.*\})$/u;
const deliveryProofLinePattern =
  /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z) cli delivery-proof:v1:(\{.*\})$/u;
const deliveryCompatibilityLinePattern =
  /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z) cli delivery-compatibility:v1:(\{.*\})$/u;

function isSha256(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f\d]{64}$/u.test(value);
}

function isNonblankString(value: unknown): value is string {
  return typeof value === 'string' && value !== '';
}

function isPositiveInteger(value: unknown): value is number {
  return Number.isSafeInteger(value) && Number(value) > 0;
}

function validDecisionBasis(event: DecisionEvent): boolean {
  if (event.kind === 'design-decision') return event.basis === undefined;
  return (
    event.kind === 'design-decision:v2' &&
    event.basis?.contextVersion === 1 &&
    isSha256(event.basis.contractDigest) &&
    isSha256(event.basis.contextDigest) &&
    isSha256(event.planDigest)
  );
}

function isDecisionEvent(event: DecisionEvent): boolean {
  const decisionIsKnown = event.decision === 'approved' || event.decision === 'declined';
  const identityIsComplete =
    typeof event.ticket === 'string' &&
    typeof event.planDigest === 'string' &&
    typeof event.authorityRef === 'string' &&
    typeof event.idempotencyKey === 'string';
  return (
    validDecisionBasis(event) &&
    event.phase === 'plan-implementation' &&
    decisionIsKnown &&
    identityIsComplete &&
    isPositiveInteger(event.appendPosition) &&
    isPositiveInteger(event.fencingGeneration)
  );
}

function parseDecisionEvent(line: string): DecisionEvent | undefined {
  const match = decisionLinePattern.exec(line);
  if (match === null) return undefined;
  try {
    const event = JSON.parse(match[3] ?? '') as DecisionEvent;
    return isDecisionEvent(event) && event.kind === match[2] && event.timestamp === match[1]
      ? event
      : undefined;
  } catch {
    return undefined;
  }
}

function decisionEvents(ledger: string): DecisionEvent[] {
  return ledger
    .split('\n')
    .map(line => parseDecisionEvent(line))
    .filter((event): event is DecisionEvent => event !== undefined);
}

function validProofStream(value: DeliveryProofStream | undefined): boolean {
  return (
    value !== undefined &&
    Number.isSafeInteger(value.bytes) &&
    value.bytes >= 0 &&
    isSha256(value.sha256)
  );
}

function isDeliveryIdentityComplete(event: DeliveryProofEvent): boolean {
  return (
    [
      event.id,
      event.ticket,
      event.itemId,
      event.proofId,
      event.boundary,
      event.producingRevision,
    ].every(isNonblankString) &&
    isSha256(event.definitionDigest) &&
    isSha256(event.invocationDigest) &&
    isSha256(event.idempotencyKey)
  );
}

function isDeliveryEvidenceValid(event: DeliveryProofEvent): boolean {
  if (event.method === 'command') {
    return (
      validProofStream(event.stdout) &&
      validProofStream(event.stderr) &&
      event.sourceReviewId === undefined
    );
  }
  return (
    event.method === 'review_receipt' &&
    isNonblankString(event.sourceReviewId) &&
    event.stdout === undefined &&
    event.stderr === undefined
  );
}

function isDeliveryProofEvent(event: DeliveryProofEvent): boolean {
  return (
    event.kind === 'delivery-proof:v1' &&
    event.outcome === 'passed' &&
    ['unit', 'integration', 'E2E', 'eval'].includes(event.scope) &&
    ['real_boundary', 'partial_or_structural'].includes(event.qualification) &&
    isDeliveryIdentityComplete(event) &&
    isDeliveryEvidenceValid(event) &&
    isPositiveInteger(event.appendPosition) &&
    isPositiveInteger(event.fencingGeneration)
  );
}

function parseDeliveryProofEvent(line: string): DeliveryProofEvent | undefined {
  const match = deliveryProofLinePattern.exec(line);
  if (match === null) return undefined;
  try {
    const event = JSON.parse(match[2] ?? '') as DeliveryProofEvent;
    return isDeliveryProofEvent(event) && event.timestamp === match[1] ? event : undefined;
  } catch {
    return undefined;
  }
}

function deliveryProofEvents(ledger: string): DeliveryProofEvent[] {
  return ledger
    .split('\n')
    .map(line => parseDeliveryProofEvent(line))
    .filter((event): event is DeliveryProofEvent => event !== undefined);
}

function isDeliveryCompatibilityEvent(event: DeliveryCompatibilityEvent): boolean {
  return (
    event.kind === 'delivery-compatibility:v1' &&
    [
      event.ticket,
      event.itemId,
      event.proofId,
      event.deliveryReceiptId,
      event.producingRevision,
      event.reviewedRevision,
      event.sourceReviewId,
    ].every(isNonblankString) &&
    [event.definitionDigest, event.reasonDigest, event.requestDigest, event.idempotencyKey].every(
      isSha256,
    ) &&
    isPositiveInteger(event.appendPosition) &&
    isPositiveInteger(event.fencingGeneration)
  );
}

function parseDeliveryCompatibilityEvent(line: string): DeliveryCompatibilityEvent | undefined {
  const match = deliveryCompatibilityLinePattern.exec(line);
  if (match === null) return undefined;
  try {
    const event = JSON.parse(match[2] ?? '') as DeliveryCompatibilityEvent;
    return isDeliveryCompatibilityEvent(event) && event.timestamp === match[1] ? event : undefined;
  } catch {
    return undefined;
  }
}

function deliveryCompatibilityEvents(ledger: string): DeliveryCompatibilityEvent[] {
  return ledger
    .split('\n')
    .map(line => parseDeliveryCompatibilityEvent(line))
    .filter((event): event is DeliveryCompatibilityEvent => event !== undefined);
}

function positionedEvents(ledger: string): PositionedLedgerEvent[] {
  return [
    ...decisionEvents(ledger),
    ...deliveryProofEvents(ledger),
    ...deliveryCompatibilityEvents(ledger),
    ...compatibilityHistory(ledger),
  ];
}

function decisionIdempotencyKey(identity: DecisionIdentity, supersedesPosition: number): string {
  return createHash('sha256')
    .update(
      JSON.stringify([
        identity.ticket,
        identity.planDigest,
        identity.decision,
        identity.authorityRef,
        supersedesPosition,
        ...(identity.basis === undefined ? [] : ['plan-implementation', basisKey(identity.basis)]),
      ]),
    )
    .digest('hex');
}

function deliveryIdempotencyKey(identity: DeliveryProofIdentity): string {
  return createHash('sha256')
    .update(
      JSON.stringify([
        identity.ticket,
        identity.itemId,
        identity.proofId,
        identity.producingRevision,
        identity.definitionDigest,
      ]),
    )
    .digest('hex');
}

function deliveryCompatibilityIdempotencyKey(identity: DeliveryCompatibilityIdentity): string {
  return createHash('sha256')
    .update(
      JSON.stringify([
        identity.ticket,
        identity.itemId,
        identity.proofId,
        identity.definitionDigest,
        identity.deliveryReceiptId,
        identity.reasonDigest,
        identity.producingRevision,
        identity.reviewedRevision,
        identity.requestDigest,
        identity.sourceReviewId,
      ]),
    )
    .digest('hex');
}

function matchingDecisionState(
  events: readonly DecisionEvent[],
  ticket: string,
  planDigest: string,
  basis?: DesignApprovalBasis,
): { readonly current?: DecisionEvent; readonly highestPosition: number } {
  const matching = events.filter(
    event =>
      event.ticket === ticket &&
      event.planDigest === planDigest &&
      basisKey(event.basis) === basisKey(basis),
  );
  const highestPosition = Math.max(0, ...matching.map(event => event.appendPosition));
  const current = matching.filter(event => event.appendPosition === highestPosition);
  return { current: current.length === 1 ? current[0] : undefined, highestPosition };
}

function matchesCurrentIdentity(
  current: DecisionEvent | undefined,
  identity: DecisionIdentity,
): boolean {
  return current?.decision === identity.decision && current.authorityRef === identity.authorityRef;
}

function processIsAlive(pid: number): boolean | undefined {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    if (!(error instanceof Error) || !('code' in error)) return undefined;
    if (error.code === 'ESRCH') return false;
    return undefined;
  }
}

function readOwner(path: string): LockOwner | undefined {
  try {
    const owner = JSON.parse(readFileSync(path, 'utf8')) as LockOwner;
    return typeof owner.token === 'string' &&
      Number.isSafeInteger(owner.pid) &&
      Number.isFinite(owner.leaseExpiresAt)
      ? owner
      : undefined;
  } catch {
    return undefined;
  }
}

function publishNewFile(path: string, content: string): void {
  const descriptor = openSync(
    path,
    constants.O_CREAT | constants.O_EXCL | constants.O_WRONLY,
    0o600,
  );
  try {
    writeSync(descriptor, content);
    fsyncSync(descriptor);
  } finally {
    closeSync(descriptor);
  }
}

function atomicReplace(path: string, content: string, token: string): void {
  const temporary = `${path}.${token}.tmp`;
  try {
    publishNewFile(temporary, content);
    renameSync(temporary, path);
  } catch (error) {
    try {
      unlinkSync(temporary);
    } catch {
      // The temporary file may not have been created.
    }
    throw error;
  }
}

function tryReclaim(lockPath: string, owner: LockOwner | undefined): void {
  if (owner === undefined || owner.leaseExpiresAt >= Date.now()) return;
  if (processIsAlive(owner.pid) !== false) return;
  const abandoned = `${lockPath}.abandoned.${randomUUID()}`;
  try {
    renameSync(lockPath, abandoned);
    unlinkSync(abandoned);
  } catch {
    // Another contender won reclamation or the lock is not safely reclaimable.
  }
}

function acquireLock(lockPath: string): LockOwner | undefined {
  const deadline = Date.now() + lockTimeoutMs();
  while (Date.now() <= deadline) {
    const owner: LockOwner = {
      leaseExpiresAt: Date.now() + LOCK_LEASE_MS,
      pid: process.pid,
      token: randomUUID(),
    };
    try {
      publishNewFile(lockPath, `${JSON.stringify(owner)}\n`);
      return owner;
    } catch (error) {
      if (!(error instanceof Error) || !('code' in error) || error.code !== 'EEXIST') {
        return undefined;
      }
      tryReclaim(lockPath, readOwner(lockPath));
      Atomics.wait(waiter, 0, 0, LOCK_RETRY_MS);
    }
  }
  return undefined;
}

function releaseLock(lockPath: string, owner: LockOwner): void {
  if (readOwner(lockPath)?.token !== owner.token) return;
  try {
    unlinkSync(lockPath);
  } catch {
    // A failed release leaves a lease that a later writer can safely inspect.
  }
}

function readGeneration(
  fencePath: string,
  events: readonly PositionedLedgerEvent[],
): number | undefined {
  const highestEventGeneration = Math.max(0, ...events.map(event => event.fencingGeneration));
  if (!existsSync(fencePath)) return highestEventGeneration === 0 ? 0 : undefined;
  try {
    const generation = Number(readFileSync(fencePath, 'utf8').trim());
    return Number.isSafeInteger(generation) &&
      generation >= highestEventGeneration &&
      generation > 0
      ? generation
      : undefined;
  } catch {
    return undefined;
  }
}

function publishGeneration(fencePath: string, generation: number, token: string): void {
  const content = `${generation}\n`;
  if (generation === 1 && !existsSync(fencePath)) publishNewFile(fencePath, content);
  else atomicReplace(fencePath, content, token);
}

function lockStillOwned(lockPath: string, fencePath: string, owner: LockOwner): boolean {
  const current = readOwner(lockPath);
  if (current?.token !== owner.token || current.generation !== owner.generation) return false;
  try {
    return Number(readFileSync(fencePath, 'utf8').trim()) === owner.generation;
  } catch {
    return false;
  }
}

function staleFenceForTest(fencePath: string, generation: number): void {
  if (process.env.NODE_ENV === 'test' && process.env.SAFEWORD_APPROVAL_TEST_STALE_FENCE === '1') {
    writeFileSync(fencePath, `${generation + 1}\n`, { mode: 0o600 });
  }
}

function decisionRecord(ledger: string, event: DecisionEvent): string {
  const { timestamp, ticket, decision, planDigest } = event;
  const receipt = `${timestamp} cli human-approval:${decision} ${JSON.stringify({
    ticket,
    phase: event.phase,
    planDigest,
  })}`;
  const separator = ledger === '' || ledger.endsWith('\n') ? '' : '\n';
  return `${ledger}${separator}${timestamp} cli ${event.kind}:${JSON.stringify(event)}\n${receipt}\n`;
}

export function appendDesignDecision(
  ledgerPath: string,
  identity: DecisionIdentity,
  validateBasis: () => boolean = () => true,
): AppendDecisionResult {
  mkdirSync(nodePath.dirname(ledgerPath), { recursive: true });
  const lockPath = `${ledgerPath}.approval-lock`;
  const fencePath = `${ledgerPath}.approval-fence`;
  const owner = acquireLock(lockPath);
  if (owner === undefined) return { status: 'pending' };
  try {
    if (!validateBasis()) return { status: 'pending' };
    const ledger = existsSync(ledgerPath) ? readFileSync(ledgerPath, 'utf8') : '';
    const events = decisionEvents(ledger);
    const positioned = positionedEvents(ledger);
    const matching = matchingDecisionState(
      events,
      identity.ticket,
      identity.planDigest,
      identity.basis,
    );
    if (matchesCurrentIdentity(matching.current, identity)) return { status: 'existing' };
    const key = decisionIdempotencyKey(identity, matching.highestPosition);
    const currentGeneration = readGeneration(fencePath, positioned);
    if (currentGeneration === undefined) return { status: 'pending' };
    const generation = currentGeneration + 1;
    publishGeneration(fencePath, generation, owner.token);
    const owned: LockOwner = { ...owner, generation };
    writeFileSync(lockPath, `${JSON.stringify(owned)}\n`, { mode: 0o600 });
    staleFenceForTest(fencePath, generation);
    if (!lockStillOwned(lockPath, fencePath, owned)) return { status: 'pending' };
    const appendPosition = Math.max(0, ...positioned.map(event => event.appendPosition)) + 1;
    const timestamp = new Date().toISOString();
    const event: DecisionEvent = {
      ...identity,
      appendPosition,
      fencingGeneration: generation,
      idempotencyKey: key,
      kind: identity.basis === undefined ? 'design-decision' : 'design-decision:v2',
      phase: 'plan-implementation',
      timestamp,
    };
    atomicReplace(ledgerPath, decisionRecord(ledger, event), owner.token);
    return { status: 'written' };
  } catch {
    return { status: 'pending' };
  } finally {
    releaseLock(lockPath, owner);
  }
}

export function appendDeliveryProof(
  ledgerPath: string,
  identity: DeliveryProofIdentity,
): AppendDeliveryProofResult {
  mkdirSync(nodePath.dirname(ledgerPath), { recursive: true });
  const lockPath = `${ledgerPath}.approval-lock`;
  const fencePath = `${ledgerPath}.approval-fence`;
  const owner = acquireLock(lockPath);
  if (owner === undefined) return { status: 'pending' };
  try {
    const ledger = existsSync(ledgerPath) ? readFileSync(ledgerPath, 'utf8') : '';
    const proofs = deliveryProofEvents(ledger);
    const key = deliveryIdempotencyKey(identity);
    const existing = proofs.find(event => event.idempotencyKey === key);
    if (existing !== undefined) return { status: 'existing', receiptId: existing.id };
    const positioned = positionedEvents(ledger);
    const currentGeneration = readGeneration(fencePath, positioned);
    if (currentGeneration === undefined) return { status: 'pending' };
    const generation = currentGeneration + 1;
    publishGeneration(fencePath, generation, owner.token);
    const owned: LockOwner = { ...owner, generation };
    writeFileSync(lockPath, `${JSON.stringify(owned)}\n`, { mode: 0o600 });
    staleFenceForTest(fencePath, generation);
    if (!lockStillOwned(lockPath, fencePath, owned)) return { status: 'pending' };
    const timestamp = new Date().toISOString();
    const event: DeliveryProofEvent = {
      ...identity,
      id: randomUUID(),
      appendPosition: Math.max(0, ...positioned.map(item => item.appendPosition)) + 1,
      fencingGeneration: generation,
      idempotencyKey: key,
      kind: 'delivery-proof:v1',
      timestamp,
    };
    const separator = ledger === '' || ledger.endsWith('\n') ? '' : '\n';
    atomicReplace(
      ledgerPath,
      `${ledger}${separator}${timestamp} cli delivery-proof:v1:${JSON.stringify(event)}\n`,
      owner.token,
    );
    return { status: 'written', receiptId: event.id };
  } catch {
    return { status: 'pending' };
  } finally {
    releaseLock(lockPath, owner);
  }
}

export function readDeliveryProof(
  ledgerPath: string,
  receiptId: string,
): DeliveryProofEvent | undefined {
  if (!existsSync(ledgerPath) || receiptId === '') return undefined;
  try {
    const matches = deliveryProofEvents(readFileSync(ledgerPath, 'utf8')).filter(
      event => event.id === receiptId,
    );
    return matches.length === 1 ? matches[0] : undefined;
  } catch {
    return undefined;
  }
}

export function appendDeliveryCompatibility(
  ledgerPath: string,
  identity: DeliveryCompatibilityIdentity,
): AppendDeliveryCompatibilityResult {
  mkdirSync(nodePath.dirname(ledgerPath), { recursive: true });
  const lockPath = `${ledgerPath}.approval-lock`;
  const fencePath = `${ledgerPath}.approval-fence`;
  const owner = acquireLock(lockPath);
  if (owner === undefined) return { status: 'pending' };
  try {
    const ledger = existsSync(ledgerPath) ? readFileSync(ledgerPath, 'utf8') : '';
    const events = deliveryCompatibilityEvents(ledger);
    const key = deliveryCompatibilityIdempotencyKey(identity);
    if (events.some(event => event.idempotencyKey === key)) return { status: 'existing' };
    const positioned = positionedEvents(ledger);
    const currentGeneration = readGeneration(fencePath, positioned);
    if (currentGeneration === undefined) return { status: 'pending' };
    const generation = currentGeneration + 1;
    publishGeneration(fencePath, generation, owner.token);
    const owned: LockOwner = { ...owner, generation };
    writeFileSync(lockPath, `${JSON.stringify(owned)}\n`, { mode: 0o600 });
    staleFenceForTest(fencePath, generation);
    if (!lockStillOwned(lockPath, fencePath, owned)) return { status: 'pending' };
    const timestamp = new Date().toISOString();
    const event: DeliveryCompatibilityEvent = {
      ...identity,
      appendPosition: Math.max(0, ...positioned.map(item => item.appendPosition)) + 1,
      fencingGeneration: generation,
      idempotencyKey: key,
      kind: 'delivery-compatibility:v1',
      timestamp,
    };
    const separator = ledger === '' || ledger.endsWith('\n') ? '' : '\n';
    atomicReplace(
      ledgerPath,
      `${ledger}${separator}${timestamp} cli delivery-compatibility:v1:${JSON.stringify(event)}\n`,
      owner.token,
    );
    return { status: 'written' };
  } catch {
    return { status: 'pending' };
  } finally {
    releaseLock(lockPath, owner);
  }
}

export function readDeliveryCompatibility(
  ledgerPath: string,
  identity: DeliveryCompatibilityIdentity,
): DeliveryCompatibilityEvent | undefined {
  if (!existsSync(ledgerPath)) return undefined;
  try {
    const key = deliveryCompatibilityIdempotencyKey(identity);
    const matches = deliveryCompatibilityEvents(readFileSync(ledgerPath, 'utf8')).filter(
      event => event.idempotencyKey === key,
    );
    return matches.length === 1 ? matches[0] : undefined;
  } catch {
    return undefined;
  }
}

/** Read accepted compatibility events bound to one retained proof and contributor reason. */
export function readDeliveryCompatibilities(
  ledgerPath: string,
  identity: Omit<
    DeliveryCompatibilityIdentity,
    'requestDigest' | 'reviewedRevision' | 'sourceReviewId'
  >,
): readonly DeliveryCompatibilityEvent[] {
  if (!existsSync(ledgerPath)) return [];
  try {
    return deliveryCompatibilityEvents(readFileSync(ledgerPath, 'utf8')).filter(
      event =>
        event.ticket === identity.ticket &&
        event.itemId === identity.itemId &&
        event.proofId === identity.proofId &&
        event.definitionDigest === identity.definitionDigest &&
        event.deliveryReceiptId === identity.deliveryReceiptId &&
        event.reasonDigest === identity.reasonDigest &&
        event.producingRevision === identity.producingRevision,
    );
  } catch {
    return [];
  }
}

export function currentDesignDecision(
  ledgerPath: string,
  ticket: string,
  planDigest: string,
  basis?: DesignApprovalBasis,
): DesignDecision | undefined {
  if (!existsSync(ledgerPath)) return undefined;
  let events: DecisionEvent[];
  try {
    events = decisionEvents(readFileSync(ledgerPath, 'utf8'));
  } catch {
    return undefined;
  }
  return matchingDecisionState(events, ticket, planDigest, basis).current?.decision;
}

/** Identify a historical decision for inventory capture. This is not current design authority. */
export function legacyApprovalEvent(
  ledger: string,
  ticket: string,
  planDigest: string,
): { id: string; timestamp: string } | undefined {
  const decisions = decisionEvents(ledger).filter(event => event.ticket === ticket);
  const position = Math.max(0, ...decisions.map(event => event.appendPosition));
  const latest = decisions.filter(event => event.appendPosition === position);
  const [event] = latest;
  if (latest.length !== 1 || event?.kind !== 'design-decision') return undefined;
  return event.decision === 'approved' && event.planDigest === planDigest
    ? { id: event.idempotencyKey, timestamp: event.timestamp }
    : undefined;
}

/** Serialize ticket writes that must not race approval capture or retirement. */
export function withTicketWriteLock<T>(ledgerPath: string, write: () => T): T {
  return withLedgerOwner(ledgerPath, () => write());
}

function withLedgerOwner<T>(ledgerPath: string, operation: (owner: LockOwner) => T): T {
  const lockPath = `${ledgerPath}.approval-lock`;
  mkdirSync(nodePath.dirname(ledgerPath), { recursive: true });
  const owner = acquireLock(lockPath);
  if (!owner) throw new Error('Another approval writer is active. Retry this action.');
  try {
    return operation(owner);
  } finally {
    releaseLock(lockPath, owner);
  }
}

/** Keep inventory publication, retirement and the associated ticket write under the existing fence. */
export function withApprovalTransition<T>(
  ledgerPath: string,
  operation: (
    ledger: string,
    append: (change: CompatibilityChange) => void,
    assertOwned: () => void,
  ) => T,
): T {
  const lockPath = `${ledgerPath}.approval-lock`;
  const fencePath = `${ledgerPath}.approval-fence`;
  return withLedgerOwner(ledgerPath, owner => {
    const ledger =
      existsSync(ledgerPath) || existsSync(fencePath) ? readFileSync(ledgerPath, 'utf8') : '';
    const positioned = positionedEvents(ledger);
    const prior = readGeneration(fencePath, positioned);
    if (prior === undefined) throw new Error('The approval ledger fence is unavailable.');
    const generation = prior + 1;
    publishGeneration(fencePath, generation, owner.token);
    const owned = { ...owner, generation };
    writeFileSync(lockPath, `${JSON.stringify(owned)}\n`, { mode: 0o600 });
    const assertOwned = () => {
      if (!lockStillOwned(lockPath, fencePath, owned))
        throw new Error('Approval ownership changed. Retry this action.');
    };
    const append = (change: CompatibilityChange) => {
      assertOwned();
      const latest = existsSync(ledgerPath) ? readFileSync(ledgerPath, 'utf8') : '';
      if (latest !== ledger) throw new Error('The approval ledger changed. Retry this action.');
      const timestamp = new Date().toISOString();
      const appendPosition = Math.max(0, ...positioned.map(record => record.appendPosition)) + 1;
      const record = { ...change, appendPosition, fencingGeneration: generation, timestamp };
      const separator = ledger === '' || ledger.endsWith('\n') ? '' : '\n';
      // Ordinary review stamps also append here without taking the approval lock.
      appendFileSync(
        ledgerPath,
        `${separator}${timestamp} cli ${change.kind}:${JSON.stringify(record)}\n`,
        { mode: 0o600, flush: true },
      );
    };
    assertOwned();
    return operation(ledger, append, assertOwned);
  });
}
