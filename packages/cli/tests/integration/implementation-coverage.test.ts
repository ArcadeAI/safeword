import { spawnSync } from 'node:child_process';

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
