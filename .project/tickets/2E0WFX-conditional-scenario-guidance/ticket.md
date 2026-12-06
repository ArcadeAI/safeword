---
id: 2E0WFX
slug: conditional-scenario-guidance
type: task
phase: intake
status: done
created: 2026-12-01T16:41:52.104Z
last_modified: 2026-12-01T18:04:30Z
---

# Deliver conditional guidance when scenario authors need it

**Goal:** Verify when optional Define Behavior and scenario-review guidance reaches Claude and Codex and what changes as a result.

**Why:** An unused reference or unnecessary prompt can hide a missing action or interrupt ordinary drafting.

## M3 assignment

Step 3 of [NC3PZV’s remaining M3 work](../NC3PZV-evaluate-scenario-guidance/ticket.md#remaining-m3-work), part of epic 4C04D5.

Compare expected and actual routing on Claude and Codex. Start with the M3 phase map, guide inventory, saved traces and hook or packet fixtures.

- Check missing and current spec-review evidence with the gate enabled, plus the disabled case. Compare an unresolved owner choice with a settled choice, including whether elicit was invoked and whether the agent waited for the answer.
- Check explicit BDD entry versus ordinary resume, authoring versus the explicit review command, relevant versus irrelevant edits for the post-edit reminder, and proof-level decisions that call for the testing guide.
- Check ordinary review and exhausted review for conditional recovery. Record each host’s trigger, absent-trigger case, delivery evidence and resulting action. Identify missed or unnecessary prompts and cite the smallest test needed for an unresolved decision.
- Use matched model trials when source or deterministic checks cannot settle a proposed edit. Any recommended cut needs a triggered comparison on both hosts and an unseen transfer case.

Save the findings and evidence links in this ticket directory so the M3 scorecard can cite them.

## Decision

Applied the tested step 6 clarification that holds choice-dependent feature scenarios and ledger rows until the owner selects the installation policy. Keep the current proof-guide, optional elicit, hook and recovery routes. The [route-by-route findings](findings.md) link the host traces, controls, limitations and exact candidate wording. The [reproduction instructions](findings.md#reproduction) include the offline evidence check.

## Work Log

<!-- Progress history, not part of the accepted contract: record scope and decisions above. -->

- 2026-12-01T16:41:52.104Z Started: Created ticket 2E0WFX

- 2026-12-01 Reviewed the M3 inventories, saved print and locker drafts, reminder comparison and native shift review results. Separated named guidance, returned passages and saved actions in the [findings](findings.md).
- 2026-12-01 Exercised missing, stale, current and disabled spec-review gates and five post-edit events per host through the shared adapters and packaged entries. Replayed a sealed scenario job through both failed host tiers. [Hook receipts](hook-receipts.json) · [Coordinator receipts](recovery-receipts.json)
- 2026-12-01 Ran the matched testing-guide and elicit comparisons, explicit BDD and review entries, and real coordinator dispatches from both authors. The print trial exposed premature alternative rows even when Claude asked and held the phase. [Trial plan](trial-plan.md) · [Owner evidence](findings.md#owner-choice-and-elicit)
- 2026-12-01T16:58:44Z Completed the artifact-wording comparison and unseen museum transfer. Verified all 34 model records, 36 hook events, coordinator transitions and ticket evidence links. The scorecard recommendation is recorded here for M3 integration. [Decision](findings.md) · [Offline verifier](verify.py)
- 2026-12-01T18:04:30Z Applied step 6, regenerated both plugin copies and synchronized the project copies. Four fresh writable trials matched the expected saved scenarios, ledger rows and phase. All five generated surfaces, 281 parity pairs, 11 contracts and 41 targeted scenario tests passed. [Packaged replay](findings.md#fresh-check-of-the-packaged-wording)
- 2026-12-01 Published the owner-choice rule and four packaged trials in `a7daac81d`. The [M3 review follow-up](../NC3PZV-evaluate-scenario-guidance/m3-review.md) records the independent review and CI comparison.
