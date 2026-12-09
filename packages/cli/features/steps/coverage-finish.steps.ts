import assert from 'node:assert/strict';
import { once } from 'node:events';

import { Given, Then, When } from '@cucumber/cucumber';

import { CoverageCheckout } from '../../tests/fixtures/implementation-coverage.js';

interface World {
  checkout: CoverageCheckout;
  session: ReturnType<CoverageCheckout['startFinish']>;
  exited: Promise<unknown[]>;
  visible: string[];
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
  this.session = this.checkout.startFinish();
  this.exited = once(this.session, 'close');
});
When(
  'the session ends after the first portion is approved but before the next is submitted',
  async function (this: World) {
    let visible = '';
    let summary = '';
    let interrupted = false;
    this.session.stdout.setEncoding('utf8').on('data', (chunk: string) => {
      summary += chunk;
    });
    this.session.stderr.setEncoding('utf8').on('data', (chunk: string) => {
      visible += chunk;
      if (
        !interrupted &&
        visible.includes('64 files approved, 1 outstanding\nsource-65.txt: uncovered\n')
      ) {
        interrupted = this.session.kill('SIGTERM');
      }
    });
    const [, signal] = await this.exited;
    assert.ok(interrupted, visible + summary);
    assert.equal(signal, 'SIGTERM');
    this.visible.push(visible);
    assert.equal(this.checkout.receivedPackets().length, 1);
    assert.equal(this.checkout.coverage('status').review_ids.length, 1);
  },
);
When(
  'the maintainer asks Safeword to finish the review in a fresh session',
  function (this: World) {
    // A new process receives only the ticket. It has no cursor, review IDs or stdin.
    const result = this.checkout.finishWithTrace();
    assert.equal(result.status, 0, result.text);
    this.visible.push(result.text);
  },
);
Then(
  'the maintainer sees how many files already have approval and how many still need it',
  function (this: World) {
    const resumed = this.visible[1] ?? '';
    const submission = resumed.indexOf('PROVIDER_SUBMISSION');
    assert.notEqual(submission, -1, resumed);
    assert.match(
      resumed.slice(0, submission),
      /64 files approved, 1 outstanding\nsource-65\.txt: uncovered\n/u,
    );
  },
);
Then(
  'the implementation can exit with all 65 files independently approved',
  function (this: World) {
    const status = this.checkout.coverage('status');
    assert.equal(status.status, 'complete');
    assert.equal(status.review_ids.length, 2);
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
    assert.equal(this.checkout.receivedPackets().length, 2);
    assert.equal(this.visible.length, 2);
    for (const output of this.visible) {
      assert.doesNotMatch(output, /choose files|supply review IDs|select a portion/iu);
    }
  },
);
