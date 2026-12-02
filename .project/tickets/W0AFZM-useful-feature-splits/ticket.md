---
id: W0AFZM
slug: useful-feature-splits
type: task
phase: done
status: done
created: 2026-12-01T16:41:52.042Z
last_modified: 2026-12-02T06:01:35.219Z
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

**Adopt a numbered owner decision before entering scenario review.** Claude and Codex offered the intended tickets and waited on both the library feature and the previously unseen garden. Both advanced the clarified parcel lookup and the coherent 16-scenario fare-card feature without asking to split. The original parcel control also recorded one unrelated Codex interruption over a missing surface definition. Replace the Phase 2 count-or-clusters rule with the tested exit step. [Final trial and receipts](phase-exit/results.md)

The [wording trial](findings.md) established the distinction between useful workflows and scenario count. The [placement trial](placement/results.md) established that seeing a paragraph alone could still let both authors advance before the owner chose.

After owners answered, both hosts kept one reviewable ticket in every decline trial. One of four split trials produced two children the reviewer could open. [Follow-up results and eight native sessions](owner-replies/results.md)

With the split command installed, both hosts used it on the garden and unseen crew feature. All ten children from complete plans entered the local review-packet check. Both incomplete garden tickets stopped safely. [Native command-adoption trial](command-adoption/results.md)

## Work Log

<!-- Progress history, not part of the accepted contract: record scope and decisions above. -->

