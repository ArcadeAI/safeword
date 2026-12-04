# Feature Contribution: Ask users to approve scenarios after review clears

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

Move the human completeness and scope check to the independently reviewed scenario set. Preserve the ability to ask a focused product question when the approved intake leaves a decision open.

## Rules

<!-- markdownlint-disable MD001 -->

#### scenario-approval.TBU1.ZVN5MQ.R1 — The first scenario approval request follows independent clearance of the exact saved set

A pending review, a requested repair, or a change to the reviewed scenarios leaves the author responsible for obtaining a current review. After clearance, present that set to the user. If the user requests a change, review the revision before asking them to accept it.

#### scenario-approval.TBU1.ZVN5MQ.R2 — A product question asks only for the missing decision

Use known answers from the approved intake. When the author needs a new decision, ask about that choice without asking the user to sign off on the draft.

<!-- markdownlint-enable MD001 -->

## Surfaces

Affected:

- Claude Code
- OpenAI Codex
