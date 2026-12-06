---
id: BSHVDP
slug: preserve-in-flight-approval-compatibility
type: feature
phase: implement
phase_anchors:
  - define-behavior: .project/tickets/BSHVDP-preserve-in-flight-approval-compatibility/spec.md
  - scenario-gate: features/preserve-in-flight-approval-compatibility.feature
  - plan-execution: .project/tickets/BSHVDP-preserve-in-flight-approval-compatibility/impl-plan.md
  - implement: .project/tickets/BSHVDP-preserve-in-flight-approval-compatibility/execution-plan.md
status: in_progress
scope:
  - Preserve eligible older approvals at rollout for features already implementing under their accepted plan.
  - Retire carry-forward on the first observed return to any planning phase.
out_of_scope:
  - Broader guidance migration, host rollout execution, and unobserved manual phase changes.
done_when:
  - Execution and Delivery Checklist honor a matching inventoried approval during uninterrupted implementation.
  - An otherwise identical approval outside the inventory stays pending.
  - An observed return retires eligibility despite unchanged plan bytes, an interrupted phase write, a stale save, or repeated activation.
  - Claude Code and Codex hooks refuse intercepted direct returns and opaque saves on tickets with carried-forward approval, leave the ticket and approval unchanged, and name the supported CLI recovery action.
product_plan_contract: v1
created: 2026-11-23T17:41:44.861Z
last_modified: 2026-11-23T17:41:44.861Z
---

# Preserve valid approvals for in-flight features

**Goal:** Keep eligible older approvals usable until a feature returns to planning, then require fresh approval before it advances.

**See:** [spec.md](./spec.md) for personas, jobs-to-be-done, and outcomes.

## Work Log

<!-- Progress history, not part of the accepted contract: record scope and decisions above. -->

- 2026-11-23T17:41:44.861Z Started: Created ticket BSHVDP

- 2026-12-05: Resumed on the G1C9PP checkpoint. Cross-agent scenario,
  implementation and execution reviews passed. Execution review
  `2eec41ab-9bf4-4818-8945-9579bbb9f81a` was stamped, and the public
  coding-authorization check returned authorized before entry to implementation.
