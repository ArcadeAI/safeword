---
id: E3QJ69
slug: withhold-premature-scenario-signoff
type: feature
phase: intake
status: in_progress
scope:
  - Reconstruct the pre-edit shift handoff and isolate imported review evidence.
  - Check the final stamped probe on Claude and Codex and count what appears in the terminal.
out_of_scope:
  - Changing the approval order or trusting an imported review job as a local verdict.
  - Running the next paid M3 author trial or advancing into implementation planning.
done_when:
  - The hold before the ticket edit is distinguished from review staleness after it.
  - Withheld and stale final checks produce zero visible approval requests while product questions pass.
  - Both clients present one current request, record one acceptance and add zero requests on reopen.
product_plan_contract: v1
parent: 4C04D5
parent_job: scenario-approval.TBU1
milestone: M1
created: 2026-12-02T18:50:06.119Z
last_modified: 2026-12-02T18:50:06.119Z
---

# Ask operators for scenario approval only after clearance

**Goal:** Keep signoff tied to current independent reviews while real product questions still reach the operator.

**See:** [spec.md](./spec.md) for personas, jobs-to-be-done, and outcomes.

## Work Log

<!-- Progress history, not part of the accepted contract: record scope and decisions above. -->

- 2026-12-02T18:50:06.119Z Started: Created ticket E3QJ69

- 2026-12-02 Reproduced the pre-edit hold with the original imported intake receipt and fresh workspace-bound fixture reviews over the exact shift inputs. Fixed the seed upload and final-probe handling. Both clients passed the review-result-driven controls and the cleared-revision replay. The literal Codex control still displayed one unsupported approval question. Leave this ticket open. [Offline evidence and host limits](evidence.md)

- 2026-12-02 Tightened the held-review eval and reran both native clients. All six product follow-ups appeared on their own turn. Five controls passed. One premature Codex signoff made the runner exit 1. [Captured screens and grading evidence](evidence.md#turn-by-turn-recheck)

- 2026-12-02 Captured the Codex 0.173.0 terminal while the scripted provider was paused mid-response. The premature signoff was already visible. The literal control remains open. [Stream timing and reproducible evidence](evidence.md#codex-01730-shows-the-signoff-during-streaming)

- 2026-12-02 Tested turn interruption on Codex 0.173.0. The ordinary terminal showed one stale signoff. A terminal explicitly attached to an app server showed zero with interruption enabled and one with it disabled. All nine held cases allowed a fresh product question. Both cleared runs recorded one decision and added zero requests on two reopens. Model spend was $0. The ordinary-launch criterion remains open. [Controls and recommendation](evidence.md#codex-can-stop-a-held-turn-when-its-app-server-is-reachable)

- 2026-12-02 Posted the three Codex 0.173.0 terminal controls to the existing upstream turn-completion request. Asked for the ordinary CLI to display the trusted hook's hold reason once, end the turn before another model request, and let the operator continue in the same chat. The ordinary-launch replay remains the closing check. [Upstream request and acceptance test](https://github.com/openai/codex/issues/59305#issuecomment-7365540398)
