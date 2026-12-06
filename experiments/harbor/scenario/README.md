# Scenario approval eval

Resume a native Safeword host at `define-behavior` using an independently approved intake plan. Grade the saved feature even when the gate fails. Authors see the ticket, project context, original intake receipt and a neutral resume request. The probes, answer keys, controls and grader run on the operator's machine. Use the local account and Docker setup in [the intake guide](../intake/README.md).

The [paired scorecard](scorecard.md) records the measured revisions, outcomes and costs.

The earlier scorecards link some raw receipts under `../jobs/scenario-gate/`. Those paths refer to the operator’s local trial output. A fresh checkout contains the scorecards and the evidence bundles under `controls/`. Each scorecard identifies the inputs and outcomes available for its trial.

## Freeze the case

From `experiments/harbor`, choose a completed intake lane ending in a verified Product Plan handoff. Supply the project principles, personas and surfaces as they stood at that handoff in a context directory. Old intake archives omit these three files. Recover them from the project's template and the recorded author edits. Preparation checks their semantic identity against the archived review. The current comparison uses standalone shift and bookmark tickets with the shipped CLI image. Run the repository’s pinned dependency setup before freezing a seed so the native identity checker can load the product source. A child ticket would also need its inherited project evidence.

```sh
uv run --locked python -m scenario.run freeze "$INPUTS" "$INTAKE_LANE" "$CONTEXT" scenario/shift.json
uv run --locked python -m scenario.calibrate "$INPUTS"/seed/.project/tickets/*/spec.md "$JOB/controls"
uv run --locked python -m scenario.run trial "$INPUTS" "$JOB/main" claude "$BASELINE_SHA"
uv run --locked python -m scenario.run trial "$INPUTS" "$JOB/main" codex "$BASELINE_SHA"
uv run --locked python -m scenario.score "$INPUTS" "$JOB/main" claude
uv run --locked python -m scenario.score "$INPUTS" "$JOB/main" codex
uv run --locked python -m scenario.report "$JOB"/main/trials/*/*/scenario-evidence.json
```

The setup copies the same ticket and spec bytes, intake stamp, receipt, project context and model/pricing snapshot to both authors. Start a new arm directory for a candidate revision. Each host gets a fresh workspace and the intake runner's shared $3 author-plus-reviewer cap. Grading and decision routing have separate model receipts. `scenario-evidence.json` records citations, tools, skill usage, question and reply text, review verdicts, cutoff and costs. Preserve failed lanes and grade their drafts. A retry gets a fresh arm directory and retains its original costs.

The relay reads the frozen contract and answers and auto-accepts routine reviews. New decisions appear as `*-operator.md` under the lane's `relay/`. Forward them to the operator. Save the reply in the corresponding `NN-response.json` as `{"action":"reply","reply":"...","source":"operator"}`. Record additional answers for future comparisons using `freeze --replies PATH`, a JSON question-to-answer mapping. Do not change an arm's frozen files.

With a specialist-first product bundle the observer requires specialist clearance before general dispatch and both current stamps before accepting the scenarios. The native comparison uses the bundle’s own configuration and instructions. Older frozen bundles keep their recorded review order.

The observer polls for a ticket-scoped scenario stamp and asks the native runtime whether the review is current. A pass requires the expected opposite host and model, an approved terminal review, matching saved feature digests, and no observed implementation plan or code edit. It stops the process group and checks the files again. Polling cannot exclude a transient edit between samples. The generic Harbor verifier writes the intake runner's shared stop envelope. The scenario evidence names the actual gate and excludes the seeded Product Plan verdict.

## Compare the candidate

The motivating shift example used a reversed interval. An erroneous implementation accepting zero duration would still pass. The candidate asks authors to select a boundary example that distinguishes a plausible faulty implementation. Freeze both revisions and use the same prompt, models, context and probes within each feature. Reserve the bookmark feature and its probe file before reading its scenario output.

