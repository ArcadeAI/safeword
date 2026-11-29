import assert from 'node:assert/strict';

import { describe, expect, it } from 'vitest';

import { assertFeatureExamples } from '../../scripts/run-host-contract-proof.js';
import { headlessFeatureCases } from '../fixtures/host-contract/native-contract-cases.js';

describe('headless lifecycle feature coverage', () => {
  const cases = headlessFeatureCases().filter(row =>
    row.tags.includes('@consistent-host-contract.TBU2.R2'),
  );
  const report = cases.map(row => ({
    line: row.line,
    name: row.name,
    steps: row.steps.map(name => ({ name, result: { status: 'passed' } })),
  }));

  const assertLifecycleExamples = (actual: Parameters<typeof assertFeatureExamples>[0]) =>
    assertFeatureExamples(actual, 'lifecycle');

  it('accepts all contracted examples in any execution order', () => {
    expect(assertLifecycleExamples(report.toReversed())).toEqual(
      cases.map(row => row.line).toReversed(),
    );
  });

  it('rejects a duplicate substituted for another outline example with the same name', () => {
    const index = report.findIndex((row, i) => row.name === report[i + 1]?.name);
    expect(index).toBeGreaterThanOrEqual(0);
    const duplicated = [...report];
    const duplicate = report[index];
    assert.ok(duplicate);
    duplicated[index + 1] = duplicate;
    expect(() => assertLifecycleExamples(duplicated)).toThrow(
      'differs from the contracted feature',
    );
  });

  it('rejects skipped steps, missing assertions and failed teardown', () => {
    const [first, ...rest] = report;
    assert.ok(first);
    for (const steps of [
      first.steps.map(step => ({ ...step, result: { status: 'skipped' } })),
      first.steps.slice(0, -1),
      [...first.steps, { hidden: true, result: { status: 'failed' } }],
    ])
      expect(() => assertLifecycleExamples([{ ...first, steps }, ...rest])).toThrow();
  });
});
