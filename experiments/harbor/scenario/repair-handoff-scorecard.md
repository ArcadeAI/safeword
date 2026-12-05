# Can the specialist tell whether a reported bug was fixed?

**Keep the current follow-up review workflow.** Giving the reviewer its earlier finding made it explain when the author had fixed the bug. It did not improve detection of the incomplete fix. Both groups caught that defect three times out of three. The prespecified condition for a live author trial was an increase in detection, so we stopped after the replay.

| What the reviewer reported                                       | Fresh review | Review with previous finding |
| ---------------------------------------------------------------- | -----------: | ---------------------------: |
| Identified how the incomplete fix still loses Ben’s ladder       |          3/3 |                          3/3 |
| Incorrectly reopened that specific defect on the complete fix    |          0/3 |                          0/3 |
| Explicitly explained why the complete fix catches the defect     |          0/3 |                          3/3 |
| Independently found the missing whitespace-only borrower example |          0/6 |                          0/6 |
| Requested further changes to the draft overall                   |          6/6 |                          6/6 |
| Other blocking findings, counted across runs                     |            9 |                            4 |
| Estimated reviewer cost at the frozen rates                      |       $0.416 |                       $0.410 |

The fresh reviewers said nothing about the repaired defect on the complete draft. All three reviewers who received the earlier finding explained that deleting both loans would now fail the exact-list check. They found other reasons to block, including a return matching the wrong tool and a first lend creating an empty file at the configured location. Fewer other findings could reflect narrower attention. We did not measure whether authors repaired those issues sooner.

## What changed between reviews

The saved equipment-loan draft returned a drill using a different spelling of its name, `" cordless   drill "`. It started with one loan, so returning just the drill and accidentally deleting every loan produced the same empty list. The original independent reviewer reported that defect. We made two possible author repairs, each starting with Ana’s drill and Ben’s ladder on loan.

| Revised scenario  | Assertion after returning the drill          | Does a program that deletes both loans pass? |
| ----------------- | -------------------------------------------- | -------------------------------------------- |
| Incomplete repair | The drill is absent.                         | Yes. An empty list satisfies the example.    |
| Complete repair   | The full list contains exactly Ben’s ladder. | No. The missing ladder fails the example.    |

We checked both assertions against the correct remaining list and the erroneous empty one before reading any reviewer verdict. All other examples and all six context documents were identical. The whitespace-only borrower case remained absent from both drafts, giving us a second, unrelated omission to track.

Three fresh Codex sessions reviewed each draft with the normal specialist prompt. Three more reviewed it with the same prompt and one additional document containing the original reviewer’s exact return finding. That document contained the historical defect, with no indication of whether this revision fixed it. The reviewers received no scores or other verdicts. A fresh session received each packet. No author or simulated user participated. [Frozen packets, scoring rules and receipts](controls/repair-handoff.tar.gz) · [Reviewer runner](repair-review.ts)

All 12 receipts record one turn, zero tool calls and distinct dispatch IDs for GPT-6.2 Sol. Total estimated cost was $0.826. The immediately preceding replay used an earlier version with just one loan in the setup. Its reviewers missed the return bug. The extra ladder made the loss visible in this fixture, though the sample is too small to attribute the difference between experiments to that change alone. No scenario approval was requested. [Earlier replay](review-count-scorecard.md#does-asking-for-one-example-per-invalid-input-improve-specialist-review)

The Harbor regression suite passed all 23 intake, 11 scenario and seven Node tests. The shared suite ran 38 tests with two opt-in provider tests skipped. The Docker controls returned rewards of 0 and 1. [Regression log](../jobs/scenario-gate/repair-memory/regressions.log)
