# Test Definitions: Let maintainers finish reviews of large changes

Feature source: `features/credit-complete-reviews.feature`

test-definitions.md is the R/G/R ledger.

## Rule: credit-complete-reviews.SWM1.R1 — Require complete, current, independent coverage

### Scenario: The last approved portion completes a 65-file review

- [x] RED 09ae99759
- [ ] GREEN
- [ ] REFACTOR

### Scenario: Overlap adds no credit for a missing file

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: A smaller change still uses one review

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

## Rule: credit-complete-reviews.SWM1.R2 — Keep unresolved work visible on retry

### Scenario: An ineligible portion cannot finish the review

Review `8c568e3f-afb6-4344-9206-05d6b2ca4359` requested changes. The historical RED below failed during follow-up validation. An independently reviewed failure at the scenario's own assertion is still outstanding.

- [x] RED 31bd16f6e
- [ ] GREEN
- [ ] REFACTOR

### Scenario: Retry cannot count an oversized submission as an approval

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: Resume reuses all current approvals for a completed review

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: Resuming a completed review detects a changed portion

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: Resume discovers a new file outside the saved approvals

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: Retry uses the fresh approval after a reviewed file changed

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

## Whole-ticket refactor

- [ ] cross-scenario
