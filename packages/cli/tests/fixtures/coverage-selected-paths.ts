import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import path from 'node:path';

import { CoverageCheckout } from './implementation-coverage.js';

/** A retry changes two files in the middle of a larger, already approved group. */
export function proveSelectedPaths() {
  const change = new CoverageCheckout(5);
  try {
    const ordinary = change.coverage('preview');
    const original = change.coverage(
      'run',
      '--preview',
      ordinary.identity,
      '--portion',
      ordinary.portions[0].selector,
    );
    assert.equal(change.coverage('status').status, 'complete');
    const files = ['source-02.txt', 'source-04.txt'];
    for (const file of files) writeFileSync(path.join(change.root, file), `revised ${file}`);
    const pending = change.coverage('status');
    assert.deepEqual(pending.uncovered, files);
    assert.deepEqual(pending.review_ids, [original.review_id]);
    const selection = ['--only', ...files];
    const plan = change.coverage('preview', ...selection);
    assert.deepEqual(
      plan.portions.map((part: { targets: string[] }) => part.targets),
      [files],
    );
    const wrong = change.invoke([
      'review',
      'coverage',
      'run',
      '--ticket',
      'ABC123',
      '--json',
      '--preview',
      plan.identity,
      '--portion',
      plan.portions[0].selector,
    ]);
    assert.notEqual(wrong.status, 0);
    assert.equal(change.receivedPackets().length, 1);
    const next = change.coverage(
      'run',
      '--preview',
      plan.identity,
      '--portion',
      plan.portions[0].selector,
      ...selection,
    );
    assert.equal(next.status, 'approved');
    const after = change.coverage('status');
    assert.equal(after.status, 'complete');
    assert.deepEqual(new Set(after.review_ids), new Set([original.review_id, next.review_id]));
    const stamp = change.stamp();
    assert.equal(stamp.status, 0, stamp.stdout + stamp.stderr);
    return plan.portions[0].targets;
  } finally {
    change.close();
  }
}
if (import.meta.main) proveSelectedPaths();
