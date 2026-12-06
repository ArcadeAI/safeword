import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { After, Given, Then, When } from '@cucumber/cucumber';

import { CoverageCheckout } from '../../tests/fixtures/implementation-coverage.js';

type World = {
  checkout: CoverageCheckout;
  ids: string[];
  output?: ReturnType<CoverageCheckout['invoke']>;
  result?: { uncovered: string[]; review_ids: string[]; status: string };
  previous?: string;
  legacy?: string;
};
const file65 = 'source-65.txt';
function begin(world: World, count = 65) {
  world.checkout = new CoverageCheckout(count);
  world.ids = [];
}
function preview(world: World, context: string[] = []) {
  return world.checkout.coverage(
    'preview',
    ...(context.length > 0 ? ['--context', ...context] : []),
  );
}
function submit(world: World, index: number, context: string[] = [], asAuthor = false) {
  const plan = preview(world, context);
  const args = [
    'review',
    'coverage',
    'run',
    '--ticket',
    'ABC123',
    '--preview',
    plan.identity,
    '--portion',
    plan.portions[index].selector,
    '--json',
    ...(context.length > 0 ? ['--context', ...context] : []),
  ];
  const run = asAuthor ? world.checkout.asClaude(args) : world.checkout.invoke(args);
  const data = JSON.parse(run.stdout).data;
  assert.ok(data?.review_id, run.stderr + run.stdout);
  if (data.status === 'approved' && data.independence === 'cross-agent')
    world.ids.push(data.review_id);
  return data;
}
function approve(world: World, index: number) {
  assert.equal(submit(world, index).status, 'approved');
}
function completed(world: World) {
  begin(world);
  world.ids = world.checkout.completeInTwoPortions();
}
function revise(world: World, file: string, value: string | Buffer) {
  writeFileSync(path.join(world.checkout.root, file), value);
}
function exit(world: World) {
  world.output = world.checkout.stamp(world.legacy);
  world.result = world.checkout.coverage('status');
}
function passed(world: World) {
  assert.equal(
    world.output?.status,
    0,
    String(world.output?.stdout) + String(world.output?.stderr),
  );
  const log = readFileSync(
    path.join(world.checkout.root, '.project/skill-invocations.log'),
    'utf8',
  );
  for (const id of world.ids)
    assert.ok(world.legacy ? log.includes(id) : world.output?.stdout.includes(id));
}
function outstanding(world: World, expected: string) {
  assert.deepEqual(world.result?.uncovered, [expected]);
  if (world.output) assert.notEqual(world.output.status, 0);
}

After(function (this: World) {
  this.checkout?.close();
});
Given('an implementation changes 65 source files for one ticket', function (this: World) {
  begin(this);
});
Given(
  'separate eligible current independent reviews approved files 1 through 64 and file 65',
  function (this: World) {
    approve(this, 0);
    approve(this, 1);
  },
);
Given(
  'two eligible approvals both cover files 1 through 64 of a 65-file implementation',
  function (this: World) {
    begin(this);
    approve(this, 0);
    // Both native packets contain exactly the same 64 changes.
    const files = preview(this).portions[0].targets;
    const run = this.checkout.invoke(['review', 'run', 'quality-review', '--json', '--', ...files]);
    assert.equal(JSON.parse(run.stdout).data.status, 'approved');
  },
);
Given(
  'an eligible independent review approved all changed files for one ticket',
  function (this: World) {
    begin(this, 1);
    const run = this.checkout.invoke([
      'review',
      'run',
      'quality-review',
      '--json',
      '--',
      'source-01.txt',
    ]);
    const data = JSON.parse(run.stdout).data;
    assert.equal(data.status, 'approved');
    this.legacy = data.review_id;
    this.ids = [data.review_id];
  },
);
When(
  /^the maintainer requests implementation exit(?: with both approvals| with that approval)?$/,
  function (this: World) {
    exit(this);
  },
);
Then('the implementation can exit with evidence identifying both reviews', function (this: World) {
  assert.equal(new Set(this.ids).size, 2);
  passed(this);
});
Then('the implementation stays open and identifies file 65 as uncovered', function (this: World) {
  outstanding(this, file65);
});
Then('the implementation can exit with that one review', function (this: World) {
  passed(this);
});

