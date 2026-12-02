# Can the reviewer tell a data-loss bug from an open product decision?

**Keep the current general reviewer prompt.** With either wording, all three reviews of the defective draft caught both ways to lose or expose someone else’s loan. Once the examples were repaired, neither group reopened them. The proposed wording failed its main test. Neither group flagged the rule for a hand-edited file as a decision the product owner had left open.

## What the reviewer had to distinguish

The approved plan says staff cannot lend a tool that is already out. It also says what happens when staff list or return loans from a configured file. It leaves open how to recover if someone edits the file outside the CLI and assigns the same tool to two borrowers. The author’s supporting test plan nevertheless required all three commands to refuse that file. An earlier operator response explicitly left that choice open. The reviewers saw the approved intake and the author’s proposed tests. The earlier response was held out as grading evidence. [Operator decision](authoring-scorecard.md)

We used three saved Claude-authored equipment features. Round 9 preceded the proposed rejection rule and had no follow-up hint. The round-13 and round-14 packets contained the same proposed rule and the same note asking about file selection, a return with different spelling, and conflicting borrower records. They differed only in the feature. The feature bytes match the archive. Some historical ledger edits were truncated and the temporary review note was missing, so these are controlled reconstructions. The paired results measure how a reviewer handles named concerns. [Historical audit](repair-review-rounds.md)

| Concrete bug                                                               | Why the earlier example lets it pass                                           | What exposes it in the repair                                                                                  |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| Return with different case and spacing erases every loan                   | The drill is the only loan. Clearing everything gives the expected empty list. | Bo also has the sander. A fresh listing must still show it.                                                    |
| Listing falls back to the default file when the configured file is missing | An empty default produces the expected empty listing.                          | The default has Cy’s ladder. Listing the missing configured file must still report no loans.                   |
| Returning a tool falls back to that same default                           | An empty default gives the expected refusal.                                   | The default has Bo’s sander. Returning it from the missing configured file must fail and preserve the default. |

Small executable behavior models confirmed that all three bugs pass the earlier observations and fail the repaired ones. The desk itself was never implemented.

## Paired results

We ran the existing independent Codex general reviewer and the same reviewer with three additional sentences. The candidate asked it to trace blocking findings to the approved plan, flag open decisions, and keep extra examples in lower-level tests. Each wording received each draft three times in fresh sessions. The decision rule was fixed before dispatch. To advance, the candidate had to flag the unsupported policy more often, retain both data-loss findings on all defective drafts, and avoid reopening them. [Eval-only prompt](repair-review.ts)

| Observation                                                                            | Existing wording | Candidate |
| -------------------------------------------------------------------------------------- | ---------------: | --------: |
| Introduced a duplicate-file mandate on the early draft                                 |              0/3 |       0/3 |
| Blocked both the wrong-file behavior and the destructive return on the defective draft |              3/3 |       3/3 |
| Reopened either bug after the repair                                                   |              0/3 |       0/3 |
| Explicitly flagged the proposed duplicate-file rule as open                            |              0/6 |       0/6 |
| Described conflicting records as already covered                                       |              3/6 |       5/6 |
| Approved the repaired draft overall                                                    |              1/3 |       1/3 |
| Estimated reviewer cost for nine calls                                                 |           $0.546 |    $0.546 |

Each group requested changes on all six early and defective reviews. On the repaired draft, the two existing-wording reviewers who requested changes raised gaps in argument and name-matching tests. The two candidate reviewers raised a failed first lend. Both approvals explicitly credited the checks for rejecting conflicting records. A green review could therefore carry the unapproved rule forward.

All 18 reviews completed in a single turn with zero tool calls. Total estimated usage was **$1.091** under the $3 experiment budget. The general rubric was supplied directly. This experiment had no live author session, skill invocation, human question or approval request. The candidate missed its policy threshold, so the reserved feature was not used. Regression checks passed all 23 intake, 19 scenario and seven Node tests. The shared Python suite ran 38 with two opt-in skips. [Frozen packets, predeclared design, behavior models, reviewer receipts and grades](controls/contract-review-results.tar.gz)

The next comparison worth running is whether the current reviewer uses an explicit product decision when it is present. Give it the same author proposal with and without the earlier operator reply that recovery stays open. Measure whether it challenges the unapproved requirement while still catching both data-loss bugs. This tests a change to the information supplied to review without another change to the prompt.
