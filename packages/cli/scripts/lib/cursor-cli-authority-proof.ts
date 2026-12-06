import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import path from 'node:path';

import { exerciseCursorCliAuthority } from '../../tests/helpers/cursor-cli-authority.js';

const required = [
  'cursor-cli-enrolled-authority',
  'cursor-cli-unenrolled-sibling',
  'cursor-cli-stale-epoch',
  'cursor-cli-retained-project-owner',
] as const;

export function assertCursorCliAuthorityInventory(ids: readonly string[]): void {
  assert.deepEqual(
    ids.toSorted((a, b) => a.localeCompare(b)),
    required.toSorted((a, b) => a.localeCompare(b)),
    'Incomplete Cursor CLI authority cases',
  );
}

export function collectCursorCliAuthority(directory: string) {
  const rows = exerciseCursorCliAuthority();
  const ids = rows.map(row => row.id);
  assertCursorCliAuthorityInventory(ids);
  const file = 'cursor-cli-authority.json';
  const bytes = JSON.stringify(
    { purpose: 'engineering-controls', admission_eligible: false, rows },
    undefined,
    2,
  );
  writeFileSync(path.join(directory, file), bytes, { flag: 'wx' });
  return { ids, file, digest: createHash('sha256').update(bytes).digest('hex') };
}