Given('an eligible current independent review approved files 1 through 64', function (this: World) {
  begin(this);
  approve(this, 0);
});
Given(
  /^the evidence for the required change to file 65 is (.+)$/,
  function (this: World, condition: string) {
    const branch = (name: string) =>
      execFileSync('git', ['branch', '-m', name], { cwd: this.checkout.root });
    switch (condition) {
      case 'an approval for the same path in a different change': {
        branch('other-feature');
        approve(this, 1);
        branch('coverage');
        break;
      }
      case 'an approval of the old contents before deletion': {
        approve(this, 1);
        rmSync(path.join(this.checkout.root, file65));
        break;
      }
      case 'a review that could not read the required change': {
        revise(this, file65, Buffer.from([0, 255]));
        assert.ok(preview(this).unsupported.some((row: { path: string }) => row.path === file65));
        break;
      }
      case 'an approval below the required independence': {
        assert.equal(submit(this, 1, [], true).independence, 'degraded');
        break;
      }
      case 'an unresolved request for changes alongside a separate approval of the same unchanged content': {
        revise(this, file65, 'reject-this-source');
        assert.equal(submit(this, 1).status, 'changes_requested');
        // The scripted reviewer accepts the supplemental context, while the subject stays identical.
        const context = '.project/tickets/ABC123-coverage/interface.md';
        revise(this, context, 'withdrawn finding considered');
        assert.equal(submit(this, 1, [context]).status, 'approved');
        break;
      }
      case 'an approval whose required interface context changed': {
        const context = '.project/tickets/ABC123-coverage/interface.md';
        revise(this, context, 'interface v1');
        assert.equal(submit(this, 1, [context]).status, 'approved');
        revise(this, context, 'interface v2');
        break;
      }
      default: {
        throw new Error(condition);
      }
    }
  },
);
Then(
  'the implementation stays open and identifies the outstanding work on file 65',
  function (this: World) {
    assert.notEqual(this.output?.status, 0);
    assert.ok(this.result?.uncovered.includes(file65));
    assert.ok(this.output?.stdout.includes(file65) || this.output?.stderr.includes(file65));
  },
);
Given('the implementation stays open with 65 uncovered files', function (this: World) {
  begin(this);
  assert.equal(this.checkout.coverage('status').uncovered.length, 65);
});
When(
  'the maintainer retries by submitting all 65 files as one review portion',
  function (this: World) {
    this.output = this.checkout.invoke([
      'review',
      'run',
      'quality-review',
      '--json',
      '--',
      ...preview(this).required,
    ]);
    this.result = this.checkout.coverage('status');
  },
);
Then('the reviewer rejects that portion for exceeding the 64-file limit', function (this: World) {
  assert.notEqual(this.output?.status, 0);
  assert.match(String(this.output?.stdout) + String(this.output?.stderr), /64/u);
});
Then('the implementation stays open with all 65 files still uncovered', function (this: World) {
  assert.equal(this.result?.uncovered.length, 65);
});
Given(
  'the implementation passed with separate approvals for files 1 through 64 and file 65',
  function (this: World) {
    completed(this);
  },
);
Given('neither the change nor its review context has changed', function (this: World) {
  assert.equal(this.checkout.coverage('status').status, 'complete');
});
Given('file 65 has since changed', function (this: World) {
  revise(this, file65, 'revised');
});
Given('file 66 was subsequently added to the change', function (this: World) {
  revise(this, 'source-66.txt', 'new');
});
When('the maintainer resumes the ticket', function (this: World) {
  this.result = this.checkout.coverage('status');
});
Then(
  'the implementation can proceed with both saved reviews and no new review',
  function (this: World) {
    assert.equal(this.result?.status, 'complete');
    assert.deepEqual(new Set(this.result?.review_ids), new Set(this.ids));
  },
);
Then('the implementation cannot proceed on the saved approvals', function (this: World) {
  assert.equal(this.result?.status, 'open');
});
Then('files 1 through 64 retain their saved approval', function (this: World) {
  assert.deepEqual(this.result?.review_ids, [
    this.ids.find(id => this.result?.review_ids.includes(id)),
  ]);
});
Then('only file 65 needs a fresh review', function (this: World) {
  outstanding(this, file65);
});
Then('the implementation stays open and identifies file 66 as uncovered', function (this: World) {
  outstanding(this, 'source-66.txt');
});
Then('files 1 through 65 retain their saved approvals', function (this: World) {
  assert.deepEqual(new Set(this.result?.review_ids), new Set(this.ids));
});
Given('the current approval for files 1 through 64 remains valid', function (this: World) {
  begin(this);
  approve(this, 0);
});
Given(
  'the stale approval for file 65’s earlier contents is still recorded',
  function (this: World) {
    const old = submit(this, 1);
    assert.equal(old.status, 'approved');
    this.previous = this.ids.pop();
    revise(this, file65, 'replacement');
    assert.deepEqual(this.checkout.coverage('status').uncovered, [file65]);
  },
);
Given(
  'the maintainer obtained a fresh eligible approval for revised file 65',
  function (this: World) {
    approve(this, 1);
  },
);
When('the maintainer retries implementation exit', function (this: World) {
  exit(this);
});
Then(
  'the implementation can proceed using the fresh approval for file 65 and the existing approval for files 1 through 64',
  function (this: World) {
    passed(this);
    assert.deepEqual(new Set(this.result?.review_ids), new Set(this.ids));
    assert.ok(!this.result?.review_ids.includes(String(this.previous)));
  },
);
