---
id: W0AFZM
slug: useful-feature-splits
type: task
phase: intake
status: in_progress
created: 2026-12-01T16:41:52.042Z
last_modified: 2026-12-01T16:41:52.042Z
---

# Suggest useful feature splits for authors

**Goal:** Determine when Claude and Codex should suggest splitting a feature during Define Behavior.

**Why:** A numeric cutoff can interrupt a coherent feature or miss independently useful workflows.

## M3 assignment

Step 2 of [NC3PZV’s remaining M3 work](../NC3PZV-evaluate-scenario-guidance/ticket.md#remaining-m3-work), part of epic 4C04D5.

Compare the current count-or-clusters rule in `packages/cli/templates/skills/bdd/SPLITTING.md` with wording based on independently useful workflows. Freeze the author request, host settings, approved inputs and scoring rules within each pair.

- Start both Claude and Codex from ordinary Phase 2 resume. Use a coherent 16-scenario feature, a shorter feature with three independent workflows and a small coherent control. Define the expected split and user decision for each before launch.
- Record actual guide delivery, the proposed split and its reasoning, user interruptions, and whether the agent waits for consent before creating or changing tickets. If exposure is missing, test direct delivery separately.
- Confirm any proposed cut on an unseen triggering feature on both hosts. Record keep, shorten, cut or test again, with per-host receipts and limits.

Save the findings and evidence links in this ticket directory so the M3 scorecard can cite them.

## Work Log

<!-- Progress history, not part of the accepted contract: record scope and decisions above. -->

- 2026-12-01T16:41:52.042Z Started: Created ticket W0AFZM
