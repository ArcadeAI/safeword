# Feature Contribution: Approve reviewed scenarios in the existing chat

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

In the #9101 trial the builder had to switch to another Terminal and paste a review identifier after already discussing the behavior. Let the builder decide in the conversation where the reviewed scenarios are presented. Keep the existing review and acceptance evidence available to the project.

## Rules

<!-- markdownlint-disable MD001 -->

#### scenario-approval.TBU1.NXRMKV.R1 — A direct answer accepts the decision the builder just saw

After independent clearance, show the behavior, any material limitations, and what acceptance authorizes. A human reply of “approve” to that question records one decision against the exact reviewed version. Confirm receipt in chat. Keep the existing full approval phrase working for a pending prompt from an earlier installation. A correction, unrelated answer, ambiguous approval, or reply in another chat grants nothing. The builder can ask for changes in ordinary language.

#### scenario-approval.TBU1.NXRMKV.R2 — Ask again only when the decision needs the builder

An authenticated acceptance survives reopening and a fresh independent review of the same ticket with identical decision-bearing inputs, including a return to a previously accepted version. A review ID alone does not change the decision. Changed behavior, scope, exclusions, or decision-relevant qualifications require fresh independent clearance. Show what changed and its consequence before asking again. If a change occurs between presentation and reply, keep the old answer attached only to what was presented and present the current decision before accepting it. If earlier acceptance or equivalence cannot be verified, show what cannot be confirmed and obtain a current decision. Never infer equivalence from an agent's assurance.

<!-- markdownlint-enable MD001 -->

## Surfaces

Affected:

- Claude Code
- OpenAI Codex

Unaffected:

- Cursor and OpenCode use their existing scenario handoffs.
