---
id: NC3PZV
slug: evaluate-scenario-guidance
type: feature
phase: intake
status: in_progress
scope:
  - Map author, reviewer, user and evaluator instructions from the approved intake handoff through scenario acceptance on Claude Code and Codex.
  - Compare individual passages and their downstream references using saved evidence and matched trials.
  - Tighten drafting guidance and remove low-value material from the author path using the two-host evaluation results.
out_of_scope:
  - Changing review order, changing human approval timing, or evaluating later BDD phases.
done_when:
  - Each in-scope section has a recipient, trigger, expected action and per-host delivery evidence or a documented evidence gap.
  - Each decision links to a resulting artifact, verdict or exchange and records keep, shorten, cut or test again.
  - Proposed cuts pass a matched two-host comparison and a relevant unseen feature before recommendation.
product_plan_contract: v1
parent: 4C04D5
parent_job: scenario-approval.SWM2
milestone: M3
created: 2026-11-30T13:26:22.518Z
last_modified: 2026-11-30T13:26:22.518Z
parent_contract_digest: 3b0ff8488de3d3d4747297a2528713205e107e1309f27ba5470b67fbe9897a09
---

# Identify which scenario guidance helps maintainers improve Claude and Codex workflows

**Goal:** Give maintainers a phase-by-phase record of which guidance reaches each host, what it changes in the work, and which passages to keep, shorten, cut or test again.

**See:** [spec.md](./spec.md) for personas, jobs-to-be-done, and outcomes.

## Current work

The [phase map](phase-map.md) identifies who receives each prompt and what they produce. The [passage scorecard](../../../experiments/harbor/scenario/guidance-section-scorecard.md) records per-host evidence and decisions. Keep the worked OAuth tagging example and the planning guide’s worked ledger. The [template comparison](../../../experiments/harbor/scenario/ledger-template-scorecard.md) retained the heading, exposed the source path and shortened its instructions.

The [final Claude shift run](../../../experiments/harbor/scenario/guidance-section-scorecard.md#final-claude-run-on-the-m3-guides) caught all 10 hidden bugs. Seventeen specialist change requests exhausted the budget before general review or user acceptance. The last two save objections identified real gaps. Giving the specialist one prior finding helped it check a repair on shift, but both equipment reviewers given the comment missed a different loan-file defect. Keep the current specialist dispatch. [Equipment transfer](../../../experiments/harbor/scenario/guidance-section-scorecard.md#does-one-earlier-finding-transfer-to-the-equipment-loan-review)

## Work Log

<!-- Progress history, not part of the accepted contract: record scope and decisions above. -->

- 2026-11-30T13:26:22.518Z Started: Created ticket NC3PZV

- 2026-11-30 Linked the existing equipment trials and focused ledger comparison to M3 and recorded the phase-by-phase inventory.
- 2026-11-30 Traced phase handoffs through the packet builder and checked 86 completed scenario-workflow reviews. The [dispatch inventory](phase-map.md#what-the-coordinator-actually-sends) records per-host context omissions, inherited child-ticket files, downstream plan packets and conditional skill routes.
- 2026-11-30 Added the [guide inventory](guide-map.md), checked returned text in twelve author traces, and compared guide inclusion in four local planning-review packets.
- 2026-11-30 Ranked the [define-behavior passages](../../../experiments/harbor/scenario/guidance-section-scorecard.md#define-behavior-passage-ratings) against the saved author trials, reviewer evaluations and current skill research. Selected the template heading for the first comparison.
- 2026-11-30 Implemented the requested drafting changes and moved the specialist and gate procedures to phase-specific references. On the unseen print-recovery ticket an unqualified choice advanced too early. The corrected wording held the ticket in define-behavior on both hosts and allowed approved per-order outcomes to advance. [Draft and reminder replays](../../../experiments/harbor/scenario/draft-replay-scorecard.md)
- 2026-11-30 Kept the full shared rubric after comparing real first drafts. The compact author prompt missed a whitespace-only borrower case. The [rubric comparison](../../../experiments/harbor/scenario/author-rubric-comparison.md) records both the equipment regression and the retry transfer improvement.
- 2026-11-30 Verified discovery of the moved procedures on both hosts. Native shift drafts caught all ten hidden bugs in all four runs. Codex completed the split workflow with both reviews current. Claude returned to specialist review after a general change request and reached its budget cutoff before acceptance. [Gate runs and limits](../../../experiments/harbor/scenario/gate-procedure-split-scorecard.md)
- 2026-11-30 Replayed the fingerprint-matched shift draft at specialist round 12. All six fresh Claude first repairs caught the overwrite, three with original feedback alone and three with observed results added. The historical next repair missed it. Kept the original feedback and closed this wording trial. [Matched replay](../../../experiments/harbor/scenario/gate-procedure-split-scorecard.md#does-showing-claude-the-observed-failure-improve-its-first-repair)
- 2026-11-30 Replayed CSV round five with and without the previous public review exchanges. Both groups caught the missing output file in all three first repairs. Closed the history comparison at its preselected tie condition. [CSV history result](../../../experiments/harbor/scenario/reviewer-feedback-audit.md#does-earlier-review-history-explain-the-missing-csv-output-assertion)
- 2026-11-30 Retained the drafting guide’s 359-byte worked checklist for M3. It reached 12/12 equipment authors and the planning example reached 1/12. The locker removal trial passed with the template available. Further deletion testing is deferred unless the examples diverge or their upkeep becomes costly. [Decision and evidence](../../../experiments/harbor/scenario/guidance-section-scorecard.md#remaining-evidence-gaps)
- 2026-11-30 Finished the planning-style comparison on eight new drafts and recorded the final native Claude shift trial. The passage decisions are up for review in [draft PR 8719](https://github.com/ArcadeAI/safeword/pull/8719). Claude approval remains open.
