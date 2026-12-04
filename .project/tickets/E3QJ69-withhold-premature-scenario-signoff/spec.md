# Feature Contribution: Ask operators for scenario approval only after clearance

<!-- safeword:product-plan-contract:v1 -->

## Parent References

- **Parent:** 4C04D5
- **Milestone:** M1
- **Parent job:** scenario-approval.TBU1
- **Killer Demo:** inherited from the parent spec

<!-- Inherited by reference; the child never restates it. To skip demo proof for
     this feature alone, append an em-dash skip clause to the Killer Demo line
     above, in the form SCENARIOS.md documents. Never record it by editing the
     parent's "## Killer Demo" — that silences every sibling. -->

## Contribution

When the final scenario check withholds its decision brief, the operator should see a genuine outstanding product question or a review status update. The previously approved intake remains available to the experiment auditor. Only the new workspace can supply its scenario review jobs.

## Rules

<!-- markdownlint-disable MD001 -->

#### scenario-approval.TBU1.E3QJ69.R1 — Present signoff only for the current reviewed revision

<!-- markdownlint-enable MD001 -->

## Surfaces

- Claude Code and Codex CLI show the scenario handoff and accept the operator’s reply.
- Harbor preserves the intake evidence and starts each author with an independent review directory.
