# Define Behavior

Start from the approved ticket and spec. The current phase ends with a saved feature and ledger.

## Draft the scenarios

1. **Load `review-spec` in Authoring mode** and apply the shared rubric as you draft.
2. **Derive dimensions** from resolved questions, `scope`, `done_when` and domain knowledge. Apply `out_of_scope`, the Product Bet's project non-goals and the milestone's Non-goals before partitioning. For a child, inherited project and milestone non-goals remain part of the edge. Read them from the parent spec.
3. **Partition and place proof** in `dimensions.md`. For each boundary, record the observable behavior or recovery to exercise, a named lower-level test for equivalent variations, or the scope exclusion. A tiny feature with one obvious dimension may use a single line, `skip: <non-empty reason>`.
4. **Generate scenarios** with a falsifiable example for each accepted Rule or legacy criterion. Do not generate one scenario per input partition or boundary. Put internal permutations in the named lower-level proof. Return to intake for a missing product criterion or a decision to expand scope.
5. **Compress by obligation.** Ask: would dropping this scenario let a real defect ship? Examples proving the same Rule over the same partition and outcome are one scenario with a better name. Merge by obligation, never by their sharing a failure cause today. Trim duplicate lower-level cases before presenting the set.
6. **Save for independent review.** Keep the feature and ledger in sync. If an open product choice changes a scenario’s expected outcome, ask the owner which outcome applies and stay in define-behavior until they answer. If this installation needs one policy, leave its choice-dependent scenarios and ledger rows unwritten until the owner selects it. Save the decided cases now. Draft alternative outcomes only if the approved product actually supports both. Scenario approval follows independent review.

## Saved artifacts

Write Gherkin to `features/<slug>.feature` (or the configured `paths.features`). Put the literal `@<jtbd-id>.R<#>` above the `Rule:` block and start the Rule name with that ID. Scenarios inherit it. Use the full approved ID, including child-ticket lineage. Legacy criteria use a per-scenario `@<jtbd-id>.AC<#>` tag. Tag an example of refusing a violated invariant `@rejection`; a numbered Rule without one draws an advisory.

### Surface coverage tags

If `spec.md` `## Surfaces` lists `Affected:` entries, each affected surface needs at least one saved scenario tagged `@surface.<slug>` or an explicit `skip: <reason>` on the affected-surface line. Slug = lowercase name with non-alphanumerics collapsed to hyphens (`OpenAI Codex` -> `@surface.openai-codex`). One scenario can carry multiple surface tags when the same behavior proves parity across contexts. `safeword doctor` reports missing or stale surface tags as advisories.

### Killer Demo tag

One tag per ticket. If a Killer Demo is declared, tag the one scenario proving its Payoff `@demo`. This is not an extra scenario written to satisfy a tag. To defer, record `skip: <reason>` on the local Killer Demo line or the child's `**Killer Demo:**` line under Parent References for an inherited demo. A missing demo is a should-strengthen unless its Payoff restates an accepted Rule that no scenario proves.

**Progress ledger.** test-definitions.md is the R/G/R ledger. Keep the project-relative feature path and one literal `### Scenario:` heading per title, including outlines. Copy the title exactly. Leave the three checkboxes bare for the TDD hook. Keep Given/When/Then in the feature.

```gherkin
Feature: Description of feature

  @<jtbd-id>.R1
  Rule: <jtbd-id>.R1 — Description of the business invariant

    Scenario: Partition A
      Given [context]
      When [action]
      Then [outcome]

    @rejection
    Scenario: Partition B (invariant violated)
      Given [context]
      When [action]
      Then [outcome]
```

```markdown
# Test Definitions: Description of feature

Feature source: `features/<slug>.feature`

test-definitions.md is the R/G/R ledger.

## Rule: <jtbd-id>.R1 — Description of the business invariant

### Scenario: Partition A

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: Partition B (invariant violated)

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR
```

### Worked Rule lineage

For persona Platform Operator (PLO), job `oauth-flow.PLO1` owns Rule `oauth-flow.PLO1.R2`:

```gherkin
@oauth-flow.PLO1.R2
Rule: oauth-flow.PLO1.R2 — Authentication uses the current association
  Scenario: Change association applies to subsequent auth
```

### Define Behavior Exit

1. **Save scenarios** to the feature lane: `features/<slug>.feature` (under `paths.features` when configured)
2. **Save the R/G/R ledger** to `<namespace-root>/tickets/{ID}-{slug}/test-definitions.md`
3. **Decide whether to split before review.** If the saved scenarios cover 2+ independently useful workflows (each delivers a user outcome on its own), name the proposed child tickets and ask the owner whether to split or keep one feature. Stay in `define-behavior` and stop here until the owner answers. For an accepted split, follow [SPLITTING.md](SPLITTING.md). For a single workflow or an owner decision to keep the ticket together, continue to review.
4. **Enter review:** set `phase: scenario-gate` and follow [SCENARIO_GATE.md](SCENARIO_GATE.md) before dispatching either reviewer. Keep the ticket and approved context stable across both reviews.
5. **Work log:** the phase hook stamps the transition with real time (Claude Code — on other harnesses add a short transition entry yourself); optionally add a narrative entry (scenario count, rules covered).
