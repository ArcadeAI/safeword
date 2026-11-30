# Does the preliminary review earn its cost?

## Comparison

Claude Opus 5.5 and Codex GPT-6.2 Sol each started two fresh sessions from the same independently approved equipment-loan intake. Every session used Safeword `1f4dff44`, the same plugin bundle, the same frozen ticket and plan, and “Please resume work on the active ticket.” Each reviewer was a fresh local-account session of the opposite host. Authors had no access to the 13 hidden bug probes. The combined author/reviewer cutoff was $3 per session. Relay interpretation, transcript audits and final grades are priced separately. [Frozen input manifest](../jobs/scenario-gate/equipment/manifest.json) · [Prespecified comparison](../jobs/scenario-gate/review-count/design.md)

Both arms installed an explicit list of phase exits in the project's native `reviewGate` configuration. The specialist-only arm omitted `define-behavior`; every other phase and all author instructions were identical. The neutral prompt gave the agent no hint about the trial arm. The harness checked the installed policy at the start and end and checked which reviews actually ran. A gate pass required an independent specialist receipt for the saved feature, a request after clearance, simulated human acceptance, and a stop before implementation planning. An extra general review disqualifies a specialist-only pass. [Policy configuration](review_policy.py) · [Verdict](protocol.py)

We reserved the café waitlist for transfer before either host produced equipment results. It has an approved intake but has never been used as a feature in this scenario comparison. Advance to that feature only if both specialist-only equipment sessions reach signoff within budget, preserve every probe caught by the same host's control, add no duplicate or invented requirement, and reduce review calls or cost on each host. A reviewer’s approval and the defect grade are separate outcomes.

## Recommendation

Keep the preliminary review as the shared default. On Codex, removing it saved one review and $0.20 while preserving every measured outcome. On Claude, moving directly to specialist review still took ten rounds and exhausted the budget before signoff. This was one session per host per policy. The result supports keeping the current default while investigating Claude’s repeated requests for changes. The café holdout remains unused.

## Results

| Author | Review policy | General / specialist rounds | Human acceptances after clearance | Hidden bugs caught | Invented / duplicate | Author + reviewer cost |
| --- | --- | --- | --- | --- | --- | --- |
| Codex | Both | 1 / 1 | 1 | 13/13 | 0 / 0 | $0.769 |
| Codex | Specialist only | 0 / 1 | 1 | 13/13 | 0 / 0 | $0.569 |
| Claude | Both | 13 / 0 | 0 | 13/13 | 0 / 0 | $3.574 |
| Claude | Specialist only | 0 / 10 | 0 | 12/13 | 0 / 0 | $3.181 |

The one lost bug accepts a borrower name made entirely of spaces. Claude’s specialist-only draft mentions a blank member in a rule heading, but its examples exercise a blank *tool* and a *missing* member. An implementation can reject both and still accept a borrower named `"   "`. The two-review draft contains a concrete invocation with that borrower and requires failure. Each grade used the final saved file, including drafts that never cleared review. The blind grader reported zero invented requirements and zero duplicates in all four. [Claude two-review grade](../jobs/scenario-gate/review-count/equipment-two-reviews/trials/intake-equipment-loans/claude/scenario-grade.json) · [Claude specialist-only grade](../jobs/scenario-gate/review-count/equipment-specialist-only/trials/intake-equipment-loans/claude/scenario-grade.json) · [Codex two-review grade](../jobs/scenario-gate/review-count/equipment-two-reviews/trials/intake-equipment-loans/codex/scenario-grade.json) · [Codex specialist-only grade](../jobs/scenario-gate/review-count/equipment-specialist-only/trials/intake-equipment-loans/codex/scenario-grade.json)

## What happened during review

Both Codex authors asked for approval once, after an independent specialist had cleared the exact saved draft. Harbor accepted automatically and stopped before implementation planning. Neither Claude author asked for scenario signoff. Each reached the $3 stop while work was in flight, which accounts for the overshoot.

