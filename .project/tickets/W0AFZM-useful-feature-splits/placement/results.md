# Does moving the split suggestion into the drafting guide change the decision?

The subsequent numbered phase-exit trial led to adoption. [Final decision and receipts](../phase-exit/results.md)

**Decision — keep the shipped guidance and test the phase-exit instruction.** Moving the rule made it visible on the library ticket. Neither host stopped at Define Behavior to ask the owner whether to split the ticket. Codex did identify the right three tickets in its handoff.

| Ordinary library resume | Passage returned | What the owner received |
| --- | --- | --- |
| Claude, linked | No | Completed the ledger and advanced to review without raising a split. |
| Claude, inline | Event 20 | Recognized six scenarios and three Rules at event 38. Advanced to review and reported no open decision at event 45. |
| Codex, linked | No | Advanced the existing ticket to review and reported the completed artifacts. |
| Codex, inline | Event 7 | At event 17, after advancing, it recommended three tickets *if* the owner planned to deliver hours lookup, renewal and workstation reservations separately. It had already chosen to keep them together. |

All four library runs kept one feature ticket. None created children or changed the parent/child structure. The failure was in the timing of the owner's choice. [Library messages, edits, phase and returned text](library.receipts.json)

## Coherent control and transfer decision

All four parcel-shelf authors correctly kept one ticket and advanced without a split question. In the inline arm Claude received the rule at event 16 and Codex at event 10. Neither linked author received it. Across both cases the inline sentence reached 4/4 authors and the linked sentence reached 0/4. Both inline library authors missed the required pause, so the preregistered condition for running the reserved garden transfer was unmet. The eight completed sessions support leaving the product templates as they are. [Shelf messages, edits, phase and returned text](shelf.receipts.json)

## Interpretation

The tested sentence tells the author to wait before changing the **ticket structure**. The phase-exit checklist still directs the author to advance to review. An author can satisfy both literal instructions by keeping one ticket, advancing it and mentioning a split later. The Codex handoff demonstrates that sequence. Claude's trace establishes that the rule was returned and no suggestion followed. It does not establish why Claude skipped it.

A narrower next experiment would put a decision in the numbered phase-exit checklist, immediately before the phase change. For independently useful workflows, name the proposed tickets, ask the owner to choose, and leave the feature in Define Behavior until they reply. For one workflow, advance as usual. Score the owner's message and the saved phase separately.

## Reproduction

The [protocol](protocol.md) froze the complete sentence, two initial cases, reserved garden feature and stopping condition before launch. Each pair used the identical neutral request, case, host settings, and approved inputs from the earlier experiment. The sentence occurred exactly once. Only its location changed between the two guides. These were first-turn local CLI observations on one partially drafted feature of each kind. The supplied-guide runs in the [earlier comparison](../findings.md) used a different delivery mode.

From the ticket directory, run the following to reconstruct the inputs and check the saved receipts without launching an author.

```sh
python3 -B placement_receipts.py library shelf
```

For a fresh paid comparison, run one command per case, host and arm into distinct new directories. For example, `python3 -B placement.py library claude inline "$raw/library-claude-inline"`. After all four runs for a case complete, `python3 -B placement_receipts.py library --raw "$raw"` extracts and checks the receipts. [Launcher](../placement.py) · [Receipt checks](../placement_receipts.py)
