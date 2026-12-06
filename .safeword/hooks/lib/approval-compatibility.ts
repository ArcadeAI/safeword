import { readFileSync } from 'node:fs';
import path from 'node:path';
import { resolveNamespaceRoot } from './namespace-root.ts';

export const approvalMarker = '.safeword/state/approval-compatibility.json';
export const approvalRollout = 'reviewed-context-approval-v1';
export interface LegacyApprovalCandidate {
  readonly ticket: string;
  readonly planDigest: string;
  readonly contractDigest: string;
  readonly reviewId: string;
  readonly approvalId: string;
}

export type CompatibilityChange =
  | {
      readonly kind: 'approval-inventory:v1';
      readonly rollout: string;
      readonly entries: readonly LegacyApprovalCandidate[];
    }
  | {
      readonly kind: 'approval-retirement:v1';
      readonly ticket: string;
      readonly approvalId: string;
      readonly rollout: string;
      readonly destination: string;
    };

interface Position {
  readonly appendPosition: number;
  readonly fencingGeneration: number;
}

function digest(value: unknown): boolean {
  return typeof value === 'string' && /^[a-f0-9]{64}$/u.test(value);
}

function inventoryEntry(entry: LegacyApprovalCandidate): boolean {
  return (
    typeof entry.ticket === 'string' &&
    typeof entry.reviewId === 'string' &&
    [entry.planDigest, entry.contractDigest, entry.approvalId].every(value => digest(value))
  );
}

function validChange(record: CompatibilityChange): boolean {
  if (record.kind === 'approval-inventory:v1')
    return Array.isArray(record.entries) && record.entries.every(entry => inventoryEntry(entry));
  return (
    !!record.ticket &&
    digest(record.approvalId) &&
    ['plan-implementation', 'scenario-gate'].includes(record.destination)
  );
}

/** A damaged compatibility record makes the complete history unavailable. */
export function compatibilityHistory(ledger: string): (CompatibilityChange & Position)[] {
  const history: (CompatibilityChange & Position)[] = [];
  for (const line of ledger.split('\n')) {
    const match = /^\S+ cli (approval-inventory:v1|approval-retirement:v1):(.*)$/u.exec(line);
    if (!match) continue;
    const record = JSON.parse(match[2] ?? '') as CompatibilityChange & Position;
    if (
      record.kind !== match[1] ||
      !record.rollout ||
      !Number.isSafeInteger(record.appendPosition) ||
      !Number.isSafeInteger(record.fencingGeneration)
    )
      throw new Error('Invalid compatibility history');
    if (!validChange(record)) throw new Error('Invalid approval compatibility change');
    history.push(record);
  }
  return history;
}

type WriteBoundary = 'unrestricted' | 'protected' | 'unknown';

function optionalFile(file: string): string | undefined {
  try {
    return readFileSync(file, 'utf8');
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return undefined;
    throw error;
  }
}

/** Unknown eligibility protects potentially phase-changing writes but permits a proven same-phase edit. */
export function approvalWriteBoundary(root: string, ticket: string): WriteBoundary {
  try {
    const marker = optionalFile(path.join(root, approvalMarker));
    const ledger = optionalFile(path.join(resolveNamespaceRoot(root), 'skill-invocations.log'));
    const history = compatibilityHistory(ledger ?? '');
    const inventory = history.findLast(event => event.kind === 'approval-inventory:v1');
    if (marker === undefined) return history.length === 0 ? 'unrestricted' : 'unknown';
    const metadata = JSON.parse(marker);
    if (
      metadata?.schema_version !== 1 ||
      metadata.rollout !== approvalRollout ||
      inventory?.kind !== 'approval-inventory:v1' ||
      inventory.rollout !== metadata.rollout
    )
      return 'unknown';
    const entry = inventory.entries.find(row => row.ticket === ticket);
    if (!entry) return 'unrestricted';
    const retired = history.some(
      event =>
        event.kind === 'approval-retirement:v1' &&
        event.ticket === ticket &&
        event.approvalId === entry.approvalId,
    );
    return retired ? 'unrestricted' : 'protected';
  } catch {
    return 'unknown';
  }
}
