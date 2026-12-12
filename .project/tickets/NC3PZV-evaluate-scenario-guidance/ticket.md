---
id: NC3PZV
slug: evaluate-scenario-guidance
type: feature
phase: done
phase_anchors:
  - 'define-behavior: .project/tickets/NC3PZV-evaluate-scenario-guidance/spec.md'
  - scenario-gate: features/evaluate-scenario-guidance.feature
  - plan-implementation: features/evaluate-scenario-guidance.feature
  - plan-execution: .project/tickets/NC3PZV-evaluate-scenario-guidance/impl-plan.md
  - implement: .project/tickets/NC3PZV-evaluate-scenario-guidance/execution-plan.md
  - verify: .project/tickets/NC3PZV-evaluate-scenario-guidance/test-definitions.md
  - done: .project/tickets/NC3PZV-evaluate-scenario-guidance/verify.md
status: done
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
last_modified: 2026-12-06T01:39:09.258Z
parent_contract_digest: 4fcd8d61a2b71b47d15356c840d3bb19645938798e46b791cd77cf3507fd474b
---

# Identify which scenario guidance helps maintainers improve Claude and Codex workflows

**Goal:** Give maintainers a phase-by-phase record of which guidance reaches each host, what it changes in the work, and which passages to keep, shorten, cut or test again.

**See:** [spec.md](./spec.md) for personas, jobs-to-be-done, and outcomes.

## Current work

The [phase map](phase-map.md) identifies who receives each prompt and what they produce. The [passage scorecard](../../../experiments/harbor/scenario/guidance-section-scorecard.md) records per-host evidence and decisions. Keep the worked OAuth tagging example and the planning guide’s worked ledger. The [template comparison](../../../experiments/harbor/scenario/ledger-template-scorecard.md) retained the heading, exposed the source path and shortened its instructions.

