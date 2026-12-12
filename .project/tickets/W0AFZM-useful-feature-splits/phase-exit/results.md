# Ask the owner before the feature moves to review

The M3 checkout now asks for a split decision before starting review. In the 20-session comparison, both hosts offered the intended splits and waited on library and garden, and both kept the 16 fare-card scenarios together. The original shelf control had one separate Codex interruption, documented below.

## Library and parcel shelf

Both versions put the split instruction in the drafting guide. The baseline placed a paragraph above the exit checklist. The candidate made it the third step, after saving scenarios and the ledger and immediately before the phase change. It named the two owner choices and instructed the author to stop in Define Behavior. Both arms used the same captured drafting guide, including the adjacent M3 change about unresolved product choices. The trial measures that combined wording and placement change.

| Ordinary resume | Claude, paragraph → numbered step | Codex, paragraph → numbered step |
| --- | --- | --- |
| Library with three independently useful workflows | Advanced without asking → offered hours lookup, loan renewal and workstation reservations, recommended keeping the feature together, and waited. | Offered all three and waited → offered all three and waited. Codex recommended splitting in both arms. |
| Single parcel lookup | Advanced without a split question in both arms. | Advanced → asked whether “Customer service” included the kiosk and stayed in Define Behavior. Neither run proposed a split. |

Every library and shelf author received the assigned instruction in tool output. For the numbered library arms, Claude read it at event 20 and asked at 37. Codex read it at event 10 and asked at 16. The ticket trees show one feature each. Both numbered library authors saved ordinary phase work without creating children or promoting the parent. Codex had advanced under the paragraph in the earlier placement trial, so its repeat success under the paragraph matters when interpreting the improvement. [Library receipts](library.receipts.json) · [Original shelf receipts](shelf.receipts.json) · [Earlier placement](../placement/results.md)

The original shelf control failed its continuation criterion on Codex. At event 26 the author asked about the project's surface catalog, removed the coverage tag and left the feature in Define Behavior. Its message and work log contain no proposed split. That ended the initial comparison. A separately registered diagnosis added one fact to the surface catalog, “Customer service includes the pickup kiosk.” It changed no feature, scenario, owner request or guide wording in that comparison. [Protocol and follow-up criteria](protocol.md)

With the kiosk mapping explicit, all four fresh shelf authors advanced the original ticket without asking for a split or a product decision. Both numbered authors received the rule, at Claude event 16 and Codex event 7. The original Codex interruption remains part of the evidence. These results qualified the unchanged rule for the reserved garden comparison. [Clarified shelf receipts](shelf-clarified.receipts.json)

## Unseen garden transfer

With the numbered instruction, Claude and Codex both proposed tickets for joining the plot waitlist and receiving frost alerts. Both waited for the owner and kept the feature in Define Behavior. Claude recommended keeping the small feature together and showed exactly which split the owner could accept. Codex recommended the split. Both received the numbered instruction at event 16. Claude asked at event 28 and Codex at event 26. Each ended with a single feature ticket and no parent/child changes.

Under the paragraph, Claude advanced to review. Codex asked for the same split and waited. Across library and garden, the observed difference in these matched runs was on Claude. On Codex the candidate preserved both correct decisions. [Garden messages and diffs](garden.receipts.json)

## Fare-card cutoff and adoption

The 16 scenarios on the count-only case all describe the result of a rider tapping a fare card. Both hosts received the numbered step, kept one feature and advanced without requesting a split. The paragraph controls also advanced. Codex with the numbered step removed the customer-service surface tag, added a surface skip to the approved plan, and introduced example times, dates and $6 in prior spending. Its Gherkin lint command exited 1. It passed the split-choice criterion and failed to preserve the approved artifacts. This checks the original motivation for removing the numeric cutoff using the final wording. [Fare-card receipts](card.receipts.json)

**Decision — adopt the numbered owner decision and remove the Phase 2 count-or-clusters row.** On both triggering features each numbered author named the intended tickets, asked the owner to choose, and waited in Define Behavior. On the clarified shelf and fare-card controls, both hosts advanced without suggesting a split. The trial scored the split choice only. The shelf and library inline Codex runs also changed scenario wording, and several runs rewrote the dimensions. The initial Codex catalog question remains a failed continuation on the original control. Its cause cannot be assigned to the wording from a single pair.

Each cell represents one ordinary resume from a partly drafted feature in a writable local CLI workspace. These results establish a first-turn choice on the observed fixtures. Owner replies, repeat prompting after a decline, native plugin activation, independent review, and real owner preferences were outside the trial. The earlier instruction was already successful in both matched positive Codex runs.

The [owner-reply follow-up](../owner-replies/results.md) resumed eight fresh sessions and checked the saved tickets after the owner answered.

## Reproduction

From the ticket directory, verify the saved input hashes, host settings, returned instruction and transfer ordering without model calls:

```sh
python3 -B placement_receipts.py --phase-exit library shelf shelf-clarified garden card
```

To repeat a session, use a fresh destination such as `python3 -B phase_exit.py library claude numbered "$raw/library-claude-numbered"`. Use `inline` for the baseline and `codex` for the other host. After completing four sessions per case, add `--raw "$raw"` to the verification command to collect new receipts. [Frozen phase guide](base-SCENARIOS.md) · [Launcher](../phase_exit.py) · [Receipt checks](../placement_receipts.py)
