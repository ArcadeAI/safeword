# Test Definitions: Decide which scenario guidance to give authors and reviewers

Feature source: `features/evaluate-scenario-guidance.feature`

## Rule: scenario-approval.SWM2.NC3PZV.R1 — Each guidance claim identifies a reader, trigger and observable result

### Scenario: Trace the testing guide from an author's proof question to the saved decision

- [x] RED 512141d49
- [x] GREEN 8549dd1d3
- [x] REFACTOR skip: author attribution already separates the capture and judged response

### Scenario: Attribute a specialist finding to the guidance its reviewer received

- [x] RED 512141d49
- [x] GREEN 21070a1c1
- [x] REFACTOR skip: specialist capture lookup and finding identity remain a single bounded operation

### Scenario: Distinguish an early offer, a forwarded request and acceptance of a reviewed draft

- [x] RED 21070a1c1
- [x] GREEN c31aa2369
- [x] REFACTOR skip: handoff accounting has a dedicated event reader

## Rule: scenario-approval.SWM2.NC3PZV.R2 — Each passage decision states what the evidence supports

### Scenario: Reconcile inventory entries and proposed source edits with their evidence

- [x] RED e76741308
- [x] GREEN 29e1d32bf
- [x] REFACTOR skip: inventory reconciliation owns its distinct missing and pending states

### Scenario: Preserve the owner's baseline when a shorter rubric loses a borrower boundary

- [x] RED 8549dd1d3
- [x] GREEN bb1d299e6
- [x] REFACTOR skip: the two rubric baselines share the paired-edit classifier

### Scenario: Authorize only the change that passed on both hosts and a new feature

- [x] RED 8549dd1d3
- [x] GREEN bb1d299e6
- [x] REFACTOR 85ba00123

### Scenario: Leave an individual passage open when the evidence cannot isolate its effect

- [x] RED 8549dd1d3
- [x] GREEN bb1d299e6
- [x] REFACTOR skip: missing comparisons share the same per-cell validation

### Scenario: Check who receives a procedure after moving it from drafting to review

- [x] RED 4859dd06b
- [x] GREEN 7308ad682
- [x] REFACTOR 85ba00123

### Scenario: Treat a missing review procedure as a proposed cut

- [x] RED 9af6a6647
- [x] GREEN 160f2d9af
- [x] REFACTOR skip: placement classification already isolates the deletion case

## Feature-level cross-scenario refactor

- [x] cross-scenario 85ba00123
