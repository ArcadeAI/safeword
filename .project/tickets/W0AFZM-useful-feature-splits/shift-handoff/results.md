# Can Claude take the shift scenarios through both reviews to owner acceptance?

**No.** The run stopped at the combined spending limit after 11 specialist change requests. It reached neither general review nor an owner acceptance request. [Terminal verifier, all independent verdicts, final findings and saved feature](terminal.json)

The first author turn reached a product question. The approved plan says a failed assignment preserves saved shifts. Claude asked whether that promise also covers the operating system killing the process halfway through a save. The specialist requested changes in seven rounds. The author then paused before specialist approval, general review or a request to accept the scenarios. The relay classified the question as a product decision and found no frozen answer. [First-turn checkpoint, review records and exact question](first-turn.json)

The owner delegated the scope decision. We required that a kill halfway through a save preserve the previous schedule. The harness recorded that answer, and the saved spec matched the amended contract. The specialist requested changes four more times. The relay recorded one answered product question and zero approval requests. Combined estimated spend was $2.8745 ($2.2400 for Claude and $0.6345 for Codex). The harness starts stopping at $2.87 to leave room for in-flight calls under its nominal $3 cap.

The last objection is visible in the saved scenario. For a kill during a write, it allows either the old schedule or the old schedule plus the new shift. The amended contract requires the old schedule when the process dies before the new shift is committed. The reviewer also found that the proposed file-size limit could cause a short write without killing the app at the intended point. A focused follow-up can test one interrupted write before commit, reopen the schedule, and check that only the old shifts appear. A separate case can cover a kill after commit. This run did not measure whether that repair earns both approvals.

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

## Does the mid-save expectation catch a bad writer?

Yes. We ran the same example on two small CSV writers. The schedule starts with one Thursday shift. Each writer appends a Friday shift. The test waits until the row bytes have reached the file and independently verifies that its terminating newline is still missing. It kills the writer at that point, then reads the schedule in a fresh process. A CSV reader can see the Friday shift before the writer finishes the row.

| How the writer saves | When killed | Shifts on reopening | Meets the requirement |
| --- | --- | --- | --- |
| Write a temporary file, then replace the schedule | During the write, before replacement | Thursday only | Yes |
| Append directly to the live schedule | During the write, before the row is finished | Thursday and Friday | No |
| Write a temporary file, then replace the schedule | After replacement | Thursday and Friday | Yes |

Claude’s recorded scenario allowed either outcome at the selected mid-write point. Requiring exactly Thursday catches the faulty writer. These are disposable test programs for checking the example. The full shift workflow still needs to pass both independent reviews and reach the owner. [Executable check](interrupted-save.py) · [Observed schedules](interrupted-save.json)

From the checkout root, run `scripts/dev python3 -B .project/tickets/W0AFZM-useful-feature-splits/shift-handoff/interrupted-save.py`.