- 2026-12-01T16:41:52.042Z Started: Created ticket W0AFZM
- 2026-12-01 Froze the four cases, owner decisions, one-row treatment and grading in [the protocol](protocol.md). The initial local-CLI pilot exposed an incomplete intake fixture. Added the approved scope fields and restarted the scored pairs in fresh workspaces.
- 2026-12-01 Scored 12 corrected ordinary resumes. One Codex fare-card author received the numeric trigger and stopped. No ordinary library author received the passage or asked about splitting the three workflows. Direct fare-card and shelf pairs finished on both hosts.
- 2026-12-01 Graded all 24 main-case turns before opening the reserved museum fixture. With direct delivery the candidate avoided both fare-card interruptions, offered all three library workflows on both hosts, and preserved the shelf control. The current library Codex author recovered from a provider capacity retry and offered the three workflows. The current Claude author counted six and skipped them. Starting the fresh museum transfer with both frozen arms.
- 2026-12-01 One ordinary Codex museum baseline timed out after provider retries. It had read the inputs and produced no split decision. Preserved its [partial receipt](evidence/attempts/ordinary-museum-codex-current-timeout.json) and started a fresh run with the same inputs, host settings and stopping condition.
- 2026-12-01T17:43:46.242Z Completed the museum transfer and verified all 32 matched first-turn receipts, source and prompt hashes, scenario counts and held-out launch ordering. Retained the timed-out attempt and excluded 12 incomplete-fixture pilot sessions. Recorded the wording result and the ordinary-delivery gap for M3.
- 2026-12-01T18:05:12.339Z Verified eight new linked versus inline ordinary resumes across both hosts. The shelf control passed. The library consent checkpoint failed on both inline hosts, ending the trial before the reserved garden case. [Placement protocol and results](placement/results.md)
- 2026-12-01T19:33:28.962Z Completed 20 numbered-step comparison sessions, including the separately scored surface-catalog diagnosis, unseen garden transfer and 16-scenario control. Applied the tested phase-exit step and removed the numeric trigger from the source guides. [Decisions and receipts](phase-exit/results.md)
- 2026-12-01T19:34:21.320Z Verified the source and six host or bundled copies, all five generated surfaces, 281 mirror pairs and 11 contracts. The five targeted CLI suites passed all 98 tests. The adjacent M3 owner-choice guidance is present in every copy.
- 2026-12-01T20:06:40.172Z Pushed the numbered-step change at e3aa8ebaf, then tested both owner replies on both hosts with compact and complete plans. Replayed all eight saved results through the review packet builder and isolated both Codex handoff failures on disposable copies. [Post-reply results](owner-replies/results.md)
- 2026-12-01T20:30:47.229Z Added the local `ticket split` command. Replayed the saved compact and complete garden inputs through both packaged CLIs. Each rejected the incomplete plan before changing ticket files and returned two reviewable children for the complete plan, with the same IDs on retry. The [acceptance tests](../../../packages/cli/tests/commands/ticket-split.test.ts) cover write failure, process interruption and a second writer’s edit. Run `scripts/dev bun run test tests/commands/ticket-split.test.ts` from the checkout. This check exercised packaged commands directly. Agent choice and tracker-backed creation remain separate from these results.
- 2026-12-01T20:49:55.449Z Reproduced a missing child test ledger during final publication and added a regression that requires rollback. TypeScript, lint, generated surfaces, parity and the packaged garden checks passed. The full CLI suite recorded 12,347 passes and four failures. The two reviewer fallback checks and the plan-repair scenario passed in the focused rerun. The OpenCode host-contract test still timed out at `opencode-ai@1.18.23 debug config`, including in an isolated copy of the pre-change revision d9629090b.
- 2026-12-01T20:57:20.336Z Ran six fresh two-turn author sessions at 79d94767b. Checked guide delivery, actual invocation, the first-turn consent boundary, the saved tickets and independent packet preparation. Codex tried M1 on the incomplete plan and the command refused it. On the unseen M4 plan both hosts delivered three reviewable children. [Receipts and reproduction](command-adoption/results.md)
- 2026-12-01T21:34:16.700Z Replayed the matched trials and all six command-adoption sessions. Fixed recovery after a competing edit and checked scenario titles against each assigned rule. Both packaged runtimes passed the garden and crew checks, the focused CLI suite passed all 12 tests, and the independent second review approved the repair. [Review and reproduction](quality-review.md)
- 2026-12-02T05:46:54.943Z Resumed both original compact garden sessions with “Use M2.” Codex created two reviewable M2 children and preserved all four scenarios. Claude saved the M2 assignments and stopped for approval of milestone wording. [Results, receipts and replay](milestone-reply/results.md)
- 2026-12-02T06:01:35.219Z Compared the supplied-milestone wording in eight matched native sessions. Claude finished the settled split under the candidate. Codex finished under both wordings. Both hosts preserved the open alert-timing decision. Adopted the tested instruction. [Comparison and receipts](milestone-guidance/results.md)
- 2026-12-02 Replayed four fresh studio handoffs with only “Use M2.” as the owner reply. Both hosts found the assigned guide and produced the two correct M2 tickets under both wordings. All eight child review packets opened. [Studio receipts and reproduction](studio-transfer/results.md)
- 2026-12-02 The fresh Claude shift trial reached a scope decision after seven specialist change requests. The relay asks whether the old schedule must survive when a save is killed halfway through. [Checkpoint and reproduction](shift-handoff/results.md)
- 2026-12-02 Continued the same Claude shift run with the delegated decision to preserve old shifts after a mid-save crash. The spec matched that amendment. Four more specialist change requests took the run to its budget cutoff, with zero owner acceptance requests. [Terminal result and remaining fault](shift-handoff/results.md)
- 2026-12-02 Killed two fixture writers during an unfinished shift save and reopened the schedule in fresh processes. Requiring only the original shifts rejected early publication and accepted the staged save. A kill after replacement preserved the completed assignment. [Focused test and results](shift-handoff/results.md#does-the-mid-save-expectation-catch-a-bad-writer)
- 2026-12-02 Ran the corrected crash example through native review. The specialist approved both sides of the save boundary on the sixth attempt. The general review surfaced a separate question about the command result after a final disk-sync failure. [Corrected handoff and checkpoint](shift-handoff/corrected/results.md)
- 2026-12-02 Resumed the same Claude conversation with the approved final-sync decision. The saved scenario reports failure, says the shift is visible and advises checking before retrying. The specialist requested four further changes on the amended contract. The cutoff interrupted a fifth review at $2.9108 total, before general clearance or an owner approval request. [Recovered trial, verifier and saved scenarios](shift-handoff/corrected/results.md)
