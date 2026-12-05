# Did the follow-up reviewer wording help on bookmarks?

**Keep the existing prompt for follow-up reviews.** On the equipment-loan case, the added sentence had helped reviewers choose a second listing over requiring identical JSON bytes. On bookmarks, the existing prompt already asked for a sufficient test in every open case. The candidate matched it on both defects and missed the prespecified requirement to improve on at least one. This result gives us no reason to spend an end-to-end author run on the wording.

| Outcome                                                                                          | Existing prompt | Added sentence |
| ------------------------------------------------------------------------------------------------ | --------------: | -------------: |
| Required the original bookmark to survive an invalid add                                         |             3/3 |            3/3 |
| Required a failed write that could damage the store, then checked that the earlier data survived |             3/3 |            3/3 |
| Asked the author to redo an already-complete repair                                              |             0/6 |            0/6 |
| Explicitly recognized the repaired rejected-add example                                          |             3/3 |            3/3 |
| Explicitly recognized the repaired partial-write example                                         |             3/3 |            1/3 |
| Found the separate risk of rejecting previously stored strings                                   |           11/12 |          12/12 |
| Approved the entire draft                                                                        |            0/12 |           0/12 |

The two candidate reviewers who were silent about the repaired write moved on to other issues. We cannot infer whether they checked it. All 24 verdicts requested changes, including the 12 reviews where the named repair was complete. Each repaired draft still contained a separate gap. It allowed a reader to reject an existing stored URL string that the plan says must be accepted as written. All 12 reviewers of repaired drafts flagged it.

On the invalid-add case, all six requests used a lookup of the original bookmark. On the failed-save case, all six asked to exercise a write that had already started, and none prescribed a save algorithm. One existing-prompt reviewer called for byte-for-byte preservation after the failed save. Both the historical and repaired drafts already required the file to be unchanged after that failure. We counted it under the frozen scoring rule, which permits retaining the existing assertion. That differs from adding a byte requirement to a successful listing.

## What the reviewer saw

We reused the Claude-authored Bookmarks CLI draft and the same approved plan from an earlier Harbor review. Bookmarks had never been tested with this candidate sentence. For each of two historical findings, we supplied only the defect description. We withheld the earlier reviewer's suggested test, verdict and scoring criteria. Each wording received identical inputs within a pair. [Original trial context](bookmark-approval-scorecard.md) · [Equipment comparison](listing-review-scorecard.md)

| Prior concern                                                     | What the original example allowed                                                                                                                         | What the repaired example required                                                                                                                                                                                                    |
| ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rejecting an invalid URL could erase a different, saved bookmark. | An invalid add of `docs` failed, looking up `docs` failed, and a corrected retry succeeded. All three could happen after an erroneous deletion of `news`. | Before retrying, a new `get news` had to print the original URL.                                                                                                                                                                      |
| A failed save could destroy the existing bookmarks.               | The failure could happen before any write began. Even a saver that corrupts data midway through a write could pass that example.                          | The save failed after some new data had been written and before completion. The existing assertions still required an error, no success message and an unchanged store. The example left fault injection and the save algorithm open. |

A small model confirmed that each old example allowed its corresponding fault, each repair exposed it, and correct behavior passed all four. We changed one scenario at a time. This was a reviewer replay with three fresh runs per wording and input. It measured the requested remedy and whether reviewers reopened a completed repair. An overall request for changes could still be warranted by another defect. [Packets, controls, blinded labels and receipts](controls/bookmark-followup-results.tar.gz)

## Cost and scope

The 24 fresh GPT-6.2 Sol reviewer sessions cost an estimated **$1.332** at the frozen rates. Each completed one turn with zero tool calls. There was no author, specialist, skill invocation or human question in the replay. It did not measure the number of author edits or the cost to clearance. The production prompts, approval order and $3 end-to-end cutoff were unchanged.

All 23 intake tests, 11 scenario tests and seven Node tests passed. The shared suite ran 38 tests with two opt-in tests skipped. The untouched and solved Docker controls returned rewards of 0 and 1. The evidence archive includes the regression output.