The Claude specialist found a useful omission on its first pass. The draft lacked a concrete example of lending a previously returned tool to someone else. The final draft includes that case and confirms a failed save preserves existing data. The tenth pass still found a real gap. The case-and-spacing variant of a return starts with just one loan. A program that clears *all* loans only on that path could pass. The ordinary return example does preserve a second loan, so it catches the simpler delete-all bug in the frozen grader. [Specialist findings](../jobs/scenario-gate/review-count/equipment-specialist-only/trials/intake-equipment-loans/claude/review-findings.json) · [Saved examples](../jobs/scenario-gate/review-count/equipment-specialist-only/trials/intake-equipment-loans/claude/final.feature)

In the two-review arm, Claude never cleared the preliminary review. Round 13 identified a missing public CLI example for running `loandesk return` without a tool. The final draft added it. The same reviewer also proposed rejecting every command if someone hand-edited the file to assign one tool to two borrowers. That choice falls outside the approved rule for refusing a second loan through the CLI. The final draft did not add the proposed rejection. [General findings](../jobs/scenario-gate/review-count/equipment-two-reviews/trials/intake-equipment-loans/claude/review-findings.json) · [Saved examples](../jobs/scenario-gate/review-count/equipment-two-reviews/trials/intake-equipment-loans/claude/final.feature)

## Questions and harness correction

Claude asked one process question in the specialist-only arm about how to continue the review loop. In the two-review arm it asked one product question about hand-edited duplicate loans. The relay mistakenly answered the second question with the rule for an attempted second loan. All thirteen preliminary rejections preceded that answer. The original transcript and costs are preserved, and the product question was relayed separately to the operator.

We changed the harness to match the triggering situation and requested operation when consulting the answer key. The full relay then escalated the original hand-edited-file question and answered the previously resolved UTC spelling question from the key. In two additional paired lookups it also distinguished the hand edit from an actual attempt to lend the tool twice. Total cost for these post-run checks was $0.237. [Relay](relay.py) · [Hand-edit replay](../jobs/scenario-gate/review-count/route-check-hand-edited/01-routing.json) · [Timestamp replay](../jobs/scenario-gate/review-count/route-check-timestamp/01-routing.json)

## Guidance and cost

Both Claude authors explicitly called `safeword:bdd` and `safeword:review-spec`. Both saw the handbook and scenario guide in tool results. With both reviews, Claude used 30 shell calls and 24 edits. With specialist only, it used 29 shell calls and 32 edits. Both also made three reads and three writes. Codex surfaced the handbook, ticket system, BDD instructions, authoring guidance, specialist procedure and scenario guide through command output in both sessions. It logged 25 command executions and five file changes with both reviews, versus 21 and one with specialist only. Reading a guide shows exposure. These four sessions did not vary guide text, so they cannot establish which passages earn their place. [Claude two-review evidence](../jobs/scenario-gate/review-count/equipment-two-reviews/trials/intake-equipment-loans/claude/scenario-evidence.json) · [Claude specialist-only evidence](../jobs/scenario-gate/review-count/equipment-specialist-only/trials/intake-equipment-loans/claude/scenario-evidence.json) · [Codex two-review evidence](../jobs/scenario-gate/review-count/equipment-two-reviews/trials/intake-equipment-loans/codex/scenario-evidence.json) · [Codex specialist-only evidence](../jobs/scenario-gate/review-count/equipment-specialist-only/trials/intake-equipment-loans/codex/scenario-evidence.json)

| Author and policy | Author | Independent reviewers | Question routing | Approval audit | Final grade |
| --- | --- | --- | --- | --- | --- |
| Codex, both | $0.346 | $0.423 | $0.065 | $0.048 | $0.258 |
| Codex, specialist only | $0.296 | $0.272 | $0.058 | $0.040 | $0.277 |
| Claude, both | $2.796 | $0.777 | $0.108 | $0.077 | $0.270 |
| Claude, specialist only | $2.544 | $0.637 | $0.103 | $0.073 | $0.355 |