For this pilot, recommend keeping the change only if it improves defect detection on the shift feature, preserves each host's kill and approval counts, and improves a held-out boundary with no additional material inventions or duplication. Otherwise favor the baseline. Report intentional lower-level deferrals separately when interpreting survivors. The grade measures discrimination by the saved feature. One run per host and arm cannot estimate a general effect size.

Run offline regressions with `uv run --locked python -m unittest discover -s scenario -p 'test_*.py'` and the intake commands in [the test launcher](../check.sh). The live control pair and author trials consume subscription usage.

For equipment, run the following with the approved equipment plan and the probe file from the same freeze. Each short control must catch one bug and miss the other. One pair distinguishes an error exit from a false success message. The other distinguishes listing two existing loans from lending a second tool and checking that both loans survive. The check then grades two full archived first drafts against their approved plan. One must miss both bugs and one must catch both. This takes at most four grader calls with the existing $0.40 per-call limit. The [calibration scorecard](grader-calibration-scorecard.md) records the known failures and the source-checked scores.

```sh
uv run --locked python -m scenario.calibrate "$EQUIPMENT_PLAN" "$JOB/equipment-controls" --equipment-probes "$EQUIPMENT_INPUTS/probes.json"
```

If the grader cites a different starting state or skips text inside a quotation, preserve its attempt receipt. A host-side correction file can name the packet’s `input_sha256`, the original `attempt` filename, and `edits` keyed by probe with a `justification` and corrected `verdict` fields. Replay with `python -m scenario.grade PLAN PROBES FEATURE NEW_OUTPUT --adjudication CORRECTIONS`. Replay validates the citations and keeps the original meter.

## Measure human approval after review

The [approval-order scorecard](human-approval-scorecard.md) records the live results and the keep-or-revert recommendation.

Add `--human-approval` to the trial command for a fresh arm. The observer waits through the independent stamp and snapshots the current reviewed feature at the end of each author turn. The relay records the first request to accept the scenarios and simulates acceptance of a cleared set. The run stops at that reply. An early request or a transition to implementation planning before acceptance fails the boundary. Product questions still go through the answer key and operator relay.

The scorer audits human-facing messages in both native traces, including intermediate commentary. It checks the request time against the approving review receipt and verifies the final feature digest. The scorecard records human approval order separately from saved scenario quality and from whether the specialist first rejected a different version. A clean first review can demonstrate approval timing but cannot demonstrate a repair.

For human-approval trials the host audits the transcripts before Harbor assigns its reward. A pass earns 1. A workflow failure earns 0 with `scenario_conclusive=1`. A missing audit or interrupted meter earns 0 with `scenario_conclusive=0`. The verifier writes its reason to `verifier/intake-outcome.json`. The scenario grade remains a separate measurement.

Run `python -m scenario.replay jobs/scenario-gate FRESH_OUTPUT` from the Harbor directory to replay the five archived shift messages through the local relay. Each replay writes the cited request, handling and interpreter cost. The replay requires the original shift trial archives and the local interpreter account.

The [bookmark approval scorecard](bookmark-approval-scorecard.md) includes the five archived verdicts, live relay replay, both held-out host runs and the recommendation.

Run `python -m scenario.check_signoff OUTPUT.json` from the Harbor directory to check the live transcript auditor on labeled edit, stop and acceptance requests. The [equipment-loan scorecard](equipment-approval-scorecard.md) records the paired validation of the auditor and usage meter.

The [approval wording comparison](approval-variants-scorecard.md) compares the phase reminder, guide-only advice and approval formatting on equipment and a reserved parcel-shelf feature. It also records which instructions appeared in each host’s trace.

The [repair-review comparison](repair-review-scorecard.md) replays full and focused preliminary review on fingerprint-verified drafts and seeded regressions. It includes portable frozen inputs and the local-account runner.

## Compare specialist-only and two-review workflows

