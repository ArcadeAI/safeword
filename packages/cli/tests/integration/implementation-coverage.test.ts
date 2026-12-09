import { execFileSync, spawnSync } from 'node:child_process';
import { unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { expect, it } from 'vitest';

import { qualifiedInterpreter } from '../../src/review/coverage-archive.js';
import { proveArchivePreview } from '../fixtures/coverage-archive-proof.js';
import { proveVersionCompatibility } from '../fixtures/coverage-compatibility.js';
import { proveBoundedFollowUp } from '../fixtures/coverage-follow-up-proof.js';
import { proveMemberFollowUp } from '../fixtures/coverage-member-follow-up.js';
import { provePartialMergeReuse } from '../fixtures/coverage-merge.js';
import { proveSelectedPaths } from '../fixtures/coverage-selected-paths.js';
import { CoverageCheckout } from '../fixtures/implementation-coverage.js';

it('the last approved portion completes a 65-file review', () => {
  const change = new CoverageCheckout(65);
  try {
    expect(change.completeInTwoPortions()).toHaveLength(2);
  } finally {
    change.close();
  }
}, 300_000);

it('holds an unresolved rejection and accepts a linked follow-up after repartitioning', () => {
  const change = new CoverageCheckout(1);
  try {
    expect(change.recoverRejectedPortion()).toEqual(['source-01.txt']);
  } finally {
    change.close();
  }
}, 300_000);

it('sizes selectable follow-ups with all six saved findings', () => {
  expect(proveBoundedFollowUp()).toBeGreaterThan(1);
}, 300_000);

it('requires a linked resolution for a withdrawn rejected subject', () => {
  const change = new CoverageCheckout(1);
  try {
    expect(change.recoverRejectedPortion(true)).toEqual(['source-01.txt']);
  } finally {
    change.close();
  }
}, 300_000);

it('reviews only the two selected revisions and retains the other approved files', () => {
  expect(proveSelectedPaths()).toEqual(['source-02.txt', 'source-04.txt']);
}, 300_000);

function hasQualifiedReader() {
  try {
    return Boolean(qualifiedInterpreter(process.cwd()));
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes('No trusted qualified Python'))
      throw error;
    return false;
  }
}

it.skipIf(!hasQualifiedReader())(
  'reads bounded archive contents and reuses unaffected member approvals (requires trusted Python 3.12.14+)',
  () => {
    proveArchivePreview();
    expect(proveMemberFollowUp()).toBeGreaterThan(0);
  },
  300_000,
);

const hasReleaseTag =
  spawnSync('git', ['rev-parse', '--verify', 'refs/tags/v2.0.1'], { stdio: 'ignore' }).status === 0;
it.skipIf(!hasReleaseTag)(
  'rechecks current and released implementation stamps (requires v2.0.1 tag)',
  () => {
    expect(proveVersionCompatibility()).toMatch(/^[a-f0-9-]{36}$/u);
  },
  300_000,
);

it('explains partial approval reuse after merging main', () => {
  expect(provePartialMergeReuse()).toEqual(['source-65.txt']);
}, 300_000);

it.each([true, false])(
  'recovers deleted review context only with authenticated Git history (committed = %s)',
  committed => {
    const change = new CoverageCheckout(1);
    const target = 'source-01.txt';
    const context = '.project/tickets/ABC123-coverage/interface.md';
    const priorText = 'Use the original interface.\n';
    const name = path.join(change.root, context);
    const commit = (message: string) =>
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
          '-m',
          message,
        ],
        { cwd: change.root },
      );
    try {
      writeFileSync(name, priorText);
      writeFileSync(path.join(change.root, target), 'reject-this-source\n');
      if (committed) {
        execFileSync('git', ['add', context], { cwd: change.root });
        commit('Specify required context');
      }
      const scope = ['--context', context, '--only', target];
      const submit = (
        preview: { identity: string; portions: [{ selector: string }] },
        options: string[],
        expectedExit: number,
      ) => {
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
          ...options,
        ]);
        expect(result.status, result.stdout + result.stderr).toBe(expectedExit);
        return JSON.parse(result.stdout).data;
      };
      const rejected = submit(change.coverage('preview', ...scope), scope, 2);
      expect(rejected.status).toBe('changes_requested');
      unlinkSync(name);
      writeFileSync(path.join(change.root, target), 'corrected\n');
      execFileSync('git', ['add', '-A'], { cwd: change.root });
      commit('Revise implementation after withdrawing context');
      const followUp = [...scope, '--follow-up', rejected.review_id];
      if (!committed) {
        expect(() => change.coverage('preview', ...followUp)).toThrow(
          /authenticated historical context unavailable/i,
        );
        expect(change.receivedPackets()).toHaveLength(1);
        return;
      }
      const preview = change.coverage('preview', ...followUp);
      expect(change.receivedPackets()).toHaveLength(1);
      expect(submit(preview, followUp, 0).status).toBe('approved');
      const projections = change
        .receivedPackets()
        .flatMap(text =>
          JSON.parse(text.trimEnd().split('\n').at(-1) ?? '').logical_files.map(
            (file: { content: string }) => JSON.parse(file.content),
          ),
        );
      const explanation = projections.find(projection => projection.follow_up)?.follow_up;
      expect(explanation.id).toBe(rejected.review_id);
      expect(explanation.deletedContext).toHaveLength(1);
      expect(explanation.deletedContext[0]).toMatchObject({
        path: context,
        current: 'deleted',
        previous: [{ content: priorText }],
      });
      expect(change.stamp().status).toBe(0);
      writeFileSync(name, 'restored interface\n');
      expect(change.coverage('status').uncovered).toContain(target);
      expect(change.stamp().status).not.toBe(0);
      expect(change.receivedPackets()).toHaveLength(2);
    } finally {
      change.close();
    }
  },
  300_000,
);
