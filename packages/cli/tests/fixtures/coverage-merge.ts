import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import path from 'node:path';

import { CoverageCheckout } from './implementation-coverage.js';

/** A merge changes the starting version of file 65 but leaves its reviewed final bytes intact. */
export function provePartialMergeReuse() {
  const checkout = new CoverageCheckout(65);
  const git = (...args: string[]) =>
    execFileSync(
      'git',
      [
        '-c',
        'user.name=Fixture',
        '-c',
        'user.email=fixture@example.invalid',
        '-c',
        'commit.gpgsign=false',
        ...args,
      ],
      { cwd: checkout.root, stdio: 'pipe' },
    );

  function approve(paths: string[]) {
    const selection = ['--only', ...paths];
    const packet = checkout.coverage('preview', ...selection);
    const result = checkout.coverage(
      'run',
      '--preview',
      packet.identity,
      '--portion',
      packet.portions[0].selector,
      ...selection,
    );
    assert.equal(result.status, 'approved');
    return result.review_id as string;
  }

  try {
    git('add', '.');
    git('commit', '-m', 'proposed changes');
    const { required } = checkout.coverage('preview') as { required: string[] };
    assert.equal(required.length, 65);
    const original = [approve(required.slice(0, 63)), approve(required.slice(63))];
    assert.equal(checkout.stamp().status, 0);

    git('switch', 'main');
    writeFileSync(path.join(checkout.root, 'source-65.txt'), 'new starting version\n');
    git('commit', '-am', 'change starting version of file 65');
    git('switch', 'coverage');
    git('merge', '--no-edit', '-X', 'ours', 'main');
    const before = new Set(checkout.receivedPackets());
    const progress = checkout.coverage('status');
    assert.deepEqual(
      progress.uncovered,
      ['source-65.txt'],
      'After merging main only file 65 needs review because its starting point changed',
    );
    assert.deepEqual(new Set(progress.review_ids), new Set(original));
    assert.match(JSON.stringify(progress.held), /starting/i);
    assert.notEqual(checkout.stamp().status, 0);
    const finish = checkout.finishWithTrace();
    assert.equal(finish.status, 0, finish.text);
    const events = finish.text.split('PROVIDER_SUBMISSION');
    assert.equal(events.length, 2, finish.text);
    assert.match(events[0] ?? '', /source-65\.txt[^\n]*starting/i);
    const packets = checkout.receivedPackets().filter(packet => !before.has(packet));
    assert.equal(packets.length, 1);
    assert.deepEqual([...new Set((packets[0] ?? '').match(/source-\d+\.txt/g))], ['source-65.txt']);
    assert.equal(checkout.stamp().status, 0);
    return progress.uncovered as string[];
  } finally {
    checkout.close();
  }
}
