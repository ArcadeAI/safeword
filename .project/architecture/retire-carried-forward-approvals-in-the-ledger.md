# Retire carried-forward approvals in the ledger

**Status:** Proposed in BSHVDP

## Context

The approval rules must preserve eligible implementation under the older contract until a return to planning. An editor can restore old ticket contents after an atomic phase update. A ticket-local marker therefore cannot reliably retire approval.

## Decision

This proposal amends the Migration clause of [Digest-Bound Planning Decisions in the Shared Review Ledger](digest-bound-planning-decisions-in-the-shared-review-ledger.md) only for inventoried in-flight work. Existing lower-version approval may continue for the exact accepted plan until retirement. Without eligible existing authority, the current approval remains pending.

At coordinated activation, record eligibility against the accepted contract, plan digest, and existing approval. A supported return records retirement under the existing approval ledger lock before updating the ticket phase. The feature execution prerequisite and the Delivery Checklist design-approval item must use the same eligibility rule.

The activation CLI records a project-local compatibility marker before committing the matching ledger inventory. Hooks read the marker independently when ledger eligibility is unknown. The marker grants no authority. After activation, roll back only to writers that preserve the marker and enforce retirement. This amends the prior ledger ADR's rollback policy for projects that activated approval carry-forward.

## Consequences

An interrupted phase update can be retried without restoring approval. A stale ticket save cannot erase retirement. Native hooks direct inventoried returns to the CLI. Coordinated activation and unsupported writers remain YCFFNC concerns.
