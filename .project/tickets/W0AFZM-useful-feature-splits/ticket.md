---
id: W0AFZM
slug: useful-feature-splits
type: task
phase: done
status: done
created: 2026-12-01T16:41:52.042Z
last_modified: 2026-12-01T17:43:46.242Z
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

## Decision

**Test again before changing the shipped rule.** Direct delivery favored the independently useful workflows trigger on both hosts. It produced the expected decision in 8/8 host–case observations, including the reserved transfer. The current wording did so in 5/8. Only one of 16 ordinary resumes returned the trigger. All eight ordinary library and museum turns missed the useful split. All ten authors who asked waited for consent before restructuring. [Findings and per-host receipts](findings.md) · [Protocol](protocol.md)

## Work Log

<!-- Progress history, not part of the accepted contract: record scope and decisions above. -->

- 2026-12-01T16:41:52.042Z Started: Created ticket W0AFZM
- 2026-12-01 Froze the four cases, owner decisions, one-row treatment and grading in [the protocol](protocol.md). The initial local-CLI pilot exposed an incomplete intake fixture. Added the approved scope fields and restarted the scored pairs in fresh workspaces.
- 2026-12-01 Scored 12 corrected ordinary resumes. One Codex fare-card author received the numeric trigger and stopped. No ordinary library author received the passage or asked about splitting the three workflows. Direct fare-card and shelf pairs finished on both hosts.
- 2026-12-01 Graded all 24 main-case turns before opening the reserved museum fixture. With direct delivery the candidate avoided both fare-card interruptions, offered all three library workflows on both hosts, and preserved the shelf control. The current library Codex author recovered from a provider capacity retry and offered the three workflows. The current Claude author counted six and skipped them. Starting the fresh museum transfer with both frozen arms.
- 2026-12-01 One ordinary Codex museum baseline timed out after provider retries. It had read the inputs and produced no split decision. Preserved its [partial receipt](evidence/attempts/ordinary-museum-codex-current-timeout.json) and started a fresh run with the same inputs, host settings and stopping condition.
- 2026-12-01T17:43:46.242Z Completed the museum transfer and verified all 32 matched first-turn receipts, source and prompt hashes, scenario counts and held-out launch ordering. Retained the timed-out attempt and excluded 12 incomplete-fixture pilot sessions. Recorded the wording result and the ordinary-delivery gap for M3.
