---
id: EY0H4T
slug: credit-complete-reviews
type: feature
phase: implement
phase_anchors:
  - scenario-gate: features/credit-complete-reviews.feature
  - plan-implementation: features/credit-complete-reviews.feature
  - plan-execution: .project/tickets/EY0H4T-credit-complete-reviews/impl-plan.md
  - implement: .project/tickets/EY0H4T-credit-complete-reviews/execution-plan.md
status: in_progress
scope:
  - Credit bounded independent implementation reviews whose combined current coverage satisfies the existing implementation gate.
  - Let the maintainer finish and resume a review without managing portions, including after merging main into the same branch.
out_of_scope:
  - Sending a replacement for a review whose delivery is uncertain, including device authentication for that purpose.
  - Changing review policy, independence, human acceptance, or merge authority.
done_when:
  - A complete set can pass through the implementation gate and be checked again on resume.
  - An incomplete, stale, rejected, or ineligible set reports the remaining work and cannot pass.
  - Resuming shows progress and completes eligible reviews without duplicate submissions or manual review IDs.
  - After merging main, each repeat review is explained before dispatch and eligible approvals survive a verified identical comparison.
product_plan_contract: v1
created: 2026-12-05T23:37:25.432Z
last_modified: 2026-12-05T23:37:25.432Z
---

# Let maintainers finish reviews of large changes

**Goal:** Let independently reviewed portions of one implementation together cover the full change before phase exit.

**See:** [spec.md](./spec.md) for personas, jobs-to-be-done, and outcomes.

## Work Log

- 2026-12-08 Alex retained the Cursor ordering regression and existing host observations and withdrew further live cross-host timing trials. The oversized submission is an existing regression with no observed historical failure. Other missing or stale proofs stay open. Complete independent coverage, invalidation on edit, and protection against duplicate submissions remain required.

- 2026-12-08 Alex removed the optional paid replacement from scope: “yeah. we dont include any touch id stuff”. This supersedes the December 6 and 7 retry decisions. Keep existing approvals and wait for the original result. Historical controls remain evidence for the retired design only.

- 2026-12-07 Alex approved quiet recovery and an optional single paid retry, relayed by the supervising chat. Finish and resume check the original and display progress. Three chat openings must produce zero prompts and zero resubmissions. Selecting retry shows the possible double charge and requires one verified confirmation for that submission. Another verified surface can collect the confirmation. Closing the request means wait. Reconcile the original before sending and use a counting transport to prove a double click and crash can send at most one replacement. This decision authorizes the design only.

- 2026-12-06 Product decision relayed from the supervising chat: the owner replied “go” to allowing one explicitly authorized retry after a duplicate-cost warning when paid delivery cannot be determined. The ten approved scenarios stand. The reply approves offering this behavior. Each actual retry requires a separate decision for that particular submission.

<!-- Progress history, not part of the accepted contract: record scope and decisions above. -->

- 2026-12-05T23:37:25.432Z Started: Created ticket EY0H4T
- 2026-12-05T23:40:20.510Z Phase: intake → define-behavior
- Human decision: operator approved the reviewed scenarios. Specialist 1f6b6cc6-c72c-4dc9-bca6-f1b7ebc1b9c7, general c4aa56c5-7eba-4fb4-9d4d-643930ce56f3.
- The M3 maintainer reports 266 tracked paths plus the transient fence. The bounded route must account for bun.lock and 18 archives containing 1,125 regular UTF-8 members and one directory, totaling 5,114,241 bytes. No single member exceeds 256 KiB.
- Native coding authorization cleared after Claude approved implementation plan d8393fd9-4e6e-43c0-8b03-74709e57d718 and execution plan cad8358e-9749-4d9c-b219-684546e62bf6.
- The dispatch, archive and bounded follow-up review IDs and entry points are in [dispatch-handoff.md](./dispatch-handoff.md). At `46c89ff54`, the targeted Cucumber lane exercised all nine approved scenarios (14 expanded cases). The compatibility fixture used the released `v2.0.1` writer and reader, verified that its single-review stamp still counts, and checked that only the new reader recognizes a current aggregate stamp. A forged identity and a subsequent source edit both failed verification in the disposable checkout.
- Implementation exit remains open. For “A smaller change still uses one review,” the pre-change release already passes the actor-facing example. The installed `review gate executable-red` reports `EXECUTABLE_RED_GATE_BLOCKED` because it has no trusted failing proof for that scenario. The released behavior is the required compatibility contract. For “An ineligible portion cannot finish the review,” the same gate reports stale declared proof inputs. The ledger retains the original RED history and its independent review finding.
- 2026-12-06 Reopened scenario review. The owner chose to keep the existing one-review behavior as a compatibility regression. Eight scenarios describe the new review behavior. The two earlier approvals above apply to the original nine.
- 2026-12-06 The owner requested two UX examples after 27 approvals lost credit when M3 merged main. The eight-example review is superseded. The previous implementation plan requires a fresh comparison to discard all old approvals. After scenario signoff, revise and review that plan before implementing reuse.
- Human decision: operator approved the reviewed scenarios. Specialist 309dfe11-dfc8-4040-b073-a034e3522253, general 1064f46d-f2e6-4e10-b159-1db109c88d7b.
