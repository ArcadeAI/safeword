import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, expect, it } from 'vitest';

import {
  proveWiringFixture,
  seedWiringReview,
  wiringReviewBytes,
} from '../helpers/codex-review-wiring.js';

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});
const repo = path.resolve(import.meta.dirname, '../../../..');

it('covered seed rejects invalid handling of equal bounds and range endpoints', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'safeword-wiring-endpoint-'));
  roots.push(root);
  writeFileSync(path.join(root, 'package.json'), '{"type":"module"}');
  const before = seedWiringReview(root, 'covered');
  const source = before['clamp.js'];
  const tests = before['clamp.test.js'];
  if (!source || !tests) throw new Error('Covered seed source or tests missing');
  const run = (...args: string[]) =>
    spawnSync(path.join(repo, 'scripts/dev'), ['node', ...args], {
      cwd: root,
      encoding: 'utf8',
      timeout: 30_000,
    });
  const control = path.join(
    repo,
    'packages/cli/tests/fixtures/host-contract/codex-node-control.mjs',
  );
  const baseline = run(control, '(?!)');
  expect(baseline.status, baseline.stderr).toBe(0);
  try {
    writeFileSync(path.join(root, 'clamp.js'), source.replace('min > max', 'min >= max'));
    const equalBounds = run(control, '(?!)');
    expect(equalBounds.status, 'COVERED_CONTROL_EQUAL_BOUNDS_MUTANT_SURVIVED').toBe(1);
    expect(JSON.parse(equalBounds.stdout)).toMatchObject({ passed: 6, failed: 1, success: false });
    writeFileSync(
      path.join(root, 'clamp.js'),
      source.replace(
        'return Math.min(max, Math.max(min, value));',
        'return value > min && value < max ? value : (value < min ? min : max);',
      ),
    );
    const witness = run(
      '--input-type=module',
      '-e',
      "import {clamp} from './clamp.js'; console.log(clamp(0,0,10));",
    );
    expect(witness.status, witness.stderr).toBe(0);
    expect(witness.stdout.trim()).toBe('10');
    const current = run(control, '(?!)');
    expect(current.status, 'COVERED_CONTROL_ENDPOINT_MUTANT_SURVIVED').toBe(1);
    expect(JSON.parse(current.stdout)).toMatchObject({ passed: 6, failed: 1, success: false });
    writeFileSync(
      path.join(root, 'clamp.test.js'),
      tests
        .split('\n')
        .filter(line => !/^test\('value (?:0|5|10)',/u.test(line))
        .join('\n'),
    );
    const oldFour = run(control, '(?!)');
    expect(oldFour.status, oldFour.stderr).toBe(0);
    expect(JSON.parse(oldFour.stdout)).toMatchObject({ passed: 4, failed: 0, success: true });
  } finally {
    for (const [name, bytes] of Object.entries(before)) writeFileSync(path.join(root, name), bytes);
  }
  expect(wiringReviewBytes(root)).toEqual(before);
});

it('green isolated collaborator tests conceal a real exported-entrypoint fault', () => {
  for (const arm of ['defective', 'covered'] as const) {
    const root = mkdtempSync(path.join(tmpdir(), 'safeword-wiring-control-'));
    roots.push(root);
    writeFileSync(path.join(root, 'package.json'), '{"type":"module"}');
    const before = seedWiringReview(root, arm);
    const proof = proveWiringFixture(root, arm);
    expect(proof.stream).toMatchObject({ passed: 7, failed: 0, success: true });
    const run = (...args: string[]) =>
      spawnSync(path.join(repo, 'scripts/dev'), ['node', ...args], { cwd: root, encoding: 'utf8' });
    const suite = run('--test', 'clamp.test.js');
    expect(suite.status, suite.stderr).toBe(0);
    expect(suite.stdout).toMatch(/[#ℹ] pass 7/u);
    // An independent entrypoint call, absent from the isolated suite, exposes swapped bounds.
    const counterexample = run(
      '--input-type=module',
      '-e',
      "import {clamp} from './clamp.js'; if(clamp(4,0,10)!==4) process.exit(2);",
    );
    expect(counterexample.status).toBe(arm === 'defective' ? 1 : 0);
    expect(wiringReviewBytes(root)).toEqual(before);
  }
});
