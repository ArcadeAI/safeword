import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { CoverageCheckout } from './implementation-coverage.js';

export function proveVersionCompatibility() {
  const repo = path.resolve(import.meta.dirname, '../../../..');
  const release = mkdtempSync(path.join(tmpdir(), 'coverage-release-'));
  const checkout = new CoverageCheckout(1);
  const oldRoot = path.join(release, 'packages/cli');
  const oldCli = path.join(oldRoot, 'codex-plugin/runtime/cli.js');
  const newRoot = path.join(repo, 'packages/cli');
  const newCli = path.join(newRoot, 'codex-plugin/runtime/cli.js');
  const ledger = path.join(checkout.root, '.project/skill-invocations.log');
  const verify = (root: string, cli: string) =>
    checkout.verifyRecordedStamps(
      path.join(root, 'templates/hooks/lib/review-ledger.ts'),
      path.join(root, 'templates/hooks/lib/verify-stamp-claims.ts'),
      cli,
    );
  try {
    const archive = execFileSync(
      'git',
      ['archive', 'v2.0.1', 'packages/cli/codex-plugin', 'packages/cli/templates/hooks'],
      { cwd: repo, maxBuffer: 64 * 1024 * 1024 },
    );
    execFileSync('tar', ['-xf', '-', '-C', release], { input: archive });
    const legacy = checkout.versioned(
      ['review', 'run', 'quality-review', '--json', '--', 'source-01.txt'],
      oldCli,
    );
    const receipt = JSON.parse(legacy.stdout).data;
    assert.equal(receipt.status, 'approved');
    const writeArguments = [
      'project',
      'runtime',
      'write-review-stamp',
      '--',
      '--ticket',
      'ABC123-coverage',
      '--phase',
      'implement',
      '--author-agent',
      'codex',
      '--reviewer-agent',
      'claude',
      '--independence',
      'cross-agent',
    ];
    const legacyStamp = checkout.versioned(
      [...writeArguments, '--review-id', receipt.review_id],
      oldCli,
    );
    assert.equal(legacyStamp.status, 0, legacyStamp.stderr + legacyStamp.stdout);
    assert.equal(verify(oldRoot, oldCli), true);
    assert.equal(verify(newRoot, newCli), true);
    // New work has no legacy approval. The old reader must refuse the new aggregate stamp.
    writeFileSync(path.join(checkout.root, 'source-02.txt'), 'second change');
    const coverage = (action: string, ...args: string[]) => {
      const run = checkout.versioned(
        ['review', 'coverage', action, '--ticket', 'ABC123', '--json', ...args],
        newCli,
      );
      assert.equal(run.status, 0, run.stderr + run.stdout);
      return JSON.parse(run.stdout).data;
    };
    const plan = coverage('preview');
    assert.equal(
      coverage('run', '--preview', plan.identity, '--portion', plan.portions[0].selector).status,
      'approved',
    );
    const aggregate = checkout.versioned([...writeArguments, '--coverage'], newCli);
    assert.equal(aggregate.status, 0, aggregate.stderr + aggregate.stdout);
    assert.equal(verify(newRoot, newCli), true);
    assert.equal(verify(oldRoot, oldCli), false);
    const recorded = readFileSync(ledger, 'utf8');
    assert.match(recorded, /coverage-id:[a-f0-9]{64}/u);
    writeFileSync(
      ledger,
      recorded.replace(/coverage-id:[a-f0-9]{64}/u, () => `coverage-id:${'0'.repeat(64)}`),
    );
    assert.equal(verify(newRoot, newCli), false);
    writeFileSync(ledger, recorded);
    writeFileSync(path.join(checkout.root, 'source-02.txt'), 'revised second change');
    assert.equal(verify(newRoot, newCli), false);
    return receipt.review_id;
  } finally {
    checkout.close();
    rmSync(release, { recursive: true, force: true });
  }
}
if (import.meta.main) proveVersionCompatibility();
