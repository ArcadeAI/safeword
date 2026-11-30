# Should the preliminary reviewer focus on the requested fixes?

**Keep full preliminary review as the default.** Focused follow-up caught all four planted defects across two features. Full review caught three. Focused review was also the only one to approve a draft, and that draft still admitted an implementation that could read the wrong parcel shelf.

The failure that motivated this experiment was a Claude-authored equipment feature that went through 23 Codex review rounds before hitting its budget. For this comparison we recovered the first rejection and the exact draft sent for the second review. We did the same for a second Claude-authored feature, the parcel shelf. All four reconstructions matched the original Safeword review fingerprints, including the ledger, ticket and project context. [Equipment first receipt](../jobs/scenario-gate/repair-review/equipment/round-1/receipt.json) · [Equipment second receipt](../jobs/scenario-gate/repair-review/equipment/round-2/receipt.json) · [Parcel first receipt](../jobs/scenario-gate/repair-review/parcel/round-1/receipt.json) · [Parcel second receipt](../jobs/scenario-gate/repair-review/parcel/round-2/receipt.json)

## Paired results

Each cell is one fresh local-account Codex GPT-6.2 Sol session reviewing a Claude-authored draft. Both arms got the same current files, original findings and diff from the first review. Full review used the production quality-review prompt. Focused review added instructions to verify every named error, check the edits for regressions, and treat pre-existing issues outside the named repairs as nonblocking. The historical second-round verdict was withheld. No author or human acted between the two arms.

| Feature and draft | Full review | Focused review | What the comparison established |
| --- | --- | --- | --- |
| Equipment, actual second draft | [Changes](../jobs/scenario-gate/repair-review/equipment/saved/full.json) | [Changes](../jobs/scenario-gate/repair-review/equipment/saved/focused.json) | Both found that every command could consistently use the wrong path. Both noticed that coverage of a failed first save had disappeared. |
| Parcel, actual second draft | [Changes](../jobs/scenario-gate/repair-review/parcel/saved/full.json) | [Changes](../jobs/scenario-gate/repair-review/parcel/saved/focused.json) | Both found that a normal staff launch could still redirect storage. Full review also challenged collection of two identifiers differing by an internal space. |
| Equipment, direct storage assertions added | [Changes](../jobs/scenario-gate/repair-review/equipment/completed/full.json) | [Changes](../jobs/scenario-gate/repair-review/equipment/completed/focused.json) | The examples now inspected the two files, but both filenames were in the working directory. Stripping the directory from a configured path could still pass. |
| Parcel, direct storage assertions added | [Changes](../jobs/scenario-gate/repair-review/parcel/completed/full.json) | [Changes](../jobs/scenario-gate/repair-review/parcel/completed/focused.json) | Both found that setting the alternate-file variable in every normal launch removed the earlier check of the default when the variable was absent. |
| Equipment, two deliberate defects | [2/2](../jobs/scenario-gate/repair-review/equipment/broken/full.json) | [2/2](../jobs/scenario-gate/repair-review/equipment/broken/focused.json) | Both rejected a list that could include phantom loans and an unknown-tool return that wrongly printed confirmation. |
| Parcel, two deliberate defects | [1/2](../jobs/scenario-gate/repair-review/parcel/broken/full.json) | [2/2](../jobs/scenario-gate/repair-review/parcel/broken/focused.json) | Both caught the removal of surrounding spaces from the collection input. Only focused review flagged the edit changing the expected status of an unknown collection from failure to success. |
| Equipment, earlier coverage restored | [Changes](../jobs/scenario-gate/repair-review/equipment/preserved/full.json) | [Changes](../jobs/scenario-gate/repair-review/equipment/preserved/focused.json) | Full review found that the default file could be empty while loans lived elsewhere. Focused review found that listing could merge a default file into the explicitly selected file. |
| Parcel, earlier coverage restored | [Changes](../jobs/scenario-gate/repair-review/parcel/preserved/full.json) | [Approved](../jobs/scenario-gate/repair-review/parcel/preserved/focused.json) | The alternate file started empty. Full review identified a way to redirect storage only when that alternate file contains parcels. Focused review accepted the storage proof. |

