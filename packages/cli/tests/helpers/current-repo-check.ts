import { spawnSync } from 'node:child_process';
import path from 'node:path';

// Independent accepted runtime/delivery population, not selected by the caller
// or inferred from the implementation's coverage rows.
export const expectedDeliveryLanes = [
  'claude:2.1.319:CLI:native',
  'codex:0.167.0:CLI:native',
  'cursor:2026.11.05-86047df:CLI:native',
  'cursor:3.29.9:IDE:native',
  'cursor:3.29.9:IDE:project-hooks',
  'opencode:2.4.1:CLI:native',
  'opencode:2.4.1:TUI:native',
].toSorted((left, right) => left.localeCompare(right));

export function checkCurrentRepo() {
  return spawnSync('bun', ['packages/cli/scripts/check-host-contract.ts', '--json'], {
    cwd: path.resolve(import.meta.dirname, '../../../..'),
    encoding: 'utf8',
    timeout: 120_000,
    maxBuffer: 16 * 1024 * 1024,
  });
}
