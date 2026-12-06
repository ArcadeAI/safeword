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

- [ ] RED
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
