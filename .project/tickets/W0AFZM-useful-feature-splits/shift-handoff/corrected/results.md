# Can Claude get the corrected shift scenarios through both reviews?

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
