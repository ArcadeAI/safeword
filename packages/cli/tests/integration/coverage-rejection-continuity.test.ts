import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { expect, it, vi } from 'vitest';

import { CoverageCheckout } from '../fixtures/implementation-coverage.js';
import * as reviewerFixture from '../review-fixtures.js';

it('lists the buffered continuation only after computing a dispatchable portion', () => {
  const change = new CoverageCheckout(1);
  try {
    const args = ['review', 'coverage', 'finish', '--ticket', 'ABC123', '--json'];
    const preview = JSON.parse(change.invoke(args).stdout);
    expect(preview.next_actions).toEqual([
      {
        command: expect.stringContaining(`--preview ${preview.data.report_identity}`),
        mutates: true,
        requires_human: false,
      },
    ]);
    expect(JSON.parse(change.invoke([...args, '--offline']).stdout).next_actions).toEqual([]);
    expect(change.receivedPackets()).toHaveLength(0);
  } finally {
    change.close();
  }
});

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

it.each([
  { cost: 0, expectedExit: 0, packets: 1 },
  { cost: 0.01, expectedExit: 2, packets: 0 },
])(
  'reconciles a terminal login error with reported cost $cost',
  ({ cost, expectedExit, packets }) => {
    const root = reviewerFixture.createTrustedReviewerDirectory('coverage-login-');
    const signedOut = path.join(root, 'bin', 'claude.signed-out');
    const prelude = reviewerFixture.claudeReviewerShellPrelude();
    vi.spyOn(reviewerFixture, 'createTrustedReviewerDirectory').mockReturnValueOnce(root);
    vi.spyOn(reviewerFixture, 'claudeReviewerShellPrelude').mockReturnValueOnce(
      `${prelude}
if [ -f "$0.signed-out" ]; then
  echo '{"type":"result","is_error":true,"result":"Not logged in · Please run /login","total_cost_usd":${cost},"modelUsage":{}}'
  exit 1
fi`,
    );
    const change = new CoverageCheckout(1);
    try {
      writeFileSync(signedOut, '');
      expect(change.finishWithTrace().status).toBe(2);
      rmSync(signedOut);
      expect(change.finishWithTrace().status).toBe(expectedExit);
      expect(change.receivedPackets()).toHaveLength(packets);
    } finally {
      change.close();
      vi.restoreAllMocks();
    }
  },
  30_000,
);

