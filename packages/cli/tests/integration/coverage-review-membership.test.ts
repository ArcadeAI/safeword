import { writeFileSync } from 'node:fs';
import path from 'node:path';

import { expect, it } from 'vitest';

import { CoverageCheckout } from '../fixtures/implementation-coverage.js';

it('holds only findings from a review registered for this ticket', () => {
  const change = new CoverageCheckout(1);
  const target = 'source-01.txt';
  try {
    writeFileSync(path.join(change.root, target), 'reject-this-source\n');
    const ordinary = change.invoke(['review', 'run', 'quality-review', '--json', '--', target]);
    expect(JSON.parse(ordinary.stdout).data.status).toBe('changes_requested');
    expect(change.coverage('status').held).toMatchObject([{ path: target, requests: [] }]);

    const preview = change.coverage('preview');
    const result = change.invoke([
      'review',
      'coverage',
      'run',
      '--ticket',
      'ABC123',
      '--json',
      '--preview',
      preview.identity,
      '--portion',
      preview.portions[0].selector,
    ]);
    expect(result.status, result.stdout + result.stderr).toBe(2);
    const bound = JSON.parse(result.stdout).data;
    expect(bound.status).toBe('changes_requested');
    expect(change.coverage('status').held).toMatchObject([
      { path: target, requests: [bound.review_id] },
    ]);
    expect(change.receivedPackets()).toHaveLength(2);
  } finally {
    change.close();
  }
}, 60_000);
