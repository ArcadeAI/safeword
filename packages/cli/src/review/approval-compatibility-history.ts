import type { LegacyApprovalCandidate } from './legacy-approval-inventory.js';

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
