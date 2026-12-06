# Product Plan: Preserve valid approvals for in-flight features

<!-- safeword:product-plan-contract:v1 -->

## Product Bet

- **Problem / Why now:** The approval-freshness candidate reports a valid older approval as pending. YCFFNC needs compatibility for work that already started.
- **Expected outcome:** Existing implementation can continue under its accepted plan. A return to planning requires current approval before implementation resumes.
- **Persona outcome inventory:** A Technical Builder sees whether the old approval still applies and has one recovery action when it does not.
- **Known facts:** The checklist regression exposes the behavior change. A disposable stale-save fixture showed that a ticket-local retirement marker can disappear.
- **Assumptions:** Existing rollout evidence can identify eligible tickets.
- **Unresolved product decisions:** None for this slice. Coordinated host activation remains with YCFFNC.
- **Success threshold:** Both public approval readers distinguish continuous implementation from a return to planning, even when the plan bytes match.
- **Project non-goals:** Broader guidance migration, coordinated host activation, and arbitrary unobserved manual phase edits.
- **Reversibility:** one-way: a retired carry-forward approval remains historical evidence and cannot become eligible again.

## Jobs To Be Done

### preserve-in-flight-approval-compatibility.TBU1 — Continue accepted work through an upgrade

**Persona:** Technical Builder

> When Safeword upgrades its approval rules while I am implementing an accepted plan, I want my existing approval to remain usable until I return to planning, so I can continue work and still review any new planning decision.

#### preserve-in-flight-approval-compatibility.TBU1.R1 — Continue only approvals recorded for uninterrupted in-flight work

#### preserve-in-flight-approval-compatibility.TBU1.R2 — An observed return to any planning phase permanently ends eligibility

## Shape

### M1 — Approval compatibility

- **Outcome:** Execution and Delivery Checklist apply the same eligibility rule before and after a return to planning.
- **Non-goals:** Broader rollout delivery remains in [YCFFNC](../YCFFNC-migrate-planning-guidance-without-disrupting-features/ticket.md).

## Killer Demo

> A builder with a valid inventoried approval continues implementation after activation. After a return to planning, restoring an older ticket copy leaves the old approval retired in both public approval readers.

## Surfaces

Affected:

- Safeword CLI
- Claude Code — block intercepted direct returns and opaque saves while older approval is carried forward, leave the ticket unchanged, and name the supported CLI action.
- OpenAI Codex — apply the same refusal and CLI recovery on its native hook path.
