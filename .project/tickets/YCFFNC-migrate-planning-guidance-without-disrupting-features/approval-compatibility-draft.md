# Impl Plan: Preserve approvals for in-flight features during migration

**Status:** draft for the approval compatibility slice. The full YCFFNC Implementation Plan remains open.
**Planned on:** 2026-11-23

## Approach

At coordinated activation, the project records which tickets are already implementing or later against an accepted plan. Execution and Delivery Checklist readers use that record to continue honoring the matching approval. The first return to planning ends eligibility. G1C9PP owns approval against the current reviewed plan and context.

The highest-risk assumption is that activation can identify accepted in-flight work using existing evidence. The proving scenario starts with the reproduced Delivery Checklist failure, then contrasts continuous implementation with a return to planning and unchanged plan bytes. Public CLI integration checks exercise persisted eligibility and both approval readers. They do not establish real-host rollout.

A builder continuing accepted work should see the original approval recognized. A builder returning to planning sees the current approval requirement and can still inspect the prior decision and test evidence.

The old approval currently becomes pending in the reproduced checklist case. The compatibility record and consumption rule below are proposed. Broader YCFFNC guidance migration and host delivery still need their own approach and evidence in this plan before the full feature can be approved.

## Decisions

- At activation, inventory tickets already in implementation or later. A continuation record binds the project, ticket, accepted contract, exact accepted plan digest and existing approval identity where the human gate was enabled. A phase label or an unverified claim alone cannot establish eligibility.
- Record the inventory once at the coordinated activation boundary. Retry from the same inventory and preserve omissions. If activation cannot complete the record atomically, keep the previous workflow active until the record is complete. Missing or contradictory evidence stays unresolved with a ticket-specific recovery action.
- Consume eligibility permanently on the first return from implementation or later to any planning phase, including a sequencing-only return to Execution Planning with unchanged plan bytes. Under TBU2.R17, a ticket still on an older contract converts through Implementation Planning before entering Execution Planning. Preserve the old approval as history.
- Route inventoried returns through the CLI. Persist an idempotent retirement entry in the existing approval ledger before replacing the ticket. If the ledger write fails, leave the phase untouched. If the phase write fails or a stale save restores the previous phase, retry the phase transition without restoring eligibility. Report retirement and the outstanding phase change separately.
- Native hooks redirect intercepted direct returns to the CLI and refuse opaque saves to inventoried tickets while approval is carried forward. A reconstructable ordinary edit can continue. After retirement, a stale save can change the ticket but cannot change approval eligibility. The existing PostToolUse log is supporting history.
- Apply the continuation decision to the shared execution and checklist approval lookup. It cannot grant new scope or merge authority. Retain the existing plan digest check so an edited plan cannot inherit the recorded approval.
- A current-phase heuristic is cheaper but cannot distinguish continuous implementation from a ticket that reopened and advanced again. Requiring everyone to reapprove would interrupt work the parent contract preserves. A recorded activation boundary meets both requirements.
- Rollout and rollback: activate with G1C9PP on a coordinated revision. Keep legacy decisions readable. Resume interrupted activation from the same inventory. Roll back only to a version that records returns to planning and preserves retirement. If no such version is available, keep activation pending until the recovery path is decided.

### Architecture applicability

Architecture applicability: execution and checklist admission share one compatibility decision at the existing approval lookup.

### Data applicability

Data applicability: the existing approval ledger is authoritative for the original decision and retirement. The activation record holds the eligibility inventory and references the original approval. Retirement binds the same rollout entry, ticket and approval identity. The ticket records the phase.

Measurement applicability: skip: the compatibility rule promises correct state transitions with no quantitative target.

## Design alignment

Parent TBU1.R15 preserves accepted work already in implementation until its first return to planning. TBU1.R16 requires a current human approval after that return where enabled. YCFFNC R1 owns rollout compatibility. FB6XGT supplies the reopen regression with identical plan bytes.

## Known deviations

Ticket-local retirement failed a disposable filesystem fixture. An ordinary stale save erased both the phase and the retirement marker after atomic replacement. A second disposable fixture preserved retirement by writing it to the ledger first. These fixtures exercise write ordering. Installed CLI and host proof remain pending.

The failing checklist test establishes a compatibility gap in the unactivated G1C9PP candidate. The full YCFFNC plan and independent review remain pending.

## Doc impact

Explain how an already-started ticket retains an older approval and why a return to planning can require a new one.

## Assessment triggers

Reassess before rollout if accepted contract or approval evidence cannot be resolved for existing tickets, if any return path can miss retirement, or if retry can re-enroll a ticket whose eligibility ended.

### Accepted rollout boundary

The CLI can retire eligibility in its atomic ticket replacement. Native hooks can enforce the same transition when they receive complete proposed content or a reconstructable delta. The current hook explicitly permits saves without either. A manual round trip back to the original phase can also leave the same final bytes and no durable evidence.

On November 23 the user approved requiring an observed return. For inventoried tickets, the CLI is the supported return path. Unobserved manual phase edits are outside that flow.

The unchanged in-flight ticket retains its exact approval. A CLI return retires it even when the plan stays byte-identical, including when the requested destination is Execution Planning. A direct intercepted return and an opaque save on a ticket carrying approval name the CLI recovery action. An interrupted return and repeated activation cannot revive a retired approval.

Activation is project-wide. Every participating writer must preserve retirement. A host that cannot safely write inventoried tickets may inspect them and use an enforcing CLI for returns. Ordinary edits require a host that exposes reconstructable content. If a participating host can write the shared ticket without those controls, leave project activation pending.

Before activation, interrupt a return after the ledger write but before the phase update and verify the old approval is already unusable. Then let a stale native save restore the former ticket contents and verify both approval readers still honor retirement. Converting an older contract through Implementation Planning before Execution Planning is target behavior and needs a public boundary test.

### Proof ownership

Executable RED review `3d446e2e-e49a-49b3-b7cc-815010adefa1` rejected the existing checklist test as compatibility proof. The fixture omits the implementation phase, rollout inventory, and return action. Retain that failure as diagnostic evidence.

Use the existing resume and return scenarios for the authorized proof. Compare an inventoried ticket before and after activation with a ticket in the same phase with the same valid legacy approval but omitted from the inventory. Then drive the real return command with byte-identical plans, interrupt after retirement, restore the stale ticket contents, and assert that both public approval readers still require renewed approval. Check that the uninterrupted control remains eligible and the retired approval remains readable as history.
