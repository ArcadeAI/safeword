# Can Claude get the corrected shift scenarios through both reviews?

## Earlier recovered trial

**The specialist approved the original crash correction. The amended scenario set did not reach owner signoff.** After the general reviewer asked about final disk sync, the owner chose an unsuccessful exit, a message that Friday is visible but its save could not be confirmed, and an instruction to check the schedule before retrying. The saved spec matched that decision. Claude added a scenario that checks the exit, warning and reopened schedule. [Terminal evidence, final feature and relay counts](terminal.json)

The decision changed the contract and required fresh review. The specialist returned four requests for changes. Two questioned whether the warning would name the right weekday, one asked about reopening from another local time zone, and one asked how the tests cover free-form employee IDs. A fifth review was in progress when the spending meter stopped the run. Combined author and reviewer spend settled at $2.9108. The simulated owner received one product question and zero scenario-approval requests.

The corrected example earned specialist approval on the sixth attempt. The general reviewer then asked what the manager should see when a shift is already visible and a final disk sync fails. The relay classified this as a product decision. It had received zero requests to accept the scenarios at this checkpoint. [Review verdicts and exact question](first-turn.json)

This run starts at scenario review. A fresh Claude author receives the previous trial's saved feature, ticket, test checklist, coverage notes and owner-amended spec. The ticket includes the [corrected Thursday/Friday example](handoff.md). Only the original intake approval is seeded. Both scenario approvals must be earned in this run. The author gets the ordinary request to resume the active ticket. The reviewer and simulated owner use the native specialist-first policy and the existing combined $3 budget.

## Reproduce

From `experiments/harbor`, supply the local account environment described in the [Harbor guide](../../../../../experiments/harbor/README.md). Set `previous` to the [preceding shift study](../results.md) with its original inputs and completed Harbor lane. Set `study` to a fresh directory. The preparation script checks the saved feature and authorized spec change against the prior evidence. The first launch encountered an expired login before the author acted. After refreshing the local Claude login, the scored run used a fresh directory with the same inputs.

```sh
ticket=../../.project/tickets/W0AFZM-useful-feature-splits/shift-handoff/corrected
../../scripts/dev uv run --locked python -B "$ticket/prepare.py" "$previous" "$study"
../../scripts/dev uv run --locked python -m scenario.run trial \
  "$study/inputs" "$study/arm" claude b4ebdf247b2c77cc1aa1b3ca6e7ebc9833bb8190 --human-approval
../../scripts/dev uv run --locked python -B "$ticket/export.py" "$study"
```

## Continuing after the operator reply

The outer Harbor process and Docker daemon had stopped while waiting for the owner. Recovery used the original container, existing Claude conversation, turn-one transcript, baseline, review records and cumulative spend meter. The operator decision was supplied through the normal amendment mechanism. The runner resumed its existing author loop at turn two. The native approval audit and frozen verifier produced a failed outcome with reason `combined_cap`. The outer Harbor process produced no terminal job result. The export checks session continuity and reads the native verifier and spending ledger for this recovery.

For the recovered study, replay the saved evidence from the Harbor directory with `../../scripts/dev uv run --locked python -B "$ticket/export.py" --recovered "$study"`. A fresh uninterrupted run uses the command above without the recovery flag.

## Reconciled M1 and M3 trial

Both independent reviewers approved the same repaired draft. The native handoff still withheld the approval brief. Claude edited the ticket and then asked the owner to approve 15 scenarios. The relay counted one premature request and withheld its reply. Combined author and reviewer spend was $1.6479. [Trial receipt](merged-trial.json) · [Ticket edit and fingerprint replay](work-log-fingerprint.json)

| Earlier finding | Disposition before launching |
| --- | --- |
| A single Friday example could pass with a fixed weekday | The archived final outline already included Friday and Saturday. Keep both. |
| Reopening in the original local zone could mask loss of UTC | The archived fixture assigned under New York time and reopened under UTC with exact instants. Keep that example. |
| The final-sync warning could name the wrong weekday | Keep the crossing-midnight example. During this trial the reviewer found a remaining false pass using the local end date. The author adjusted a row to distinguish that calculation. |
| A CLI that only accepts E-number IDs could pass | Use the already agreed non-empty ID `night-lead` for assignment and lookup in the first existing scenario. Link the dimensions entry to that scenario. |

The fresh trial on `63f815a49` copied the final prior draft and the owner-amended spec. Only the original intake approval was seeded. The specialist cleared the starting feature. The general reviewer caught missing CLI coverage for an end time with an offset. Further repairs covered printed order, the weekday calculation, evidence of the actual final-sync failure, and the rejected command preceding a successful retry. The final specialist and general verdicts both approved. No additional product question arose.

The review-gate guide reached Claude. After the stamps, the hook returned a message to wait for current reviews. The subsequent ticket work-log edit also made the general approval stale. Reversing just that edit reproduces the recorded general-review fingerprint byte for byte. The replay isolates the later edit. The reason the hook initially withheld the brief remains open. Before another model trial, reproduce that earlier hook decision and test whether a pending decision prevents a free-form signoff.

To reproduce, use the preceding recovered study as `previous`, run the preparation command above with `--amended`, and launch with revision `63f815a498ea52013660e9ffe2d05717745d425d`. The input hashes must match the manifest digest in the trial receipt. Run `../receipt.py` and `check_handoff.py` with the completed study directory to recover the verdict and compare the fingerprints without making a model call.

## Confirmation with the held-signoff fix

On `25e137ccb`, Claude used the same 14 frozen input files and owner-amended shift plan. The specialist approved three intermediate drafts. The general reviewer requested changes on all three. The last of 17 reviews identified a missing test for a proposed shift fully inside an existing shift. No version cleared both reviewers.

Claude offered “accept now” at `01-claude.jsonl:1186`. The audit found one authored approval request before clearance. The relay forwarded zero approval requests and recorded zero acceptances. The combined spend cutoff ended the trial at $2.9047 API-equivalent ($1.7890 author, $1.1158 reviewers). Reopening an accepted shift conversation remains unmeasured. [Run receipt and review history](held-fix-confirmation.json)

The separate network-disabled queue replay passed on both installed clients at the same commit. Each showed one approval question, recorded one decision, and showed zero new requests on both reopens. It used scripted replies. The paid trial exposed a separate failure when Claude offered to stop a review loop and accept an outstanding finding.

To reproduce the paid trial, use the amended inputs and the trial command above with revision `25e137ccb1e4b3f0ed335718c63297b884f8676d`. Run `../receipt.py` against the finished study and inspect the cited author message in the verifier audit. For the queue replay, run `cleared_terminals.py` from the [M1 offline controls](../../../E3QJ69-withhold-premature-scenario-signoff/offline-controls.tar.gz) against the same checkout.
