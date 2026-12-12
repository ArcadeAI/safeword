import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

import { Then, When } from '@cucumber/cucumber';

interface Trial {
  result?: { host: string; kind: string; saved: number; phase: string };
}

When(
  /^the builder answers yes to the (direct|report) question in the reviewed (codex|claude) conversation$/u,
  { timeout: 950_000 },
  async function (this: Trial, kind: string, host: string) {
    const { stdout } = await promisify(execFile)('scripts/dev', [
      'bun',
      'scripts/qualify-scenario-signoff.ts',
      '--case',
      host,
      kind,
    ]);
    const line = stdout.trim().split('\n').at(-1);
    assert.ok(line);
    this.result = JSON.parse(line);
    assert.equal(this.result?.host, host);
    assert.equal(this.result.kind, kind);
  },
);

Then(
  /^the ticket has (\d+) scenario approvals and its planning edit is (allowed|refused)$/u,
  function (this: Trial, count: string, outcome: string) {
    assert.ok(this.result);
    assert.equal(this.result.saved, Number(count));
    assert.equal(
      this.result.phase,
      outcome === 'allowed' ? 'plan-implementation' : 'scenario-gate',
    );
  },
);