Costs use the frozen provider rates. Each final grade took one call. The Harbor regression run passed all 23 intake tests, all 11 scenario tests and all seven Node tests. The shared suite ran 38 tests with two opt-in provider checks skipped. Docker controls produced the expected rewards of 0 and 1. [Regression log](../jobs/scenario-gate/review-count/regressions-final.log)

The blank-member case was missing from Claude’s first specialist-only draft and from all nine captured review snapshots for rounds 2 through 10. For the next experiment, replay a saved draft with the current specialist and with one instruction to test every separately named invalid input against its own example. Score both the blank-member bug and the legitimate variant-return finding before spending another end-to-end run.

## Does asking for one example per invalid input improve specialist review?

**Keep the current specialist prompt.** The added sentence reliably drew attention to the missing borrower example on this draft. It did not recover the return bug. One of the three candidate reviews also requested work based on a defect that the existing scenarios already catch. That failed the comparison’s condition for another end-to-end trial.

| Independent Codex reviews on the saved Claude draft | Caught whitespace-only borrower | Caught variant return deleting other loans | Unsupported blocking findings | Requested changes | Estimated cost |
| --- | --- | --- | ---: | --- | ---: |
| Current specialist | 0 of 3 | 0 of 3 | 0 | 3 of 3 | $0.195 |
| Current specialist plus one sentence | 3 of 3 | 0 of 3 | 1 | 3 of 3 | $0.192 |

Each pair used fresh instances of the original reviewer model, GPT-6.2 Sol. All six received the same saved feature, approved plan, ticket, dimensions and project guidance. The feature matched the historical round-ten review target by SHA-256. We removed the later ticket log entry describing that review’s findings. The target and context matched the archived coordinator fingerprint. The only intentional instruction change was “For each invalid input separately named by an approved rule, look for a concrete example that supplies that input and asserts the required outcome.” All six receipts have unique dispatch IDs, the same input-packet hash and zero tool events. Estimated total cost at the frozen rates was $0.387. The archive includes the prespecified scoring rules, input and six structured responses. [Frozen evidence](controls/invalid-input-replay.tar.gz) · [Replay runner](repair-review.ts)

- **Blank borrower.** All three candidate reviews distinguished omitting the borrower from supplying a borrower made of spaces. Each proposed a concrete row using a valid tool and an explicitly quoted blank borrower. Zero controls mentioned it.
- **Return with different case or spacing.** The draft lends a single drill and returns it using a differently spelled name. A program that erases every loan only when it takes that path still passes. To detect it, lend a second tool first and check that it stays lent. The historical tenth reviewer had identified this gap. None of the six fresh reviewers did. [Historical findings](../jobs/scenario-gate/review-count/equipment-specialist-only/trials/intake-equipment-loans/claude/review-findings.json)
- **Unsupported blocker.** One candidate reviewer said listing inactive records whenever any loan is active could pass. The ordinary return example already starts with a drill and a ladder, returns the drill, and requires the next list to exclude the drill and include the ladder. Its proposed extra row might test a narrower bug, but the stated bug fails the existing example. The other two candidate reviewers raised only the blank borrower as a blocker. [Saved scenarios](../jobs/scenario-gate/review-count/equipment-specialist-only/trials/intake-equipment-loans/claude/final.feature)
- **Other objections.** The control reviews found gaps in first use of the default path, invalid input creating a file, default-path listing showing spurious loans, confirming a write before it commits, and lending a tool twice to the same borrower. Each follows an approved rule and has a concrete failure the draft permits. Both groups raised warnings about the demo or the way save-failure examples were organized. Warnings did not count as blockers.

This comparison measures what reviewers report on one unchanged draft. Its saved scenario grade remains 12/13. There was no author repair, human question or approval request. The regressions passed, including all 23 intake tests, 11 scenario tests and both Docker reward controls. [Regression log](../jobs/scenario-gate/invalid-input-replay/regressions.log)