it('resumes a review canceled during route probing without asking for a paid retry', async () => {
  vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');
  const root = reviewerFixture.createTrustedReviewerDirectory('coverage-probe-');
  const barrier = path.join(root, 'bin', 'claude.pause');
  const probing = path.join(root, 'bin', 'claude.probing');
  const prelude = reviewerFixture.claudeReviewerShellPrelude().replace(
    'set -eu',
    () => `set -eu
if [ -f "$0.pause" ]; then
  touch "$0.probing"
  while [ -f "$0.pause" ]; do sleep 0.02; done
fi`,
  );
  vi.spyOn(reviewerFixture, 'createTrustedReviewerDirectory').mockReturnValueOnce(root);
  vi.spyOn(reviewerFixture, 'claudeReviewerShellPrelude').mockReturnValueOnce(prelude);
  const change = new CoverageCheckout(1);
  try {
    writeFileSync(barrier, '');
    const preview = change.coverage('preview');
    const start = () =>
      change.invoke([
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
    const first = JSON.parse(start().stdout).data;
    expect(first.status).toBe('pending');
    await vi.waitFor(
      () => {
        expect(existsSync(probing)).toBe(true);
      },
      { timeout: 10_000 },
    );
    const cancel = change.invoke(['review', 'cancel', first.review_id, '--json']);
    expect(JSON.parse(cancel.stdout).data.status).toBe('canceled');
    rmSync(barrier);
    expect(change.coverage('status').held[0].requests).toEqual([]);
    const resumed = JSON.parse(start().stdout).data;
    expect(resumed.review_id).toBeTruthy();
    expect(resumed.review_id).not.toBe(first.review_id);
    await vi.waitFor(
      () => {
        expect(change.coverage('status').status).toBe('complete');
      },
      {
        timeout: 15_000,
      },
    );
    expect(
      readFileSync(path.join(root, 'bin', 'claude.trace'), 'utf8').match(/PROVIDER_SUBMISSION/gu),
    ).toHaveLength(1);
  } finally {
    rmSync(barrier, { force: true });
    change.close();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  }
}, 60_000);

it.each([
  ['approval', 'complete'],
  ['lost response', 'open'],
  ['rejection', 'open'],
])(
  'double click and caller crash send one replacement with %s',
  async (outcome, expectedStatus) => {
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');
    const root = reviewerFixture.createTrustedReviewerDirectory('coverage-barrier-');
    const barrier = path.join(root, 'bin', 'claude.paused');
    const sent = path.join(root, 'bin', 'claude.submitted');
    const prelude = reviewerFixture.claudeReviewerShellPrelude().replace(
      'set -eu',
      `set -eu
if [ -f "$0.probe" ]; then
  touch "$0.probing"
  while [ -f "$0.probe" ]; do sleep 0.02; done
fi`,
    );
    vi.spyOn(reviewerFixture, 'createTrustedReviewerDirectory').mockReturnValueOnce(root);
    vi.spyOn(reviewerFixture, 'claudeReviewerShellPrelude').mockReturnValueOnce(
      `${prelude}\nprintf "%s\\n" "$dispatch_id" >> "$0.submitted"\nwhile [ -f "$0.paused" ]; do sleep 0.05; done\nif [ -f "$0.lose" ]; then exit 1; fi\n`,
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
      for (let opening = 0; opening < 3; opening++) {
        const report = change.invoke([
          'review',
          'coverage',
          'finish',
          '--ticket',
          'ABC123',
          '--json',
        ]);
        const data = JSON.parse(report.stdout).data;
        expect(data.report).toContain(first.review_id);
        expect(JSON.parse(report.stdout).findings[0].code).toBe('COVERAGE_WAITING');
        expect(data.report).toContain('No action is needed from you');
        expect(data.handoff).toContain(data.report);
        expect(data.report_identity).toBeUndefined();
        expect(JSON.parse(report.stdout).next_actions).toEqual([]);
        expect(report.status).toBe(2);
        expect(report.stdout).not.toMatch(/retryable_reviews|double charge/iu);
        expect(data.report).not.toMatch(/confirm|double charge/iu);
      }
      expect(readFileSync(sent, 'utf8').trim().split('\n')).toHaveLength(1);
      const driver = fileURLToPath(
        new URL('../fixtures/coverage-retry-driver.mjs', import.meta.url),
      );
      const select = (mode: string) => {
        const r = change.invoke([mode, first.review_id], undefined, driver);
        expect(r.status, r.stdout + r.stderr).toBe(0);
        return r.stdout;
      };
      const retry = [
        'review',
        'coverage',
        'retry',
        '--ticket',
        'ABC123',
        '--original',
        first.review_id,
        '--no-input',
        '--json',
      ];
      const offered = change.invoke(retry);
      expect(offered.status).toBe(2);
      expect(JSON.parse(offered.stdout).findings[0].message).toContain('may both be charged');
      const target = path.join(change.root, paths[0] ?? '');

      writeFileSync(
        target,
        outcome === 'rejection' ? 'reject-this-source' : 'changed after original',
      );
      const stale = change.invoke(retry);
      expect(stale.status).toBe(2);
      expect(JSON.parse(stale.stdout).findings[0].message).toContain('current scope');
      expect(JSON.parse(stale.stdout).findings[0].message).not.toEqual(
        JSON.parse(offered.stdout).findings[0].message,
      );
      expect(existsSync(path.join(root, 'bin', 'confirmations'))).toBe(false);
      expect(select('close')).toContain('Waiting for the original review');
      expect(readFileSync(sent, 'utf8').trim().split('\n')).toHaveLength(1);
      if (outcome === 'approval') {
        const probe = path.join(root, 'bin', 'claude.probe');
        writeFileSync(probe, '');
        const reserved = JSON.parse(select('reserve')).data;
        try {
          await vi.waitFor(
            () => {
              expect(existsSync(path.join(root, 'bin', 'claude.probing'))).toBe(true);
            },
            { timeout: 5000 },
          );
          writeFileSync(target, 'changed during the confirmed reservation');
        } finally {
          rmSync(probe, { force: true });
        }
        await vi.waitFor(
          () => {
            const r = change.invoke(['review', 'status', reserved.review_id, '--json']);
            expect(JSON.parse(r.stdout).data.status).not.toBe('pending');
          },
          { timeout: 10_000 },
        );
        expect(readFileSync(sent, 'utf8').trim().split('\n')).toHaveLength(1);
        expect(
          JSON.parse(
            change.invoke(['review', 'coverage', 'finish', '--ticket', 'ABC123', '--json']).stdout,
          ).data.report,
        ).toContain(first.review_id);
      }
      select('race');
      const joined = JSON.parse(select('click')).data;
      expect(joined.status).toBe('pending');
      expect(joined.review_id).not.toBe(first.review_id);
      expect(
        readFileSync(path.join(root, 'bin', 'confirmations'), 'utf8')
          .trim()
          .split('\n'),
      ).toEqual(outcome === 'approval' ? ['close', 'reserve', 'click'] : ['close', 'click']);
      if (outcome === 'lost response') writeFileSync(path.join(root, 'bin', 'claude.lose'), '');
      rmSync(barrier);
      await vi.waitFor(
        () => {
          const r = change.invoke(['review', 'status', joined.review_id, '--json']);
          expect(JSON.parse(r.stdout).data.status).not.toBe('pending');
        },
        { timeout: 10_000 },
      );
      const status = change.coverage('status');
      expect(status.status).toBe(expectedStatus);
      if (outcome === 'approval') expect(change.finishWithTrace().status).toBe(0);
      else if (outcome === 'lost response') {
        const resumed = change.invoke([
          'review',
          'coverage',
          'finish',
          '--ticket',
          'ABC123',
          '--json',
        ]);
        expect(resumed.stdout).not.toContain('retryable_reviews');
        expect(JSON.parse(select('click')).data.review_id).toBe(joined.review_id);
      }
      expect(readFileSync(sent, 'utf8').trim().split('\n')).toHaveLength(2);
      if (outcome === 'rejection') {
        expect(status.held[0].requests).toEqual([joined.review_id]);
        writeFileSync(target, 'rejection fixed');
        const args = ['--follow-up', joined.review_id];
        const p = change.coverage('preview', ...args);
        const repair = change.invoke([
          'review',
          'coverage',
          'run',
          '--ticket',
          'ABC123',
          '--json',
          ...args,
          '--preview',
          p.identity,
          '--portion',
          p.portions[0].selector,
        ]);
        expect(JSON.parse(repair.stdout).data.review_id).toBeTruthy();
        await vi.waitFor(
          () => {
            expect(change.coverage('status').status).toBe('complete');
          },
          { timeout: 10_000 },
        );
        expect(change.finishWithTrace().status).toBe(0);
      }
    } finally {
      rmSync(barrier, { force: true });
      vi.restoreAllMocks();
      change.close();
      vi.unstubAllEnvs();
    }
  },
  30_000,
);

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
