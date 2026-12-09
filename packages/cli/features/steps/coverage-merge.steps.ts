import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { Before, Given, Then, When } from '@cucumber/cucumber';

import { CoverageCheckout } from '../../tests/fixtures/implementation-coverage.js';

const file65 = 'source-65.txt';
const context = '.safeword/state/fixture-interface.txt';
interface World {
  checkout: CoverageCheckout;
  mergeCase: string;
  originalPackets: Set<string>;
  originalIds: string[];
  priorCredit: { review_ids: string[]; uncovered: string[] };
  report: string;
  finishStatus: number | null;
  newPackets: string[];
}

function expectedReason(result: string) {
  if (result.includes('starting')) return /source-65\.txt: .*starting/i;
  if (result.includes('interface')) return /source-65\.txt: .*interface.*changed/i;
  return /source-65\.txt: .*context.*(unavailable|verif)/i;
}

function git(world: World, ...args: string[]) {
  return execFileSync(
    'git',
    [
      '-c',
      'commit.gpgsign=false',
      '-c',
      'user.name=Fixture',
      '-c',
      'user.email=fixture@example.invalid',
      ...args,
    ],
    { cwd: world.checkout.root, stdio: 'pipe' },
  );
}
function approveOriginalWork(world: World) {
  const change = world.checkout;
  const contextRequired = /interface|cannot be verified/u.test(world.mergeCase);
  const proofPath = path.join(change.root, context);
  mkdirSync(path.dirname(proofPath), { recursive: true });
  writeFileSync(proofPath, 'original interface\n');
  git(world, 'add', '.');
  git(world, 'commit', '-m', 'proposed work');
  const files: string[] = change.coverage('preview').required;
  const split = contextRequired ? 64 : 63;
  world.originalIds = [];
  for (const targets of [files.slice(0, split), files.slice(split)]) {
    const scope = ['--only', ...targets];
    if (contextRequired && targets.includes(file65)) scope.push('--context', context);
    const preview = change.coverage('preview', ...scope);
    const portion = preview.portions[0];
    assert.deepEqual(portion.targets, targets);
    const job = change.coverage(
      'run',
      '--preview',
      preview.identity,
      '--portion',
      portion.selector,
      ...scope,
    );
    assert.equal(job.status, 'approved');
    world.originalIds.push(job.review_id);
  }
  assert.equal(change.stamp().status, 0);
  world.originalPackets = new Set(change.receivedPackets());
}
function mergeMain(world: World) {
  const change = world.checkout;
  const proofPath = path.join(change.root, context);
  git(world, 'switch', 'main');
  if (world.mergeCase.includes('before contents changed')) {
    writeFileSync(path.join(change.root, file65), 'different starting version\n');
    git(world, 'commit', '-am', 'updated starting point');
  } else {
    git(world, 'commit', '--allow-empty', '-m', 'unrelated main update');
  }
  git(world, 'switch', 'coverage');
  git(world, 'merge', '--no-edit', '-X', 'ours', 'main');
  if (world.mergeCase.includes('interface changed')) writeFileSync(proofPath, 'new interface\n');
  if (world.mergeCase.includes('cannot be verified')) rmSync(proofPath);
  assert.equal(readFileSync(path.join(change.root, file65), 'utf8'), 'item 65\n');
}
Before(function (this: World, { pickle }) {
  const variation = pickle.steps.find(step => step.text.startsWith('for file 65 '));
  if (variation) this.mergeCase = variation.text.slice('for file 65 '.length);
});
Given(
  'files 1 through 65 have eligible approvals on this branch for this ticket',
  function (this: World) {
    this.checkout = new CoverageCheckout(65);
    approveOriginalWork(this);
  },
);
Given('the maintainer merges main into the branch', function (this: World) {
  mergeMain(this);
  assert.equal(git(this, 'branch', '--show-current').toString().trim(), 'coverage');
});
Given(
  'the reviewed changes and required context for files 1 through 64 are provably identical',
  function (this: World) {
    // The merge leaves both versions of files 1–64 unchanged. Only file 65 can have context.
    for (const parent of ['HEAD^1', 'main^']) {
      const next = parent === 'HEAD^1' ? 'HEAD' : 'main';
      assert.equal(
        git(this, 'diff', '--name-only', parent, next, '--', 'source-*', ':(exclude)source-65.txt')
          .length,
        0,
      );
    }
  },
);
Given(/^for file 65 (the .*)$/, function (this: World, comparison: string) {
  assert.equal(this.mergeCase, comparison);
});
When('the maintainer resumes the review', function (this: World) {
  this.priorCredit = this.checkout.coverage('status');
  const completed = this.checkout.finishWithTrace();
  this.finishStatus = completed.status;
  this.report = completed.text;
  this.newPackets = this.checkout
    .receivedPackets()
    .filter(packet => !this.originalPackets.has(packet));
});
Then('files 1 through 64 retain approval without a new submission', function (this: World) {
  assert.deepEqual(
    this.priorCredit.uncovered.filter(file => file !== file65),
    [],
    'Resume must preserve current approvals for matching files after the merge',
  );
  assert.equal(
    this.finishStatus,
    this.mergeCase.includes('cannot be verified') ? 2 : 0,
    this.report,
  );
  const [firstReview] = this.originalIds;
  assert.ok(firstReview && this.priorCredit.review_ids.includes(firstReview));
  if (this.mergeCase.includes('before contents changed')) {
    assert.deepEqual(new Set(this.priorCredit.review_ids), new Set(this.originalIds));
    assert.deepEqual(this.priorCredit.uncovered, [file65]);
  }
  for (const packet of this.newPackets)
    assert.deepEqual([...new Set(packet.match(/source-\d+\.txt/g))], [file65]);
  assert.match(this.report, /6[45] files approved/);
});
Then(
  /^the maintainer sees (all 65 files approved.*|only file 65 needs review.*)$/,
  function (this: World, result: string) {
    const beforeSend = this.report.split('PROVIDER_SUBMISSION', 1)[0] ?? '';
    if (result.startsWith('all 65')) {
      assert.match(beforeSend, /65 files approved, 0 outstanding/);
      assert.equal(this.newPackets.length, 0);
    } else {
      assert.match(beforeSend, /64 files approved, 1 outstanding/);
      assert.match(beforeSend, expectedReason(result));
    }
  },
);
Then('no repeat review has started before that result is shown', function (this: World) {
  assert.equal(this.newPackets.length, this.mergeCase.includes('changed') ? 1 : 0);
  if (this.newPackets.length > 0)
    assert.match(this.report, /source-65\.txt:[^\n]*\n[\s\S]*PROVIDER_SUBMISSION/);
});
