# Implementation Plan: Preserve valid approvals for in-flight features

**Status:** planned
**Planned on:** 2026-11-23

## Approach

At coordinated activation, capture the eligible tickets and their existing human approvals. Execution and Delivery Checklist consult the same eligibility rule. The return command retires the inventoried approval in the existing ledger before updating the ticket phase. Claude Code and Codex direct intercepted returns and opaque saves on eligible tickets to that command.

The riskiest assumption is that we can identify the accepted plan and approval for existing work. First prove the installed resume path with an eligible ticket and an otherwise identical ticket omitted from the inventory. Public CLI integration covers approval readers, actual return, interruption, and retry. Native proof covers the two host refusal paths and an ordinary-save control. A disposable stale-save fixture supports ordering only.

The Technical Builder continues without a second request while the previously accepted approval still applies. On return, the old decision stays readable and both readers identify the need for fresh approval. An interrupted return gives the builder a single retry action.

## Decisions

- Inventory tickets in `implement` or `verify`. Exclude planning phases and completed tickets. Read the accepted contract from the authenticated prior planning receipt. Require its exact accepted plan digest to match the current plan and the latest applicable pre-activation human approval event to be approved for that ticket and digest. Record the receipt and approval event identities. An unresolved ticket cannot carry forward. Both readers report approval pending and direct the builder to return to Implementation Planning for a current review and approval.
- Use CLI return for inventoried tickets. Record retirement for that exact inventory and approval in the existing ledger under its write lock before replacing the ticket. A failed retirement leaves the phase untouched. An interrupted phase write can be retried without adding a second retirement or restoring eligibility.
- Route a return to Scenario Review or Implementation Planning to the requested phase. A request for Execution Planning under the older contract returns to Implementation Planning first. A later stale ticket save and repeated activation cannot clear retirement. G1C9PP validates new human decisions against current reviewed context.
- Reject intercepted direct phase returns and opaque saves while carrying the old approval. Save operations on other tickets retain existing checks. An ordinary edit cannot modify ledger authority. Arbitrary unobserved manual phase edits are outside the supported return flow.
- Limit the compatibility lookup to Execution prerequisite and the Delivery Checklist design-approval item. Native hooks read eligibility only to enforce the return path. Approve Plan, completion, closeout, and merge authorization continue under their existing rules. An older design approval cannot satisfy any of those authorities.
- Both approval readers compare the current plan digest with the inventoried digest on every lookup. A plan edited after activation makes the older approval pending in both readers. Test this with an inventoried ticket whose plan changes after activation.
- Activate only with compatible G1C9PP and supported phase writers. Coordinated host activation stays with YCFFNC. Rollback must preserve the inventory and retirement evidence and continue observing returns. Where that cannot be demonstrated, activation stays pending.

### Decision Evidence

The [compatibility draft](../YCFFNC-migrate-planning-guidance-without-disrupting-features/approval-compatibility-draft.md), reviewed November 23 against the G1C9PP candidate based on `648bf222d`, contrasts phase-based lookup, mandatory reapproval, and recorded eligibility. Phase-based lookup cannot distinguish uninterrupted work from a returned ticket. Mandatory reapproval interrupts work protected by the parent contract. The disposable stale-save fixture rules out ticket-local retirement and supports writing the ledger before the phase.

### Architecture applicability

Architecture applicability: approval consumers share one continuation rule at the existing approval lookup. The proposed lifecycle change is recorded in [Retire carried-forward approvals in the ledger](../../architecture/retire-carried-forward-approvals-in-the-ledger.md).

### Data applicability

Data applicability: project-local approval records gain eligibility and retirement evidence.

