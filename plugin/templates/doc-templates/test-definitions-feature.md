# Test Definitions: {feature name}

Feature source: `{project-relative path to the .feature file}`

<!--
Use one `## Rule:` per feature Rule. Under it use `### Scenario:` for every
Scenario or Scenario Outline. Copy Rule and scenario names verbatim, including
lineage IDs and literal <placeholders>. test-definitions.md is the R/G/R ledger. Keep Given/When/Then steps in the feature file.
Replace the placeholders, delete this comment, and leave the checkboxes bare.
-->

## Rule: {business rule the scenarios below cover}

### Scenario: {scenario name from the feature file}

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: {second scenario name}

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

## Rule: {another business rule}

### Scenario: {scenario name}

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

---

## Feature-level cross-scenario refactor

At implement-exit, record the cross-scenario refactor commit or `skip: <reason>` when the feature has two or more R/G/R loops.

- [ ] cross-scenario
