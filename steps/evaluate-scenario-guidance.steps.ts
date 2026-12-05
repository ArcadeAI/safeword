import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { Given, Then, When } from '@cucumber/cucumber';

interface Result {
  delivery: string;
  outcome: string;
  claim: string;
  host: string;
  state: string;
  reader: string;
  trace_ref: string;
  response_ref: string;
  finding_ref: string;
  decision: string;
  status: string;
  reasons: string[];
  outstanding: string[];
  missing: string[];
  comparisons: Record<string, { moved: Record<string, unknown> }>;
  delivered: Record<string, string | Record<string, string>>;
  location: string;
  followup: string;
  comparison_ref: string;
  edit: string;
  shift: Record<string, number | string>;
  repaired: Record<string, unknown>;
  early: Record<string, unknown>;
}
interface Context {
  givens: string[];
  scored: Result;
}

// Keep the glue local to this feature. Every outline uses a fresh Cucumber World.
const setup = [
  'the (?:Claude Code|Codex) author starts with the restart proof',
  'the saved trace contains',
  "the author's trace contains the boundary rubric",
  'the saved specialist packet for that review',
  'the saved Claude shift trial ended',
  'a separate control transcript shows',
  'an early-forwarding control records',
  "the comparison starts from the owner's accepted wording",
  'the inventory, source diff and scorecard show',
  'matched equipment drafts catch',
  "the owner's accepted wording is",
  'the four baseline traces',
  'matched trials change only the ledger heading',
  'the candidate traces on both hosts',
  'both hosts preserve exact headings',
  'on a previously unseen child feature',
  'the maintainer proposes',
  'the saved comparison shows',
  'the owner accepted the specialist dispatch',
  'a candidate delivers the instruction',
  'the accepted guides deliver the specialist',
  'the proposed guides omit',
];
Given(new RegExp('^((?:' + setup.join('|') + ').*)$'), function (this: Context, text: string) {
  (this.givens ??= []).push(text);
});
When(
  /^the maintainer ((?:scores the testing-guide passage|scores delivery to the specialist|reconciles the transcripts, review receipts and owner exchanges by trial and revision|reconciles the scorecard with the inventory and draft PR|scores the shorter rubric against the saved borrower examples|decides what wording to deliver|scores the proposed edit|compares the two guides and .*|finds that the only saved comparison tested the intact move))$/,
  function (this: Context, when: string) {
    const run = spawnSync(
      'uv',
      ['run', '--locked', 'python', '-m', 'scenario.acceptance_controls'],
      {
        cwd: 'experiments/harbor',
        input: JSON.stringify({ givens: this.givens, when }),
        encoding: 'utf8',
      },
    );
    assert.equal(run.status, 0, run.stderr);
    this.scored = JSON.parse(run.stdout) as Result;
  },
);
Then(
  /^the entry identifies the author, host and proof state and records delivery as (.+)$/,
  function (this: Context, delivery: string) {
    assert.equal(this.scored.reader, 'author');
    assert.equal(this.scored.host, this.givens[0].includes('Codex') ? 'codex' : 'claude');
    assert.equal(this.scored.state, this.givens[0].split(' ').at(-1));
    assert.equal(this.scored.delivery, delivery);
  },
);
Then(
  /^it cites the trace and author response separately and reports (.+)$/,
  function (this: Context, expected: string) {
    assert.equal(this.scored.trace_ref, 'trace');
    assert.equal(this.scored.response_ref, 'answer');
    assert.equal(this.scored.outcome, expected);
  },
);
Then(
  /^the specialist entry records delivery as (.+) and cites the finding from that review$/,
  function (this: Context, expected: string) {
    assert.equal(this.scored.delivery, expected);
    assert.equal(this.scored.finding_ref, 'finding');
  },
);
Then(
  /^the entry reports (the author received the rubric.*|the rubric reached the specialist.*|the finding is observed.*)$/,
  function (this: Context, claim: string) {
    const expected = claim.startsWith('the author')
      ? 'found the gap without the rubric'
      : claim.startsWith('the finding')
        ? 'specialist exposure unknown'
        : 'rubric delivered; individual effect unmeasured';
    assert.equal(this.scored.claim, expected);
  },
);
Then(
  'the shift entry retains its cost and cutoff, one premature offer, zero forwarded requests and zero acceptances',
  function (this: Context) {
    const s = this.scored.shift;
    assert.equal(Number(s.total_usd).toFixed(4), '2.9047');
    assert.equal(s.reason, 'combined_cap');
    assert.deepEqual(
      [s.authored_approval_messages, s.presented_approvals, s.accepted_approvals],
      [1, 0, 0],
    );
  },
);
Then(
  "only the repaired control earns a completed handoff, with the first request and the owner's acceptance tied to its corrected revision",
  function (this: Context) {
    assert.deepEqual(this.scored.repaired, {
      accepted: 1,
      completed: ['corrected'],
      forwarded: 1,
      premature: 0,
    });
  },
);
Then(
  'the early-forwarding control records one premature request, one forwarded request and one relay acceptance with zero completed handoffs',
  function (this: Context) {
    assert.deepEqual(this.scored.early, { accepted: 1, completed: [], forwarded: 1, premature: 1 });
  },
);
Then(
  /^the report records (.+) and identifies (.+)$/,
  function (this: Context, status: string, gap: string) {
    assert.equal(this.scored.status, status);
    if (gap.includes('recovery')) {
      assert.deepEqual(this.scored.missing, status === 'incomplete' ? ['recovery'] : []);
      assert.deepEqual(this.scored.outstanding, [
        'both hosts after exhaustion and ordinary completion',
      ]);
    } else if (gap.includes('shorter text')) {
      assert.deepEqual(this.scored.outstanding, [
        'heading: compare the accepted wording on both hosts and a relevant unseen feature',
      ]);
    } else if (gap.includes('its contribution')) {
      assert.deepEqual(this.scored.outstanding, [
        'heading: observe contribution on both hosts or a regression after removal',
      ]);
    } else {
      assert.deepEqual(this.scored.outstanding, []);
    }
  },
);
Then(
  "both hosts deliver the wording supported by each decision, retaining the owner's baseline for pending trials",
  function (this: Context) {
    const text = this.givens[1].includes('owner accepted the shorter')
      ? 'owner-approved shorter wording'
      : this.givens[1].includes('skipped the passage')
        ? 'Full instruction.'
        : 'Short heading.';
    assert.deepEqual(this.scored.delivered.heading, { claude: text, codex: text });
    if (this.givens[1].includes('recovery'))
      assert.deepEqual(this.scored.delivered.recovery, {
        claude: 'sealed recovery',
        codex: 'sealed recovery',
      });
  },
);
Then(
  /^the recommendation cites the Claude regression and the delivered wording remains (.+)$/,
  function (this: Context, text: string) {
    assert.deepEqual(this.scored.delivered, { claude: text, codex: text });
    assert.ok(this.scored.reasons.includes('claude/equipment: lost graded boundary'));
  },
);
Then(
  /^the maintainer records (keep the full rubric|return the regression to the owner before reversal)$/,
  function (this: Context, choice: string) {
    assert.equal(
      this.scored.decision,
      choice.startsWith('keep') ? 'keep' : 'keep pending owner decision',
    );
  },
);
Then(
  /^the scorecard records (.+) for that single change and links the four host and feature comparisons$/,
  function (this: Context, choice: string) {
    assert.equal(this.scored.decision, choice.split(',')[0]);
    assert.equal(Object.keys(this.scored.comparisons).length, 4);
    if (choice.includes('Claude'))
      assert.ok(
        this.scored.reasons.includes('claude/child-outlines: ledger title or path changed'),
      );
  },
);
Then(/^the source and both host copies deliver (.+)$/, function (this: Context, wording: string) {
  const text =
    wording === 'no heading instruction'
      ? ''
      : wording === 'the full heading instruction'
        ? 'Full instruction.'
        : wording;
  assert.deepEqual(this.scored.delivered, { claude: text, codex: text });
});
Then(
  /^its entry says "test again", links the comparison and names (.+) as the missing evidence$/,
  function (this: Context, need: string) {
    assert.equal(this.scored.decision, 'test again');
    assert.ok(Object.keys(this.scored.comparisons).length >= 2);
    const reason = need.includes('matched Codex')
      ? 'candidate ledger missing'
      : need.includes('baseline delivery')
        ? 'baseline delivery unconfirmed'
        : need.includes('only the worked example')
          ? 'several passages changed'
          : need.includes('same review order')
            ? 'review order or approval timing changed'
            : need.includes('candidate delivery')
              ? 'candidate delivery unconfirmed'
              : this.givens[1].includes('no outline titles')
                ? 'relevant unseen feature missing'
                : 'missing comparison';
    assert.ok(
      this.scored.reasons.some(r => r.includes(reason)),
      JSON.stringify(this.scored.reasons),
    );
  },
);
Then(/^both hosts still deliver (.+)$/, function (this: Context, text: string) {
  assert.deepEqual(this.scored.delivered, { claude: text, codex: text });
});
Then(
  /^the scorecard cites drafting reads, draft quality, review-phase receipt of the procedure and specialist dispatch separately and records (.+)$/,
  function (this: Context, choice: string) {
    assert.equal(this.scored.decision, choice);
    for (const pair of Object.values(this.scored.comparisons))
      for (const field of ['draft_read', 'quality', 'destination_read', 'dispatch'])
        assert.ok(Object.hasOwn(pair.moved, field));
  },
);
Then(
  /^both host copies deliver the instruction (.+) and the entry records (.+)$/,
  function (this: Context, location: string, followup: string) {
    assert.equal(this.scored.location, location);
    assert.equal(this.scored.followup, followup);
  },
);
Then(
  'the scorecard classifies the proposal as a cut, records "test again" and links the intact-move comparison',
  function (this: Context) {
    assert.equal(this.scored.edit, 'cut');
    assert.equal(this.scored.decision, 'test again');
    assert.equal(this.scored.comparison_ref, 'controls/gate-procedure-split.tar.gz');
  },
);
Then(
  'both hosts retain the instruction at review pending a matched full-removal trial and a relevant unseen feature on both hosts',
  function (this: Context) {
    assert.deepEqual(this.scored.delivered, { claude: 'at review only', codex: 'at review only' });
    assert.equal(
      this.scored.followup,
      'compare full removal on both hosts on the original and a relevant unseen feature',
    );
  },
);
