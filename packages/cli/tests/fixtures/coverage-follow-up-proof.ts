import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import path from 'node:path';

import { CoverageCheckout } from './implementation-coverage.js';

export function proveBoundedFollowUp() {
  const findings = Array.from({ length: 6 }, (_, i) => ({
    severity: 'error',
    message: `Finding ${i}. ${'Describe the rejected behavior. '.repeat(44)}`,
  }));
  const checkout = new CoverageCheckout(46, undefined, findings);
  try {
    const write = (n: number, prefix: string) => {
      writeFileSync(
        path.join(checkout.root, `source-${String(n).padStart(2, '0')}.txt`),
        prefix + 'evidence '.repeat(2000),
      );
    };
    for (let i = 1; i <= 46; i++) write(i, i === 1 ? 'reject-this-source' : '');
    const ordinary = checkout.coverage('preview');
    assert.equal(ordinary.portions.length, 1);
    const dispatch = (identity: string, selector: string, args: string[] = []) =>
      checkout.coverage('run', '--preview', identity, '--portion', selector, ...args);
    const rejection = checkout.invoke([
      'review',
      'coverage',
      'run',
      '--ticket',
      'ABC123',
      '--preview',
      ordinary.identity,
      '--portion',
      ordinary.portions[0].selector,
      '--json',
    ]);
    const rejected = JSON.parse(rejection.stdout).data;
    assert.equal(rejected.status, 'changes_requested');
    write(1, 'corrected');
    const args = ['--follow-up', rejected.review_id];
    const follow = checkout.coverage('preview', ...args);
    assert.ok(
      follow.portions.length > 1,
      'Reviewing 46 corrected files with six full findings needs multiple selectable bounded follow-ups',
    );
    const paths = follow.portions.flatMap((portion: { targets: string[] }) => portion.targets);
    assert.deepEqual(paths, ordinary.required);
    const remaining = new Set(paths);
    for (const portion of follow.portions) {
      assert.equal(dispatch(follow.identity, portion.selector, args).status, 'approved');
      for (const target of portion.targets) remaining.delete(target);
      const status = checkout.coverage('status');
      assert.deepEqual(new Set(status.uncovered), remaining);
      assert.equal(status.status, remaining.size > 0 ? 'open' : 'complete');
    }
    assert.equal(checkout.coverage('status').status, 'complete');
    const followPackets = checkout
      .receivedPackets()
      .filter(packet => packet.includes(rejected.review_id));
    assert.equal(followPackets.length, follow.portions.length);
    for (const packet of followPackets) {
      for (const finding of findings) assert.ok(packet.includes(finding.message));
    }
    return followPackets.length;
  } finally {
    checkout.close();
  }
}
if (import.meta.main) proveBoundedFollowUp();
