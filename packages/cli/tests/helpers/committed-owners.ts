import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { lstatSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import nodePath from 'node:path';

import sources from '../fixtures/host-contract/intended-sources.json' with { type: 'json' };
import { intendedFacetOwner } from './intended-contract-graph.js';

export const expectedTranslations = [
  ...[...sources.paths, ...sources.additions].filter(path => intendedFacetOwner(path) !== path),
  'packages/cli/templates/hooks/codex/pre-tool-quality.ts',
];

export const adapter = 'packages/cli/src/commands/codex-hook.ts';
export const cursor = 'packages/cli/src/cursor-wrappers.ts';
export const catalogue = 'packages/cli/src/opencode/catalogue.ts';
export const expectedRetirements = [
  'codex.intake.required-fields',
  'opencode.catalogue.codex-renderer-authority',
  'opencode.catalogue.cursor-command-authority',
  'cursor.rule.bdd.purpose',
  'cursor.rule.bdd.DISCOVERY.purpose',
  'cursor.rule.bdd.DONE.purpose',
  'cursor.rule.bdd.PLAN_EXECUTION.purpose',
  'cursor.rule.bdd.PLAN_IMPLEMENTATION.purpose',
  'cursor.rule.bdd.SCENARIOS.purpose',
  'cursor.rule.bdd.SPLITTING.purpose',
  'cursor.rule.bdd.TDD.purpose',
  'cursor.rule.bdd.VERIFY.purpose',
  'cursor.rule.brainstorm.purpose',
  'cursor.rule.debug.purpose',
  'cursor.rule.demand-research.purpose',
  'cursor.rule.elicit.purpose',
  'cursor.rule.figure-it-out.purpose',
  'cursor.rule.finish-review.purpose',
  'cursor.rule.pr-readiness.purpose',
  'cursor.rule.quality-review.purpose',
  'cursor.rule.refactor.purpose',
  'cursor.rule.retro-filer.purpose',
  'cursor.rule.tdd-review.purpose',
  'cursor.rule.testing.purpose',
  'cursor.rule.ticket-system.purpose',
  'codex.prompt.timestamp',
];
export function ownerGit(directory: string, ...args: string[]): string {
  const result = spawnSync(
    'git',
    ['-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args],
    {
      cwd: directory,
      encoding: 'utf8',
      env: {
        ...process.env,
        GIT_AUTHOR_NAME: 'fixture',
        GIT_AUTHOR_EMAIL: 'fixture@invalid',
        GIT_COMMITTER_NAME: 'fixture',
        GIT_COMMITTER_EMAIL: 'fixture@invalid',
      },
    },
  );
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}
export function commitOwners(directory: string): string {
  ownerGit(directory, 'add', '-A', '--', '.', ':!node_modules', ':!packages/cli/node_modules');
  ownerGit(directory, 'commit', '--allow-empty', '-qm', 'owned source fixture');
  return ownerGit(directory, 'rev-parse', 'HEAD');
}
export function checkOwners(
  directory: string,
  before: string,
  after: string,
  extra: string[] = [],
) {
  const result = spawnSync(
    'bun',
    [
      nodePath.resolve(import.meta.dirname, '../../scripts/check-host-contract.ts'),
      '--owner-delta',
      '--baseline',
      before,
      '--candidate',
      after,
      '--json',
      ...extra,
    ],
    {
      cwd: directory,
      encoding: 'utf8',
      timeout: 60_000,
      maxBuffer: 8 * 1024 * 1024,
      env: { ...process.env, XDG_STATE_HOME: nodePath.join(directory, 'private-state') },
    },
  );
  assert.equal(result.error, undefined);
  assert.ok(result.stdout.trim(), `Checker setup unavailable: ${result.status} ${result.stderr}`);
  return { status: result.status, report: JSON.parse(result.stdout) };
}
export function seedOwnerHistory(directory: string) {
  // The shared fixture's history link is for reads only. All commits below
  // require an independent private index/refs; never initialize through it.
  const history = nodePath.join(directory, '.git');
  assert.ok(lstatSync(history).isSymbolicLink());
  rmSync(history);
  const privateClone = `${directory}-history`;
  const clone = spawnSync(
    'git',
    [
      'clone',
      '--shared',
      '--no-checkout',
      '-q',
      nodePath.resolve(import.meta.dirname, '../../../..'),
      privateClone,
    ],
    { encoding: 'utf8' },
  );
  assert.equal(clone.status, 0, clone.stderr);
  renameSync(nodePath.join(privateClone, '.git'), history);
  rmSync(privateClone, { recursive: true, force: true });
  ownerGit(directory, 'init', '-q');
  ownerGit(directory, 'read-tree', 'HEAD');
  const original = readFileSync(nodePath.join(directory, adapter), 'utf8');
  const originalCursor = readFileSync(nodePath.join(directory, cursor), 'utf8');
  const baselineCursor = readFileSync(
    nodePath.resolve(
      import.meta.dirname,
      '../fixtures/host-contract/owners/cursor-rule-purposes-baseline.txt',
    ),
  );
  const originalCatalogue = readFileSync(nodePath.join(directory, catalogue), 'utf8');
  const retired = readFileSync(
    nodePath.resolve(
      import.meta.dirname,
      '../fixtures/host-contract/owners/codex-intake-predicate.txt',
    ),
    'utf8',
  );
  const timestamp = readFileSync(
    nodePath.resolve(
      import.meta.dirname,
      '../fixtures/host-contract/owners/codex-timestamp-authority-baseline.txt',
    ),
    'utf8',
  );
  writeFileSync(nodePath.join(directory, adapter), `${original}\n${retired}\n${timestamp}`);
  writeFileSync(
    nodePath.join(directory, catalogue),
    `${
      originalCatalogue
    }\nimport { generateCodexPluginAssets } from "../codex-plugin/catalogue.js";\nimport { CURSOR_COMMAND_WRAPPERS } from "../cursor-wrappers.js";\n`,
  );
  writeFileSync(nodePath.join(directory, cursor), baselineCursor);
  const baseline = commitOwners(directory);
  writeFileSync(nodePath.join(directory, cursor), originalCursor);
  writeFileSync(nodePath.join(directory, adapter), original);
  writeFileSync(nodePath.join(directory, catalogue), originalCatalogue);
  const candidate = commitOwners(directory);
  return {
    baseline,
    candidate,
    original,
    originalCursor,
    originalCatalogue,
    baselineCursor,
    retired,
    timestamp,
  };
}
