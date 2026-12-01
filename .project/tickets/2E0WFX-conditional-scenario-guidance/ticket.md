---
id: 2E0WFX
slug: conditional-scenario-guidance
type: task
phase: intake
status: in_progress
created: 2026-12-01T16:41:52.104Z
last_modified: 2026-12-01T16:41:52.104Z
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

## Work Log

<!-- Progress history, not part of the accepted contract: record scope and decisions above. -->

- 2026-12-01T16:41:52.104Z Started: Created ticket 2E0WFX
