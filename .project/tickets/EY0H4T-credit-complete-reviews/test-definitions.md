# Test Definitions: Let maintainers finish reviews of large changes

Feature source: `features/credit-complete-reviews.feature`

test-definitions.md is the R/G/R ledger.

## Rule: credit-complete-reviews.SWM1.R1 — Require complete, current, independent coverage

### Scenario: The last approved portion completes a 65-file review

Historical run `09ae99759` exercised the 65-file case. Its declared proof inputs changed. The current scenario still needs independent failing evidence.

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: Overlap adds no credit for a missing file

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: Finish an interrupted review without managing the portions

The RED entry identifies the failing historical product. The GREEN entry identifies the passing corrected replay. The independent review took place after implementation.

- [x] RED 94f885cac
- [x] GREEN 5e98dca61
- [x] REFACTOR skip: the reviewed interruption replay already isolates the process boundary. The Cursor fix changes visible behavior and requires its own regression tests.

## Rule: credit-complete-reviews.SWM1.R2 — Keep unresolved work visible on retry

### Scenario: An ineligible portion cannot finish the review

Review `8c568e3f-afb6-4344-9206-05d6b2ca4359` requested changes. Historical run `31bd16f6e` failed during follow-up validation. An independently reviewed failure at the scenario's own assertion is still outstanding.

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

### Scenario: Explain what needs review after merging main

- [x] RED 94f885cac
- [x] GREEN b7cf24f8c
- [x] REFACTOR skip: the reviewed merge replay already isolates the comparison. Displaying the report before dispatch changes behavior and the shipped Cursor fixtures, so it belongs to the regression fix.

## Whole-ticket refactor

- [ ] cross-scenario