The [final Claude shift run](../../../experiments/harbor/scenario/guidance-section-scorecard.md#final-claude-run-on-the-m3-guides) caught all 10 hidden bugs. Seventeen specialist change requests exhausted the budget before general review or user acceptance. The last two save objections identified real gaps. Giving the specialist one prior finding helped it check a repair on shift, but both equipment reviewers given the comment missed a different loan-file defect. Keep the current specialist dispatch. [Equipment transfer](../../../experiments/harbor/scenario/guidance-section-scorecard.md#does-one-earlier-finding-transfer-to-the-equipment-loan-review)

## M3 work plan

1. **Reconcile the inventory with the scorecard.** Walk the handbook, explicit command entries, BDD resume and phase files, both review-spec modes, planning and testing references, ledger template, host hook prompts, assembled reviewer prompts, user handoff and conditional recovery routes. Trace Claude and Codex copies to their source. For each in-scope section record who receives it, when it should and should not appear, what action would prove its value, the evidence for each host, and the decision. Link existing results first. A guide name in output establishes discoverability only. For an unresolved row, name the missing observation and the smallest test that could change the decision. The [phase map](phase-map.md) and [guide map](guide-map.md) are the starting inventory.
2. **Test the Phase 2 split suggestion first.** [W0AFZM](../W0AFZM-useful-feature-splits/ticket.md). Compare the current count-or-clusters instruction with a version that suggests a split for independently useful workflows. Use one coherent 16-scenario feature, a shorter feature with three independent workflows, and a small coherent feature. Start both hosts from ordinary resume. Record whether they saw the passage, what split they proposed, and whether they waited for the user before changing tickets. If neither reads it, use a direct-delivery comparison to measure wording separately from discovery. Confirm a proposed cutoff removal on an unseen feature before editing.
3. **Check the remaining conditional routes.** [2E0WFX](../2E0WFX-conditional-scenario-guidance/ticket.md). Start with saved traces and deterministic hook or packet fixtures. Pair missing versus current spec-review evidence with the gate enabled, and check the disabled case. Compare an unresolved owner choice with a settled one, observing both the question and any elicit invocation. Check manual BDD entry versus resume, and Authoring mode versus the explicit review command. Check the post-edit reminder on relevant and irrelevant edits, testing-guide delivery for a proof-level decision, and reviewer recovery on an exhausted versus ordinary review. Cite the named route and the resulting behavior separately. Use new model calls where source or fixture checks cannot decide a proposed edit.
4. **Resolve existing and proposed cuts.** Reconcile each source edit in the PR with a matched comparison on both hosts and an unseen feature that needs the passage. Record passages tested together as a combined result. Reopen an individual rubric paragraph, the OAuth example, or a hook sentence only for a specific proposed change with a known bad case and a clean counterpart. Keep the shared rubric and both worked ledgers on existing evidence. A tie, skipped passage or regression on either host cannot justify deleting it.
5. **Verify and close.** Apply supported edits in source templates, regenerate affected host files, and rerun applicable parity, harness and workflow checks. Resolve the seven independent-review comments or record their disposition. Triage PR failures against the stack base, fix failures attributable to M3, and record inherited blockers separately. Check the final scorecard against the ticket and parent rules. Record Claude's observed end-to-end limit and preserve review routing and approval timing. Track fresh approval convergence and native signoff separately. Bring the stacked draft PR back for review with the final decisions and evidence gaps.

## Work Log

- 2026-12-05 — The owner was told that moved Claude lost the café fractional-size example during review and added a conflict-message wording requirement on shift. The owner replied “keep it there.” Keep the specialist instructions in the review guide. The traces still lack a review-time read on both hosts. This decision addresses placement only.

- 2026-12-05 — Implemented the offline evidence checker after independent approval of both plans. All 37 Examples from the nine approved scenarios executed. The [guidance scorecard](../../../experiments/harbor/scenario/guidance-section-scorecard.md#matched-native-placement-results) incorporates the owner's eight native comparisons, all cutoffs, graded drafts, reviewer outcomes, usage and operator questions. Only the owner launched and graded these trials. The four moved authors read the procedure before entering review. Claude's café coverage changed during review and only moved Claude imposed conflict-message wording on shift. Record those differences separately from attribution. Retain the accepted location pending the owner's placement decision. The owner is handling the Harbor CI setup.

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
- 2026-12-01 Recorded the seven reviewer findings, the revised guides, the split study’s adoption decision, and CI attribution. [M3 review follow-up](m3-review.md)
- 2026-12-02 Reconciled M1 on the shared base and ran the [owner-amended shift trial](../W0AFZM-useful-feature-splits/shift-handoff/corrected/results.md#reconciled-m1-and-m3-trial). Both reviewers approved, the hook withheld the decision brief, and Claude changed the ticket before asking. One premature request, zero acceptances, $1.6479. Keep the full handoff open. [Independent review](m3-review.md#review-after-integrating-the-m1-approval-handoff)
- 2026-12-03 Reconciled the drafting and gate guides with the shared integration. The [paid shift confirmation](../W0AFZM-useful-feature-splits/shift-handoff/corrected/results.md#confirmation-with-the-held-signoff-fix) ended at $2.9047 with no jointly approved version. Claude offered early acceptance during the review loop. The relay forwarded zero approval requests. The separate scripted queue case passed acceptance and both reopens on both clients.
- 2026-12-03T14:19:03.033Z Phase: intake → define-behavior
- Human decision: operator approved the reviewed scenarios. Specialist 8726b1b2-71ea-4eb8-ab35-b962e87cf052, general 80480493-701f-4d56-9079-d172dce7137d.
- 2026-12-05 Advanced from scenario review to implementation planning. The nine accepted scenarios cover both Rules and passed Gherkin lint. No build-only uncertainty requires a spike before planning.
- 2026-12-06T01:39:09.258Z Entered verification after the coverage-aware writer and a fresh reader accepted the full 27-review implementation stamp. The repository Python check remains red under the owner-approved scope. [Review record](m3-review.md) · [Verification](verify.md)

- 2026-12-12 — Closed M3 after checking the saved Claude and Codex evidence, rebuilding the scorecard and running the delivery checks. The specialist instructions stay in the review guide. The [verification record](verify.md) covers the repository checks and the limits of the trials.
