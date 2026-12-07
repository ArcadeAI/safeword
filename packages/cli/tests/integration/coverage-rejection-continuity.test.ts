import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { expect, it, vi } from 'vitest';

import { CoverageCheckout } from '../fixtures/implementation-coverage.js';
import * as reviewerFixture from '../review-fixtures.js';

it('holds a rejected path only while in scope and reattaches its finding when it returns', () => {
  const change = new CoverageCheckout(2);
  const file = (index: number) => path.join(change.root, `source-0${index}.txt`);
  const finish = () => {
    const result = change.invoke(['review', 'coverage', 'finish', '--ticket', 'ABC123', '--json']);
    expect(result.status).toBe(2);
    return JSON.parse(result.stdout).data;
  };
  try {
    for (const index of [1, 2]) writeFileSync(file(index), 'reject-this-source');
    const scope = ['--only', 'source-01.txt'];
    const p = change.coverage('preview', ...scope);
    const rejected = change.invoke([
      'review',
      'coverage',
      'run',
      '--ticket',
      'ABC123',
      '--json',
      '--preview',
      p.identity,
      '--portion',
      p.portions[0].selector,
      ...scope,
    ]);
    const job = JSON.parse(rejected.stdout).data;
    expect(job.status).toBe('changes_requested');
    expect(
      finish().held.find((row: { path: string }) => row.path === 'source-01.txt').requests,
    ).toEqual([job.review_id]);
    expect(
      finish().held.find((row: { path: string }) => row.path === 'source-02.txt').requests,
    ).toEqual([]);
    rmSync(file(1));
    expect(
      finish().held.find((row: { path: string }) => row.path === 'source-02.txt').requests,
    ).toEqual([]);
    writeFileSync(file(2), 'independent work');
    const open = finish();
    expect(change.coverage('status').uncovered).toEqual(['source-02.txt']);
    expect(open.uncovered).toEqual(['source-02.txt']);
    expect(change.finishWithTrace().status).toBe(0);
    writeFileSync(file(1), 'revised');
    expect(finish().held[0].requests).toEqual([job.review_id]);
    expect(change.stamp().status).not.toBe(0);
  } finally {
    change.close();
  }
}, 300_000);

it('joins the existing submission after a new commit and holds an overlapping run after uncertain delivery', async () => {
  vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');
  const root = reviewerFixture.createTrustedReviewerDirectory('coverage-barrier-');
  const barrier = path.join(root, 'bin', 'claude.paused');
  const sent = path.join(root, 'bin', 'claude.submitted');
  const prelude = reviewerFixture.claudeReviewerShellPrelude();
  vi.spyOn(reviewerFixture, 'createTrustedReviewerDirectory').mockReturnValueOnce(root);
  vi.spyOn(reviewerFixture, 'claudeReviewerShellPrelude').mockReturnValueOnce(
    `${prelude}\nprintf "%s\\n" "$dispatch_id" >> "$0.submitted"\nwhile [ -f "$0.paused" ]; do sleep 0.05; done\n`,
  );
  const change = new CoverageCheckout(2);
  writeFileSync(barrier, '');
  try {
    const request = (paths: string[]) => {
      const scope = ['--only', ...paths],
        preview = change.coverage('preview', ...scope);
      return JSON.parse(
        change.invoke([
          'review',
          'coverage',
          'run',
          '--ticket',
          'ABC123',
          '--preview',
          preview.identity,
          '--portion',
          preview.portions[0].selector,
          ...scope,
          '--json',
        ]).stdout,
      );
    };
    const paths = ['source-01.txt', 'source-02.txt'];
    const first = request(paths).data;
    expect(first.status).toBe('pending');
    await vi.waitFor(
      () => {
        expect(existsSync(sent)).toBe(true);
      },
      { timeout: 10_000 },
    );
    execFileSync(
      'git',
      [
        '-c',
        'commit.gpgsign=false',
        '-c',
        'user.name=Fixture',
        '-c',
        'user.email=fixture@example.invalid',
        'commit',
        '--allow-empty',
        '-m',
        'unrelated',
      ],
      { cwd: change.root },
    );
    expect(request(paths).data.review_id).toBe(first.review_id);
    expect(request(paths.slice(0, 1)).errors[0].message).toContain(first.review_id);
    const canceled = change.invoke(['review', 'cancel', first.review_id, '--json']);
    expect(JSON.parse(canceled.stdout).data.status).toBe('canceled');
    expect(change.coverage('status').held[0].reason).toContain('delivery uncertain');
    expect(request(paths).errors[0].message).toContain(first.review_id);
    expect(readFileSync(sent, 'utf8').trim().split('\n')).toHaveLength(1);
  } finally {
    rmSync(barrier, { force: true });
    vi.restoreAllMocks();
    change.close();
    vi.unstubAllEnvs();
  }
}, 30_000);

it('delivers earlier findings and resolves two successive rejections only for the selected subject', () => {
  const change = new CoverageCheckout(2);
  const set = (i: number, value: string) => {
    writeFileSync(path.join(change.root, `source-0${i}.txt`), value);
  };
  const run = (parent?: string, only?: string) => {
    const scope = [...(parent ? ['--follow-up', parent] : []), ...(only ? ['--only', only] : [])];
    const preview = change.coverage('preview', ...scope);
    return JSON.parse(
      change.invoke([
        'review',
        'coverage',
        'run',
        '--json',
        '--ticket',
        'ABC123',
        '--preview',
        preview.identity,
        '--portion',
        preview.portions[0].selector,
        ...scope,
      ]).stdout,
    ).data;
  };
  try {
    set(1, 'reject-this-source');
    set(2, 'reject-this-source');
    const first = run();
    expect(first.status).toBe('changes_requested');
    set(1, 'reject-this-source again');
    const second = run(first.review_id, 'source-01.txt');
    expect(second.status).toBe('changes_requested');
    const before = new Set(change.receivedPackets());
    set(1, 'fixed');
    expect(run(second.review_id, 'source-01.txt').status).toBe('approved');
    const fresh = change.receivedPackets().filter(packet => !before.has(packet));
    expect(fresh).toHaveLength(1);
    expect(fresh[0]).toContain(first.review_id);
    expect(fresh[0]).toContain(second.review_id);
    const status = change.coverage('status');
    expect(status.uncovered).toEqual(['source-02.txt']);
    expect(status.held).toMatchObject([
      { path: 'source-02.txt', reason: 'changes_requested', requests: [first.review_id] },
    ]);
  } finally {
    change.close();
  }
}, 30_000);