- Store, relationships, and integrity: use two additive ledger event kinds, activation inventory and approval retirement. One inventory event contains the complete eligible set for the project and rollout contract. Each entry references the ticket, accepted contract, plan digest, and original approval event identity. Retirement is keyed by the ticket and original approval event, independent of inventory version. Exclude retired events from every future inventory. Use the existing ledger lock and fencing mechanism for both writes.
- Ownership and migration: the coordinated activation CLI is the only inventory writer. Hold the existing project approval-ledger lock from the first phase and plan read through inventory publication. Every supported CLI ticket phase writer takes that same lock before reading the phase and holds it through the ticket update, including returns before activation. A return that gets the lock first leaves a planning ticket out of the inventory. A return that gets it after publication observes the inventory and retires the approval before updating the phase. Reuse the existing lock recovery and fencing rules. On contention, report pending and retry without changing the phase or inventory. Commit the complete inventory in one update. After commit, retry reuses it without adding omissions or restoring retired entries.
- Native editor cutover: the pre-write hook cannot hold the CLI ledger lock across a host save. YCFFNC must pause native and other non-locking ticket and plan writers and drain in-flight saves before calling activation. Keep those writers paused until the inventory commits and enforcing hooks are active. If YCFFNC cannot establish that boundary, leave activation pending. The hook's pre-write check alone does not establish a completed drain.
- Source of truth and flow: the ledger is authoritative. Both public readers use the same ledger lookup. Native hooks use that lookup to decide if a write requires the CLI path. Protect ledger mutations through the existing tool boundary and typed CLI. Missing, unreadable, or inconsistent evidence cannot grant eligibility.
- Activation detection and recovery: the coordinated activation CLI writes a project-local compatibility marker under managed Safeword state before committing the ledger inventory. The marker identifies the rollout contract and grants no approval. Hooks read it independently of the ledger. A marker without a complete matching inventory keeps activation pending. Retry completes the same rollout after rechecking eligibility, or reuses the committed inventory. Preserve the marker on rollback and protect it from ordinary intercepted edits.
- Native lookup failure: with the marker present or unreadable, unknown eligibility blocks intercepted returns and opaque ticket saves and names the CLI recovery action. Inspectable ordinary edits that leave the phase intact continue under existing checks. Projects with no marker and no activation inventory retain existing behavior. A readable inventory with a missing marker blocks potentially phase-changing saves until the activation CLI restores it.
- Recovery and retention: retirement commits before the phase change. A failed retirement keeps the ticket untouched. Retry after successful retirement completes the phase write without a duplicate event. Retain original approvals and retirement as history. Unknown event kinds remain authority-inert to older readers. An older writer that cannot consult and maintain retirement must remain inactive for this project after activation. Roll back only to a version that implements this compatibility boundary.
- Compliance: skip: the records remain project-local and the change adds no new collection, external transfer, or retention requirement.

### Measurement applicability

Measurement applicability: skip: acceptance is expressed through observable state transitions with no quantitative target.

## Design alignment

BSHVDP R1 is covered by the inventory and shared reader. Its installed CLI checks run activation from pre-existing ticket, plan, review, and approval records. Compare eligible implementation and verification tickets with a planning ticket, a missing or declined approval, and a mismatched plan. Change a captured ticket before publication and verify the inventory does not activate. Verify the resulting public reader states and recovery action. Fixture evidence controls the legacy inputs and interruption. Coordinated live-host activation remains YCFFNC proof.

BSHVDP R2 is covered by ledger-first retirement. The installed CLI checks each return destination, a failed ledger write with retry guidance, interruption after retirement, stale save, same activation retry, distinct activation after stale restore, and resumption of the interrupted write. Neither activation can re-enroll the retired approval. Fixtures control interruption and prior authority. Separate native Claude Code and Codex dispatch checks exercise direct and opaque refusal with readable and unreadable evidence and an ordinary-save control. These proofs cover the supported paths and leave unobserved manual edits outside scope.

YCFFNC owns coordinated activation. FB6XGT and 26FK42 consume the same rule.

Prove the hook fallback with the marker present and the ledger unreadable. Compare against a project with no marker or inventory. Interrupt activation after the marker write and verify that neither approval reader grants carry-forward before a matching inventory commits.

Verify that the inventoried positive control keeps its Checklist design item satisfied while merge authorization stays pending and Execution grants no authority. Completion and closeout continue to require their own evidence.

Exercise both CLI lock orders: a return commits before activation captures the ticket, and a return waits until after inventory publication. Assert that the first ticket is omitted and the second approval is retired before the phase write. Check that a failed lock acquisition makes no change and names the retry action. Live native-writer quiescence is a separate YCFFNC activation proof.

## Known deviations

The existing checklist failure does not establish executable RED. Its fixture lacks a rollout inventory and does not drive a return. The new proof must distinguish eligibility, retirement, and unrestricted digest matching.

The proposed ADR amends the migration clause of the digest-bound ledger ADR for one case: an approval that was valid under the accepted older contract can remain applicable to the exact inventoried plan during uninterrupted implementation. This is an explicit continuation of existing authority, with no backfilled approval.

The proposed ADR also limits rollback after compatibility activation to writers that preserve the activation marker and apply retirement. Older readers can retain the event history, but running an older writer that ignores retirement would break the return-to-planning guarantee.

## Doc impact

Document how an older approval carries forward, how to return to planning, and what to do if the return is interrupted.

## Assessment triggers

Reassess if the inventory cannot tie a ticket to an accepted plan, a supported writer cannot observe the return, or retry can revive retired authority.
