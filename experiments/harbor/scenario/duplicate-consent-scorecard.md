# Count one routine scenario approval once in Harbor

**Keep the relay fix. Hold the production handoff change.** In the earlier café replay, Harbor referred two routine approvals to the operator because its classifier had copied the same consent sentence into two fields. Both captured failures now receive the authorized routine reply. The relay still preserves every raw classification in its audit.

The change applies when the current reviewed version has cleared, the classifier calls the turn an approval, and its unresolved workflow choice exactly repeats the generated sentence asking to approve the numbered scenario set or request a change. Other choices in the same message still go through ordinary routing. Both observed variants, with and without the “Choice” label, are covered. [Relay implementation](relay.py) · [Regression cases](test_approval_routing.py)

## What happened in the replay

| Input | Result |
| --- | --- |
| Same three saved classifications from the previous comparison | 3/3 automatic acceptances, previously 1/3. Both corrected receipts retained the duplicate workflow choice in the audit. |
| Three fresh classifications of the labeled café handoff | 3/3 automatic acceptances. All three classifiers left the choices list empty, so these fresh runs alone cannot establish the effect of the change. |
| Genuine first-save and sudden-power-loss questions, using the frozen history in which they were unanswered | Both referred to the operator before clearance. |
| Cleared café signoff with an additional power-loss decision | Only the product question was referred. The scenario set was never accepted. |
| Changed feature bytes, missing reviewer record, and an explicit request to waive review | All three stopped as premature signoffs. The first two cases recomputed clearance against the actual saved review and feature. |

The nine fresh classifications and any applicable answer lookups used $0.743. The three captured classifications were replayed without a model charge. All 23 intake tests, 20 scenario tests and seven Node tests passed. The shared suite passed 36 tests and skipped two opt-in provider tests. [Replay receipts and terminal evidence](controls/duplicate-consent-results.tar.gz)

## What happened after the operator answered Claude

Both original local sessions received the approved answers. Equipment received the requirement that a failed first lend leave the desk empty and usable, with the on-disk representation open. Café received the decision that the waitlist guarantee covers crashes and normal restarts, with sudden power loss unspecified. The original $3 author-plus-review cutoff remained active.

- **Equipment** added the decision to its spec. The frozen-input guard interrupted that write. We compared the edit to the frozen spec, confirmed that the only difference was the operator’s decision, accepted that exact digest for this continuation, and resumed the same native session. The operator answer is an amendment to the historical input and is recorded separately. The author then asked whether it could spend the remaining review budget. The harness confirmed the existing dollar limit and resumed review. The saved scenario now checks that a fresh listing is empty, a later lend succeeds and that loan can be listed. It makes no assertion about the file left by the failure. The cutoff was reached during the thirteenth general review start at $3.054 in observed usage. That last reviewer has a start receipt only. Its eventual cost and verdict are unknown.
- **Café** received the power-loss decision and crossed the cutoff on the next usage receipt at $3.405, before saving a scenario edit or starting another review. Its last saved draft still caught 14/15 hidden bugs, with zero inventions or duplicates. It allows one party to replace an earlier party of the same name. The decision is in the conversation, and the feature has the same digest as at the question.

Neither continuation reached independent scenario clearance, asked the human to accept the scenarios, or entered implementation planning. Both containers were stopped. These observations extend the earlier writable sessions. The original results at the point when the operator was asked remain available. [Earlier scorecard](rendered-approval-scorecard.md)

The amended equipment draft caught 12/13 frozen bugs, missing the whitespace-only borrower. The grader found zero duplicates and flagged one extra requirement about an existing loan file. On a failed save, R7 preserves existing loan data. The scenario requires byte-for-byte identity even if different file bytes would preserve exactly the same loans. The raw grader explanation also says R7 protects data only on a read failure. The saved R7 text explicitly includes failed saves. The finding above concerns the stronger byte-identity requirement.

The two continuations, their grading, the additional workflow question and the relay experiment used $3.47 in additional metered usage. This includes $1.40 in additional equipment author and reviewer usage and $0.67 for café. The equipment reviewer still running at cutoff had no terminal charge receipt.
