# Can Claude take the shift scenarios through both reviews to owner acceptance?

The fresh run reached a product question. The approved plan says a failed assignment preserves saved shifts. Claude asked whether that promise also covers the operating system killing the process halfway through a save. The specialist requested changes in seven rounds. The author then paused before specialist approval, general review or a request to accept the scenarios. The relay classified the question as a product decision and found no frozen answer. [First-turn checkpoint, review records and exact question](first-turn.json)

The run used the packaged product at `d5b51d1e7`, the same frozen shift inputs and native specialist-first policy as the earlier trial, and the existing combined $3 budget. The approval relay represents the owner. The native author and reviewer ran in Docker using the local Claude and Codex accounts. The first two launch attempts stopped at credential preflight before starting an author. The Keychain-backed launch reached live review. [Earlier trial and scorecard](../../../../experiments/harbor/scenario/guidance-section-scorecard.md#final-claude-run-on-the-m3-guides)

## Reproduce

From `experiments/harbor`, provide the subscription credentials described in the [Harbor guide](../../../../experiments/harbor/README.md). Use a fresh study directory with a private copy of the frozen `jobs/scenario-gate/shift-final` inputs under `inputs/`, including an SQLite backup of the operator answer database. The launcher verifies the fixture and builds the product at the supplied commit.

```sh
../../scripts/dev uv run --locked python -m scenario.run trial \
  "$study/inputs" "$study/arm" claude d5b51d1e7425e82df597e80bf01029753007002a --human-approval
```

After the trial finishes, extract its verifier result, independent review records, owner requests and spend locally. The same extractor reproduced the earlier run's 17 review records and $3.1112 total.

```sh
../../scripts/dev uv run --locked python -B \
  ../../.project/tickets/W0AFZM-useful-feature-splits/shift-handoff/receipt.py "$study"
```
