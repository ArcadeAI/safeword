import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { qualifiedInterpreter } from '../../src/review/coverage-archive.js';
import { CoverageCheckout } from './implementation-coverage.js';

export function proveMemberFollowUp() {
  const change = new CoverageCheckout(0, qualifiedInterpreter(process.cwd()));
  const source = mkdtempSync(path.join(tmpdir(), 'coverage-records-'));
  try {
    for (let i = 0; i < 70; i++)
      writeFileSync(
        path.join(source, `record-${i}.txt`),
        i === 55 ? 'reject-this-source' : `row ${i}`,
      );
    execFileSync('tar', ['-czf', path.join(change.root, 'data.tar.gz'), '-C', source, '.'], {
      env: { ...process.env, COPYFILE_DISABLE: '1' },
    });
    const preview = change.coverage('preview');
    let rejected: string | undefined;
    let accepted: string | undefined;
    let members: string[] = [];
    for (const portion of preview.portions) {
      const args = [
        'review',
        'coverage',
        'run',
        '--ticket',
        'ABC123',
        '--preview',
        preview.identity,
        '--portion',
        portion.selector,
        '--json',
      ];
      const result = JSON.parse(change.invoke(args).stdout).data;
      if (result.status === 'changes_requested') {
        rejected = result.review_id;
        members = portion.members;
      } else {
        assert.equal(result.status, 'approved');
        accepted = result.review_id;
      }
    }
    assert.ok(rejected && accepted);
    const context = '.project/tickets/ABC123-coverage/configuration.md';
    writeFileSync(
      path.join(change.root, context),
      'The assumption in the finding was withdrawn after checking the configurations.',
    );
    const followFlags = ['--follow-up', rejected, '--context', context];
    const follow = change.coverage('preview', ...followFlags);
    const selected = follow.portions.flatMap((part: { members: string[] }) => part.members);
    assert.deepEqual(
      selected,
      members,
      'A rejected portion of an unchanged archive must select exactly its reviewed records',
    );
    assert.deepEqual(change.coverage('status').review_ids, [accepted]);
    for (const part of follow.portions)
      assert.equal(
        change.coverage(
          'run',
          '--preview',
          follow.identity,
          '--portion',
          part.selector,
          ...followFlags,
        ).status,
        'approved',
      );
    assert.equal(change.coverage('status').status, 'complete');
    assert.ok(change.coverage('status').review_ids.includes(accepted));
    writeFileSync(path.join(source, 'record-55.txt'), 'corrected source');
    execFileSync('tar', ['-czf', path.join(change.root, 'data.tar.gz'), '-C', source, '.'], {
      env: { ...process.env, COPYFILE_DISABLE: '1' },
    });
    const revised = change.coverage('preview', ...followFlags);
    const revisedMembers = revised.portions.flatMap((part: { members: string[] }) => part.members);
    assert.deepEqual(
      new Set(revisedMembers),
      new Set(preview.portions.flatMap((part: { members: string[] }) => part.members)),
    );
    assert.deepEqual(change.coverage('status').uncovered, ['data.tar.gz']);
    return selected.length;
  } finally {
    rmSync(source, { recursive: true, force: true });
    change.close();
  }
}
if (import.meta.main) proveMemberFollowUp();
