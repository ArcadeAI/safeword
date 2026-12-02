# Can Claude get the corrected shift scenarios through both reviews?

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
