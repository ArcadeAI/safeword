import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { qualifiedInterpreter } from '../../src/review/coverage-archive.js';
import { CoverageCheckout } from './implementation-coverage.js';

/** Use the public CLI to observe which logical changes the coordinator can actually send. */
export function proveArchivePreview(): void {
  const checkout = new CoverageCheckout(0, qualifiedInterpreter(process.cwd()));
  const cwd = checkout.root;
  const source = mkdtempSync(path.join(tmpdir(), 'archive-members-'));
  try {
    for (let i = 0; i < 70; i++)
      writeFileSync(path.join(source, `record-${i}.txt`), `ledger row ${i}\n`);
    execFileSync('tar', ['-czf', path.join(cwd, 'evidence.tar.gz'), '-C', source, '.'], {
      env: { ...process.env, COPYFILE_DISABLE: '1' },
    });
    writeFileSync(path.join(cwd, 'broken.tar.gz'), 'incomplete archive');
    const data = checkout.coverage('preview');
    assert.deepEqual(
      data.unsupported.map((row: { path: string }) => row.path),
      ['broken.tar.gz'],
      JSON.stringify(data.unsupported),
    );
    assert.ok(data.portions.length >= 2);
    for (const portion of data.portions) assert.ok(portion.targets.length <= 64);
    const dispatch = (index: number) =>
      checkout.coverage(
        'run',
        '--preview',
        data.identity,
        '--portion',
        data.portions[index].selector,
      );
    assert.equal(dispatch(0).status, 'approved');
    assert.deepEqual(
      new Set(checkout.coverage('status').uncovered),
      new Set(['evidence.tar.gz', 'broken.tar.gz']),
    );
    assert.notEqual(checkout.stamp().status, 0);
    assert.equal(dispatch(1).status, 'approved');
    const received = checkout.receivedPackets();
    assert.equal(received.length, 2);
    const sha = createHash('sha256')
      .update(readFileSync(path.join(cwd, 'evidence.tar.gz')))
      .digest('hex');
    for (const packet of received) assert.ok(packet.includes(sha));
    const text = received.join('\n');
    const rows = new Set(
      Array.from(text.matchAll(/ledger row (\d+)/gu), match => Number(match[1])),
    );
    assert.deepEqual(rows, new Set(Array.from({ length: 70 }, (_, i) => i)));
    assert.deepEqual(checkout.coverage('status').uncovered, ['broken.tar.gz']);
    rmSync(path.join(cwd, 'broken.tar.gz'));
    assert.equal(checkout.coverage('status').status, 'complete');
    const stamped = checkout.stamp();
    assert.equal(stamped.status, 0, stamped.stderr + stamped.stdout);
  } finally {
    rmSync(source, { recursive: true, force: true });
    checkout.close();
  }
}

if (import.meta.main) proveArchivePreview();
