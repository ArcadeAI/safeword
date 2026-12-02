import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { expect, it } from 'vitest';

import { assertInvocationTrustMode } from '../../scripts/check-codex-internal-workflows.js';
import { assertHeadlessFeatureCoverage } from '../../scripts/run-host-contract-proof.js';
import {
  headlessFeatureCases,
  hostContractFeature,
} from '../fixtures/host-contract/native-contract-cases.js';

const examples = headlessFeatureCases();
const ledger = readFileSync(
  path.resolve(
    path.dirname(hostContractFeature),
    '../.project/tickets/2ENRH5-consistent-host-contract/test-definitions.md',
  ),
  'utf8',
);
const transferred = ledger
  .split('\n')
  .filter(line => line.includes('| Transferred to XHMWSC |'))
  .map(line => line.split('|', 2)[1]?.trim());
const partial = examples.find(
  row => row.name === 'The strongest verified satisfying mechanism is selected',
);
const executed = examples
  .filter(row => row !== partial && !transferred.includes(row.name))
  .map(row => row.line);

it('counts every in-scope example and identifies the mixed Cursor example separately', () => {
  assert.ok(partial);
  expect(transferred).toHaveLength(4);
  expect(assertHeadlessFeatureCoverage(executed)).toEqual({
    executed: executed.toSorted((a, b) => a - b),
    supportingCursorCliExample: partial.line,
  });
});

it('rejects missing, duplicate, substituted and extra examples', () => {
  const [first, ...rest] = executed;
  const transferredExample = examples.find(row => transferred.includes(row.name));
  assert.ok(first && transferredExample && partial);
  for (const invalid of [
    rest,
    [...executed, first],
    [partial.line, ...rest],
    [...executed, transferredExample.line],
  ]) {
    expect(() => assertHeadlessFeatureCoverage(invalid)).toThrow(
      'Incomplete headless feature coverage',
    );
  }
});

it('loads the invocation checker without running the native CLI', () => {
  const checker = path.resolve(
    import.meta.dirname,
    '../../scripts/check-codex-internal-workflows.ts',
  );
  const imported = spawnSync('bun', ['--eval', `await import(${JSON.stringify(checker)})`], {
    encoding: 'utf8',
  });
  expect(imported.status).toBe(0);
  expect(imported.stdout).toBe('');
});

it('keeps isolated model behavior separate from normal trust and read-only checks', () => {
  const isolated = { mode: 'isolated-behavior', persistedHookTrustBypassed: true };
  expect(() => {
    assertInvocationTrustMode(isolated, false);
  }).toThrow('Invocation trust mode differs');
  expect(() => {
    assertInvocationTrustMode(isolated, true);
  }).not.toThrow();
  expect(() => {
    assertInvocationTrustMode({ ...isolated, nativeModelInvocation: 'not-applicable' }, true);
  }).toThrow('Invocation trust bypass differs');
});