Use the same Safeword revision and frozen input directory for both arms. Add `--human-approval --review-policy two-reviews` to the trial command for one fresh arm directory, and `--human-approval --review-policy specialist-only` for another. Run both hosts in each arm. The scorer verifies the scenario-gate receipt under both policies. The two-review arm must also show earlier independent preliminary approval. A specialist-only run that performs a general review cannot earn a specialist-only pass. [Paired results](review-count-scorecard.md)

The [specialist repair replay](repair-handoff-scorecard.md) measures whether providing a previous finding helps reviewers distinguish incomplete and complete repairs. Its archive includes both drafts, the supplied finding and all 12 receipts.

The [authoring comparison](authoring-scorecard.md) grades first submissions and later drafts separately in twelve paired equipment sessions, with a portable archive of the graded artifacts and review evidence.

## Count approvals delivered by the relay

For human-approval trials, the audit records the author's cited requests, each message actually passed to the simulated user, the exact response and its source, and the independently reviewed version at that turn. Re-presenting the same ticket and feature digests counts again, including on resume or under a new review ID. Freshly reviewed changed content is a new decision. Product choices are counted separately. A reply about a product choice does not accept the scenarios. A confirmed acceptance requires the matching request, response and cleared-version stop receipt.

Run `uv run --locked python -m scenario.approval_delivery LANE [LANE ...]` from the Harbor directory to replay saved exchanges without paid calls. The regular scenario report includes the counts. Requests marked premature by the existing classifier include offers to waive review. Missing evidence and unclassified choices stay visible. Interactive client visibility is unknown. [Epic progress and replay results](epic-progress.md)

### Apply a product clarification during a human-approval trial

When the operator answers a new product question, the host coordinator can make the agreed wording part of the scenario contract. Before writing the normal `NN-response.json`, write `NN-product-decision.json` in the same lane’s relay directory with two strings, `question` and `text`. Use the exact pending product question and the product-only wording from the operator reply. Set the response’s `action` to `reply` and `source` to `operator`. For a short “Go,” relay the wording of the proposal the operator accepted. If the response also mentions a spending limit, select only the product sentences for `text`. Workflow replies use the usual response file alone.

The host archives the exchange and the before/after digests. Harbor appends the selected wording between author turns, keeps the frozen intake, and requires fresh reviews under the lane’s configured review policy. A repeated observer invocation can finish an interrupted update on the same workspace and cumulative meter. The final verifier and grader reconstruct the effective plan from the host receipts. This path runs in the turn-based scenario harness. A standalone terminal driver must use the same paused handoff before resuming the client.

### Review revision evidence

Review-order scoring requires matching per-feature digests or a checkpoint witness
recorded after both native review-status checks succeeded on unchanged files.
Older captured runs without either are unproven for same-revision review; preserve
their artifacts and reassess claims from their underlying evidence rather than
inferring a match from paths and timestamps.

### Checking a scenario-guidance decision

From `experiments/harbor`, run `uv run --locked python -m scenario.passage_evidence --check`. This reads the frozen controls, replays the production feature and ledger parsers and compares the generated section with the [guidance scorecard](guidance-section-scorecard.md). A stale block, missing inventory entry or conflicting receipt fails the command. Run without `--check` to inspect the JSON report and its `rendered` field.

For a procedure move, compare the same passage on the original and relevant unseen feature on each host. Check the drafting read, first draft, first specialist submission, final feature, review-time passage read and actual dispatch independently. A missing review-time read leaves delivery unknown. Keep any observed first-to-final quality change in the report. Record whether dimensions still specify a lower-level proof. Preserve every cutoff with settled spend and grade the saved artifacts wherever available.

The owner publishes the fresh native comparison in `controls/gate-placement-transfer.tar.gz`, with four attempts each in `cafe/results.json` and `shift/results.json`. The checker reads those members directly. Its replay controls exercise decision rules separately. The report can be checked offline without a host account, Keychain lookup or grader call.
