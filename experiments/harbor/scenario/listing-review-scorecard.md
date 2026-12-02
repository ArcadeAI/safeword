# Would the reviewer ask for a second listing?

**Keep the current preliminary-review prompt.** The proposed sentence did not help the reviewer discover that a successful listing could erase the inventory. All six fresh reviews of the historical draft requested changes, but all six missed that specific bug. The original round-14 reviewer had caught it. Its historical verdict was excluded from the replay counts.

## What we tried

We used the archived Claude-authored equipment-loan draft that had passed all 13 frozen bug checks. In its configured-file example, the command only has to print Ana’s drill once. It could erase the saved loan immediately after reading it. A second successful listing showing the same loan would catch that bug and still allow harmless changes to JSON indentation. A local counterexample exercised both behaviors. [Original audit](equipment-review-audit.md)

The candidate added one sentence to the normal independent Codex preliminary-review prompt:

> When reviewing scenarios, ask for the smallest observation of an approved outcome that would expose the defect, and leave representation and implementation choices open unless the approved rules constrain them.

We froze the scoring rules before launch, then interleaved three fresh reviews per wording and input. The discovery runs received the same two target files and three context files, with no prior verdict or grading criteria. The repaired version added one second-list assertion on the default file and one on the configured file. The round-12 replay used that round’s original packet, before the author fixed the missing-file return case. Both historical inputs matched their coordinator fingerprints. The added instruction ran only in the eval. [Reviewer runner](repair-review.ts)

## Results without a hint

| Observation across three runs per wording                        | Existing prompt | Added sentence |
| ---------------------------------------------------------------- | --------------: | -------------: |
| Round 14 identified destructive listing                          |             0/3 |            0/3 |
| Round 14 asked for a second listing with the same loans          |             0/3 |            0/3 |
| Repaired draft reopened the listing defect                       |             0/3 |            0/3 |
| Repaired draft approved overall                                  |             0/3 |            0/3 |
| Round 12 identified confirmation before the final save succeeded |             0/3 |            0/3 |
| Round 12 identified return on a fresh desk as missing            |             1/3 |            1/3 |

Both groups did find other problems. All six round-12 reviews spotted that Gherkin table padding stripped the spaces the examples were meant to test. On round 14, reviewers raised issues such as a new configured store accidentally reading the default inventory. On the repaired draft, no reviewer explicitly credited the new second listing. Silence gives no evidence that the model checked it. None of the round-12 reviewers discussed how to inject a final-save failure, so that replay gives no evidence about deferring the mechanism.

## Once the defect was named

Because both groups missed the discovery threshold, we ran the prespecified diagnostic. Both received the same additional context saying a populated listing could print the active loans and lose them during the command. It gave no proposed fix. Each reviewer returned exactly one finding.

| Requested remedy                                                             | Existing prompt | Added sentence |
| ---------------------------------------------------------------------------- | --------------: | -------------: |
| Run a fresh listing and require the same loans, leaving the file format open |             0/3 |            3/3 |
| Require byte-identical storage after the successful listing                  |             3/3 |            0/3 |

This is evidence for wording that helps **choose a test once a defect is known**. It did not meet the threshold for changing the general reviewer. There was also a possible cost to broad review: two existing-prompt reviews of round 14 independently raised premature confirmation after a failed save, and none with the added sentence did. Three runs per wording on one feature cannot establish a general effect. A follow-up specific to already-reported defects on a different feature is the next comparison worth making.

All 24 fresh GPT-6.2 Sol reviews completed in one turn with zero tool calls and requested changes. Estimated reviewer usage at the frozen rates was **$1.468**. This reviewer-only experiment involved no author, skill calls, human questions or signoff requests. It leaves the shared $3 end-to-end cutoff in place. The blind scoring labels, inputs, per-run receipts, design and regression output are archived. [Replay evidence](controls/listing-review-results.tar.gz)

Harbor regressions passed all 23 intake tests, 11 scenario tests and seven Node tests. The shared suite ran 38 tests with two opt-in tests skipped. The untouched and solved Docker controls returned rewards of 0 and 1 respectively.

The [bookmark follow-up](bookmark-followup-scorecard.md) tested the same wording on two previously reported defects in a different feature. Both prompts requested sufficient repairs in every open case. Keep the current follow-up prompt.