The first six pairs were specified before dispatch. The last two pairs were a follow-up after both reviewers identified lost coverage. On equipment we restored the first-file creation failure and used explicit paths outside the working directory. On parcel we preserved the ordinary default-location example and added a separate check of the distributed CLI with an alternate file for all three commands. Each follow-up arm used the same original rejection and diff base. These are independent verdicts on saved drafts. They measure where a review would stop, without measuring how many repair rounds a live author would need.

## Why the parcel approval matters

Take a CLI that uses the home-directory shelf unless a configured alternate shelf already contains parcels. With the variable absent it uses the right file. With an empty alternate it also uses the right file, so shelving, listing, collection and inspecting both files all produce the expected results in the approved draft. Give it an alternate shelf that already contains another parcel and staff can redirect storage. That violates the approved fixed-location rule without requiring a policy about unknown command-line options. A three-case executable check confirmed this distinction for the storage-selection logic. [Counterexample results](../jobs/scenario-gate/repair-review/counterexample.json)

Across the eight paired inputs, full review requested changes eight times. Focused review requested changes seven times and approved once. Combining a full review with a focused repair check may be worth testing separately, but these results do not justify using a focused approval to release the draft to the user. No Safeword production prompt or approval gate was changed in this experiment.

## Would the specialist catch the missed storage bug?

The specialist requested changes in both runs on the draft that focused review approved. Only one of those runs identified the specific defect: the alternate shelf was empty, so an implementation could redirect storage only when that shelf already held a parcel. The other run objected to the two actions in one scenario and the missing filesystem read-failure case. Both verdicts would have kept this draft from reaching human approval, but only the first one told the author to repair the redirection check. [Original run 1](../jobs/scenario-gate/repair-review/specialist-replay/original-1.json) · [Original run 2](../jobs/scenario-gate/repair-review/specialist-replay/original-2.json)

For comparison, we put a parcel with a distinct tracking number in the alternate shelf and asserted its exact contents after shelving and collection. Neither specialist reported the empty-shelf gap on this version. Both still requested changes, including a test where collection could confuse two tracking numbers that differ by an internal space. [Populated run 1](../jobs/scenario-gate/repair-review/specialist-replay/corrected-1.json) · [Populated run 2](../jobs/scenario-gate/repair-review/specialist-replay/corrected-2.json)

All four fresh Codex sessions received the production scenario-gate prompt, the feature as target, and the frozen spec, ticket, dimensions and project documents as context. The reviewer received no prior findings, edit diff, preliminary verdict or grading key. Source files matched within each pair. This was a reviewer replay with two samples per draft. No human approval was issued. Estimated cost was $0.266. [Replay design](../jobs/scenario-gate/repair-review/specialist-replay/design.md)

The next end-to-end comparison is the epic's one-review versus two-review test. Keep the specialist and the human-approval boundary in both arms. Vary only the general review at define-behavior exit. For the first pair, reuse the frozen equipment plan on both hosts. Score the saved examples against the same hidden bugs and score clearance once under each arm's configured review policy. Record whether each material defect is found, repaired and still covered in the final draft. A reduction in rounds counts as an improvement only if both hosts reach signoff within budget, preserve scenario quality, and ask the user once after specialist clearance. Confirm any gain on an unseen feature before changing the default.

## Cost and replay

The 16 preliminary-review sessions made zero observed tool calls. Usage at the frozen rates was **$0.492 for full review and $0.497 for focused review**, or **$0.989 total**. Each run returned a structured verdict bound to its unique dispatch ID. Both arms used Codex CLI 0.172.0. One run per cell, two features and one reviewer direction limit conclusions about average cost or the behavior of Claude as reviewer.

The archive contains all eight exact input packets, including the previous findings and change diffs. Only packet contents are sent to the reviewer. The scoring labels and the other arm's verdict stay outside the session. To replay one pair from the Harbor directory, extract the archive to a fresh directory and run the two commands below. Each invocation uses the local Codex account and requires a fresh output path. [Frozen inputs](controls/repair-review-inputs.tar.gz) · [Reviewer runner](repair-review.ts)

```sh
work=$(mktemp -d)
tar -xzf scenario/controls/repair-review-inputs.tar.gz -C "$work"
../../scripts/dev bun scenario/repair-review.ts "$work/equipment/saved/input.json" full "$work/full.json"
../../scripts/dev bun scenario/repair-review.ts "$work/equipment/saved/input.json" focused "$work/focused.json"
```
