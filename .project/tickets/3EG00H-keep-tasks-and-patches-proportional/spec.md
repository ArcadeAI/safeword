# Feature Contribution: Keep tasks and patches proportional

<!-- safeword:product-plan-contract:v1 -->

## Parent References

- **Parent:** 82T411
- **Milestone:** M3
- **Parent job:** plan-implementability.TBU3
- **Killer Demo:** inherited from the parent spec — this child owns the task-and-patch proportional-flow clause; G1C9PP and 7CAMAD own the feature plan-repair-and-start sequence
- **NTB recovery:** skip: K3EBHB owns plain-language one-action recovery messages; this child proves technical blocking, evidence preservation, and the correct resume phase
- **Host semantics:** Safeword CLI owns the shared semantic classification result in R13; R2 proves every affected host reaches that classifier, while R1 proves each host applies the resulting ceremony

<!-- Inherited by reference; the child never restates it. To skip demo proof for
     this feature alone, append an em-dash skip clause to the Killer Demo line
     above, in the form SCENARIOS.md documents. Never record it by editing the
     parent's "## Killer Demo" — that silences every sibling. -->

## Contribution

Keep small work lightweight with a total patch-feature-task routing order while
promoting consequential decisions before implementation invents them.

## Rules

<!-- Rules stay at h4 even without an h3 above them: scenario-coverage.ts reads
each `#### ` heading as a Rule/AC id, so demoting these to h3 would break child
lineage parsing to satisfy a cosmetic heading rule. -->
<!-- markdownlint-disable MD001 -->

#### plan-implementability.TBU3.3EG00H.R1 — Formal planning phases remain feature-only

#### plan-implementability.TBU3.3EG00H.R2 — Work classification has explicit precedence

#### plan-implementability.TBU3.3EG00H.R3 — Patches exclude feature triggers

#### plan-implementability.TBU3.3EG00H.R4 — Consequential unresolved choices make work a feature

#### plan-implementability.TBU3.3EG00H.R5 — Tasks are the total residual classification

#### plan-implementability.TBU3.3EG00H.R6 — Size signals trigger reevaluation rather than decide type

#### plan-implementability.TBU3.3EG00H.R7 — Tasks use inline test specifications

#### plan-implementability.TBU3.3EG00H.R8 — Behavior-changing tasks begin with meaningful RED

#### plan-implementability.TBU3.3EG00H.R9 — Proof method follows the kind of small work

#### plan-implementability.TBU3.3EG00H.R10 — TDD may settle reversible local implementation choices

#### plan-implementability.TBU3.3EG00H.R11 — TDD stops when it exposes a feature-triggering decision

#### plan-implementability.TBU3.3EG00H.R12 — Newly discovered decisions return to the right layer

A design-only promotion enters Implementation Planning immediately only when
the existing scenario policy recognizes complete, current operator signoff for the exact ticket and scenario revision. Intake normally has no such decision. Otherwise keep
the same ticket and its evidence, use the task notes to define and review only
the missing feature behavior through the existing scenario gate, and record
Implementation Planning as the pending destination on the ticket. After restart,
resume at the outstanding behavior step and enter the saved destination once
the existing gate confirms current signoff. Preserve prior RED and credit it only for a matching contract, assertion and caller. Obtain a fresh relevant failure when the promoted behavior differs. Ask the user only for genuinely
missing behavior or scope decisions.

#### plan-implementability.TBU3.3EG00H.R13 — Structural enforcement does not claim semantic classification

#### plan-implementability.TBU3.3EG00H.R14 — Tasks and patches carry a proportionate Delivery Checklist in their existing inline work record, with each applicable obligation proven, concretely skipped, or assigned as a human dependency without creating feature plans or claiming merge authority

<!-- markdownlint-enable MD001 -->

## Surfaces

Affected:

- Safeword CLI
- Claude Code
- Claude Code Cloud
- OpenAI Codex
- Cursor
- Cursor Cloud Agents

Unaffected:

- OpenCode — CLI, TUI and Desktop excluded from this epic by the user on November 14. Follow-up #7491.

- Claude Code on the Web — no browser-entry-point behavior changes
- OpenAI Codex Cloud — repository instructions are advisory and cannot enforce the local phase gate
