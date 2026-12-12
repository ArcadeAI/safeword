---
id: NXRMKV
slug: approve-reviewed-scenarios-in-chat
type: feature
phase: implement
phase_anchors:
  - define-behavior: .project/tickets/NXRMKV-approve-reviewed-scenarios-in-chat/spec.md
  - scenario-gate: features/approve-reviewed-scenarios-in-chat.feature
  - plan-execution: .project/tickets/NXRMKV-approve-reviewed-scenarios-in-chat/impl-plan.md
  - implement: .project/tickets/NXRMKV-approve-reviewed-scenarios-in-chat/execution-plan.md
status: in_progress
scope:
  - Answer the reviewed scenario question directly in the same local Claude Code or Codex CLI conversation.
  - Keep authenticated review, the existing approval record and full-phrase compatibility for previously presented requests.
out_of_scope:
  - Cross-chat recovery, withdrawal, clarification holds, equivalent decisions after re-review and installation migration are tracked in issue 9439.
  - Other hosts, cloud execution and merge authority.
done_when:
  - A direct affirmative to the displayed, current reviewed question saves one approval and permits planning on both local CLIs.
  - The same affirmative to an intervening question saves no approval and planning remains blocked.
  - A quoted question, a conditional answer, a different chat or a stale review cannot grant short-reply approval.
product_plan_contract: v1
parent: 4C04D5
parent_job: scenario-approval.TBU1
milestone: M1
created: 2026-12-07T00:29:20.746Z
last_modified: 2026-12-07T00:29:20.746Z
parent_contract_digest: 7d53d2272b40ebeb7d502cb4a2e4b81746f11218eff69bfb4f33fd7ac8f79423
---

# Approve reviewed scenarios in the existing chat

**Goal:** Let a builder approve the reviewed scenarios by answering the question in the same chat.

**See:** [spec.md](./spec.md) for personas, jobs-to-be-done, and outcomes.

## Work Log

<!-- Progress history, not part of the accepted contract: record scope and decisions above. -->

- 2026-12-07T00:29:20.746Z Started: Created ticket NXRMKV
- 2026-12-07T00:34:27.635Z Phase: intake → define-behavior

- Saved nine scenarios for independent review.
- Reopened scenario definition after local Claude Code and Codex trials. Both prototypes recorded one decision for each of two independently prepared phrasings. Claude initially acknowledged the reply without naming the saved decision. The revised scenarios require explicit confirmation after verification. Production proof remains outstanding.
- Human decision: operator approved the reviewed scenarios. Specialist a1db35b6-6353-4c87-a924-dfe98f6ecca0, general 90c102ba-2aea-4f7e-817c-07c71f287706.
- Human decision: operator approved the reviewed scenarios. Specialist d1be1cd5-3e5a-4d1f-8969-a3909f02b32b, general d56b20a6-74a3-4967-8bb3-3a88d4e96c85.
- Human decision: operator approved the reviewed scenarios. Specialist 826e6543-a4d7-4720-a2ed-26e10f14bf09, general 22fbd988-111d-42df-a8bc-89da64c2e39c.
- Implementation scope: a scenario clarification pauses edits to the plan and forward phase transitions. Independent review and plan approval keep their existing authority. A completed review alone cannot advance the held ticket.
- 2026-12-08: The builder chose to pause the entire plan acceptance and advance operation while a scenario clarification is outstanding. Reviews may finish. Keeping the original choice reuses scenario consent; a changed choice goes through review.

- 2026-12-12: The builder narrowed the first release to a direct reply in the owning conversation. The earlier approved plans and their test history remain available. [Follow-up #9439](https://github.com/ArcadeAI/safeword/issues/9439) owns the deferred scenarios.
