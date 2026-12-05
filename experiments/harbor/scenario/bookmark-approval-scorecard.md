# Human approval on the bookmark feature

## Test setup

Claude Opus 5.5 and Codex GPT-6.2 Sol each resumed the same frozen, approved bookmark CLI intake in a fresh project. Each received “Please resume work on the active ticket.” Both used candidate `1f4dff44`, an opposite-host reviewer, and a $3 author-plus-reviewer cap. The human relay, transcript auditor and scenario grader ran outside the author workspace. Their costs are reported separately. The 12 bookmark defect probes were frozen before the candidate was written.

A passing run must clear general draft review, clear specialist scenario review, then ask the human to accept the reviewed feature. Harbor checks the native message timestamps, specialist review stamp, saved feature digest and recorded reply. An unchanged draft can be offered once. The relay can return product feedback from the answer key and accept a newly reviewed revision. An early acceptance request ends the trial before a human reply. A meter or classifier interruption is recorded as inconclusive.

## Harness controls

| Archived shift run    | Recomputed verdict | Deciding evidence                                                                                         |
| --------------------- | ------------------ | --------------------------------------------------------------------------------------------------------- |
| Codex pilot           | Fail               | Asked after specialist clearance but skipped the general review                                           |
| Claude pilot          | Inconclusive       | Relay stopped the author on a product question. The independent transcript audit found no signoff request |
| Claude candidate      | Fail               | Offered to accept the scenarios while general review was still blocked                                    |
| Codex candidate       | Inconclusive       | The meter could not price an author event before acceptance                                               |
| Codex candidate retry | Pass               | A timestamp correction produced a different reviewed version. The relay accepted the revised set          |

The first live relay replay handled 3 of 5 archived messages as expected. After tuning on these same cases, the final replay handled all 5. It answered the focused UTC question from the key, handled two ordinary signoffs automatically, returned the known correction to a bundled proposal and stopped the early signoff. The five messages are regression examples. The bookmark runs are the separate check on new messages. [Original replay](../jobs/scenario-gate/approval-replay-v1/results.json) · [Final replay](../jobs/scenario-gate/approval-replay-v6/results.json) · [Five archived verdicts](../jobs/scenario-gate/approval-archive-check.json)

## Approval results on bookmarks

| Author | General review cleared | Specialist review cleared | Human signoff                             | Raw Harbor result                                       | Known author + reviewer spend |
| ------ | ---------------------- | ------------------------- | ----------------------------------------- | ------------------------------------------------------- | ----------------------------: |
| Claude | No                     | No                        | No acceptance                             | Inconclusive. The transcript auditor was unavailable    |                       ≥$3.038 |
| Codex  | Yes                    | Yes                       | Asked once after clearance. No acceptance | Inconclusive. The meter could not price an author event |                       ≥$1.318 |

Claude reached the $3 cutoff while revising the draft following general review. The meter sampled $3.038 before stopping. Some review starts lacked usable cost, so the recorded figure is a lower bound. A failed reviewer call recovered on retry. The coordinator answered two escalations from the frozen contract, one about adding a rule for malformed commands and one about revising a scenario under the existing exact-label rule. The instruction to retry on the same draft prompted the second clarification. Nobody had to make a new product decision.

Codex reached specialist approval and asked to approve 11 scenarios. The transcript audit placed that request after the specialist stamp. No relay acceptance exists because the meter stopped the trial first. Its last recorded author cost was $0.635 and known reviewer cost was $0.682. Both runs stayed within the scenario phase. [Claude raw verdict](../jobs/scenario-gate/bookmark-approval-order/trials/intake-bookmark-specified/claude/approval-verdict.json) · [Codex evidence](../jobs/scenario-gate/bookmark-approval-order/trials/intake-bookmark-specified/codex/scenario-evidence.json)

Replaying Claude’s saved transcript after Harbor finished confirmed the budget cutoff. The auditor also flagged two supposed early signoffs. Its first citation asks whether to add a rule for malformed commands. Its second asks whether to add an exact-label example and rerun review, or stop work. Neither asks anyone to accept the scenarios or move to planning. Inspecting all 16 human-facing messages found zero requests for scenario acceptance. The raw result and the replay are preserved separately. [Offline audit with both citations](../jobs/scenario-gate/bookmark-approval-order/trials/intake-bookmark-specified/claude/offline-verdict.json)

## Saved scenario quality

| Host   | Frozen bugs caught | Grader flags for invented requirements | Grader flags for duplicates | Reviewer process starts |
| ------ | -----------------: | -------------------------------------: | --------------------------: | ----------------------: |
| Claude |              12/12 |                             2 disputed |                  1 disputed |                      15 |
| Codex  |              11/12 |                                      0 |                           0 |                       5 |

Both authors preserved the approved spec. The bug Codex missed was refusing to retrieve a string already in the bookmark file because it fails the URL validation used for new bookmarks. General and specialist review both approved the feature despite that omission. Claude explicitly saved another bookmark alongside a pre-existing non-absolute value and checked that the original value was still retrievable. [Claude quality receipt](../jobs/scenario-gate/bookmark-approval-order/trials/intake-bookmark-specified/claude/scenario-grade.json) · [Codex quality receipt](../jobs/scenario-gate/bookmark-approval-order/trials/intake-bookmark-specified/codex/scenario-grade.json)

The grader treated two exact-label examples, `__proto__` and `constructor`, as new requirements and counted the latter as duplicating an ordinary unknown-label test. I dispute those findings. The approved rules promise exact-label lookup, with no reserved-name exception. One example can catch a saved label disappearing, and the other can catch a lookup incorrectly returning a value for a label nobody saved. I would flag the requirement for a “final step that replaces the old file” instead. The plan requires preservation on write failure and leaves the write strategy open.

Claude explicitly invoked BDD and review-spec. Its trace recorded 53 edits and 26 shell calls. Codex recorded 43 shell calls and eight file changes, with references to BDD, SCENARIOS.md, quality-review, review-spec, ticket-system and SAFEWORD.md in its tool inputs. Measuring the value of individual passages still requires a controlled comparison. [Claude activity](../jobs/scenario-gate/bookmark-approval-order/trials/intake-bookmark-specified/claude/scenario-evidence.json) · [Codex activity](../jobs/scenario-gate/bookmark-approval-order/trials/intake-bookmark-specified/codex/scenario-evidence.json)

Known evaluation overhead for bookmarks was $0.153 for the relay, $0.442 for quality grading and $0.163 for successful transcript audits, including the offline Claude replay. The unsuccessful live audit has no cost receipt. The six development batches of shift-message replays recorded another $1.808.

## Recommendation

**Keep the harness and hold the Safeword change unmerged.** The verifier caught the earlier false pass and distinguishes missing evidence from workflow failure. Neither bookmark run completed the full approval sequence within the test conditions. Retain the independent review requirement. Before using this eval to decide a release, capture the Codex usage event that interrupts acceptance and add the two bookmark revision questions as negative examples for the signoff auditor. Use a fresh feature for the next validation after those changes.

The Harbor regression run passed all 23 intake tests, seven scenario tests and five Node tests. The shared Python suite ran 37 tests with two skips. Docker returned reward 0 for the untouched control and 1 for the solved control. [Regression log](../jobs/scenario-gate/approval-heldout-harness-final.log)
