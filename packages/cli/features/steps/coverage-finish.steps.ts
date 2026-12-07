import assert from 'node:assert/strict';

import { Given, Then, When } from '@cucumber/cucumber';

import { CoverageCheckout } from '../../tests/fixtures/implementation-coverage.js';

interface FinishReport {
  report: string;
  report_identity?: string;
  status: string;
  review_ids: string[];
}
interface World {
  checkout: CoverageCheckout;
  finishReport: FinishReport;
  visible: string[];
}
function finish(turn: World, continuation?: string): FinishReport {
  const args = ['review', 'coverage', 'finish', '--ticket', 'ABC123', '--json'];
  if (continuation) args.push('--preview', continuation);
  const result = turn.checkout.invoke(args);
  const envelope = JSON.parse(result.stdout);
  assert.ok(envelope.data?.report, result.stderr + result.stdout);
  turn.visible.push(envelope.data.report);
  return envelope.data;
}

Given(
  '65 small changed files need independent review and each reviewer can receive at most 64 files',
  function (this: World) {
    this.checkout = new CoverageCheckout(65);
    this.visible = [];
  },
);
Given('every submitted file will be approved on its first review', function (this: World) {
  assert.equal(this.checkout.receivedPackets().length, 0);
});
When('the maintainer asks Safeword to finish the review', function (this: World) {
  const display = finish(this);
  assert.ok(display.report_identity);
  this.finishReport = finish(this, display.report_identity);
});
When(
  'the session ends after the first portion is approved but before the next is submitted',
  function (this: World) {
    assert.equal(this.checkout.receivedPackets().length, 1);
    assert.equal(this.finishReport.review_ids.length, 1);
    assert.match(this.finishReport.report, /64 files approved, 1 outstanding/);
  },
);
When(
  'the maintainer asks Safeword to finish the review in a fresh session',
  function (this: World) {
    const display = finish(this);
    assert.ok(display.report_identity);
    this.finishReport = finish(this, display.report_identity);
  },
);
Then(
  'the maintainer sees how many files already have approval and how many still need it',
  function (this: World) {
    assert.ok(this.visible.some(message => message.includes('64 files approved, 1 outstanding')));
  },
);
Then(
  'the implementation can exit with all 65 files independently approved',
  function (this: World) {
    assert.equal(this.finishReport.status, 'complete');
    assert.equal(this.finishReport.review_ids.length, 2);
    assert.equal(this.checkout.stamp().status, 0);
  },
);
Then("each file was submitted exactly once within the reviewer's limit", function (this: World) {
  const groups = this.checkout
    .receivedPackets()
    .map(packet => [...new Set(packet.match(/source-\d+\.txt/g))]);
  assert.deepEqual(
    groups.map(group => group.length).toSorted((a, b) => a - b),
    [1, 64],
  );
  assert.equal(new Set(groups.flat()).size, 65);
});
Then(
  'neither session asked the maintainer to choose files, form portions, or supply review IDs',
  function (this: World) {
    // All processes ran without stdin; a client carried only an opaque report identity.
    assert.equal(this.checkout.receivedPackets().length, 2);
    for (const message of this.visible) {
      const [counts, ...details] = message.split('\n');
      assert.match(counts ?? '', /^\d+ files approved, \d+ outstanding$/u);
      for (const line of details) assert.match(line, /^source-\d+\.txt: uncovered$/u);
    }
  },
);
