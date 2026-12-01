# Scenario Quality Gate

**Entry:** Agent enters `scenario-gate` phase.

Load the **`$safeword:review-spec`** skill in **Review mode** — it is the independent gate procedure (vacuous-pass, AODI, determinism risks, adversarial pass + negative-case, cross-cutting checks, and the findings format). It reads the active ticket's `.feature` source when present, using `test-definitions.md` only as the R/G/R ledger, reports findings, and is re-invokable standalone after scenario edits. Its final reconciliation maps material dimensions, affected surfaces, and declared public outcomes to scenarios or explicit deferrals, then challenges whether the planned proof exercises the boundary each load-bearing scenario claims.

Triage the result before editing. If a Must Fix names missing review context, re-dispatch with that file before judging the scenarios. Apply only **Must Fix** findings that name a concrete false pass against an accepted Rule or dimension partition, including vacuous-pass and AODI failures. A Must Fix that says an existing scenario crosses the accepted scope edge is also actionable: drop the scenario, or return it to the user as a scope decision if changing `out_of_scope` is desired. **Should Strengthen** findings are non-blocking and change scenarios only when the user asks. If a finding would add a behavior, public API, threat boundary, lifecycle contract, or test matrix absent from the accepted Rules and dimensions, return it to the user as a scope decision; never incorporate it silently.

A scenario edit invalidates the review stamp, so the gate re-runs — but **the re-run's scope is the edit, not a fresh expansion.** The generative lenses (the adversarial pass and the cross-cutting _what's missing?_ lenses) run once per accepted scope, and re-run only when that scope itself changes: the user amends `out_of_scope`, or `spec.md` gains a Rule. Repairing a Must Fix cannot enlarge the accepted scope, so a repair re-run confirms the named defects are gone and the rewrites still prove the same Rules — it does not re-ask what else might be missing.

**Let severity end the loop, not patience.** An adversarial reviewer re-reading the same prose reliably finds something, and past the first pass that something is mostly wording; `quality-review` applies the same rule to code. A re-run with no Must Fix is clean even when Should Strengthen findings remain — list them and move on. If two consecutive re-runs return only Should Strengthen findings, stop editing and hand the outstanding list to the user as a decision: rewriting accepted prose again is churn, not coverage.

When the user declines an expansion without edits, record that disposition and re-run independent review against the unchanged accepted scope so the reviewer can evaluate the resolved boundary — pass the recorded disposition as context, so the resolved boundary is reviewed rather than re-proposed. Then complete the plain-language completeness check and exit below.

## Scenario Gate Exit

1. The independent `review-spec` Review-mode result confirms each scenario passes the vacuous-pass test and AODI (Atomic, Observable, Deterministic, Independent)
2. Adversarial pass + cross-cutting checks complete, including coverage reconciliation and the proof-claim challenge; findings presented in the findings format (or confirmed clean)
3. **The executable checks come back clean.** Run these before the stamp — they are the
   only part of this gate that can return _nothing_, which is what lets it end:

   ```bash
   safeword project lint-gherkin <feature-file>
   safeword doctor
   ```

   `lint-gherkin` is parser-backed: invalid Gherkin, an unnamed feature or scenario, a
   duplicated scenario name, a `Scenario Outline` with no `Examples`, duplicate tags, a
   `Rule:` whose name and lineage tag disagree. `doctor` reports lineage and coverage: a
   scenario missing its single `@<jtbd-id>.R<#>` tag or carrying two, an uncovered Rule, a
   stale ref, an orphan, an affected surface with no `@surface.*` tag. Neither judges
   scenario _quality_ — vacuous-pass and AODI stay with `review-spec`, which is exactly why
   these two are worth running: they are the external signal the reviewer's prose judgment
   cannot talk itself out of. `lint-gherkin` findings are never skippable: source that cannot parse, or a
   `Scenario Outline` with no `Examples`, cannot execute at all, so fix it and rerun
   until the command is clean. `doctor`'s findings split by what they break. A lineage defect
   (a scenario missing its tag or carrying two), a stale ref, or an orphan severs the
   Rule-to-scenario link this gate exists to certify, so fix it. An untagged affected surface or a declared
   Killer Demo may instead record an explicit `skip: <reason>` on the line [the drafting guide](SCENARIOS.md)
   specifies. An uncovered Rule is not skippable: every criterion needs at
   least one scenario, so cover it or drop the Rule. A skip is a recorded
   deferral of coverage, never a way past a structural failure.

4. The approved terminal result's provenance is recorded in the `scenario-gate` review stamp; a pending, failed, stale, rejected, or unstamped review cannot exit.
5. **Run the general review second.** Once the specialist approves, run independent `quality-review` when the phase-exit gate covers `define-behavior` (the default). Give it the same saved scenario source, the ledger, and the approved ticket, spec, dimensions and project context. Record its approval with `--phase define-behavior`. After a repair, restart with the specialist and obtain the configured approvals on the revised files.
6. **Get human approval of the reviewed set.** After the checks pass and the current approvals are stamped, present the saved scenarios once and wait for the user's decision. Ask: **Do these scenarios fully describe the intended behavior and important boundaries, or is anything missing? Does any scenario go past what we agreed not to build?** For example: “Independent review cleared the four dry-run scenarios. They cover the output and side effects. A new conflict warning goes past the agreed behavior, so I dropped it. Do you approve these scenarios?”
   Record acceptance with the review ID in the work log. On resume, reuse acceptance of that same reviewed set. If the user requests an edit, independently review the revision before asking for its approval. If the **user** adds behavior or amends `out_of_scope`, return to define-behavior. A reviewer-requested repair within the approved Rules is a scenario edit, not a scope change.
7. **Check for one build-only kill-risk.** Run this checkpoint only here, after
   scenario validation is complete — never during intake or define-behavior.
   Until scenario validation is complete, remain in `scenario-gate`. An
   eligible risk is one that documentation and
   repository code cannot settle, whose failure would materially change the
   plan, and that a bounded executable proof can answer. If one exists, offer
   `$safeword:spike` as the next action. Remain in `scenario-gate`; do not set or advance
   to `plan-implementation`, and do not invoke the spike automatically. Wait for
   the user's explicit choice. If invoked, continue only after its evidence is
   ready to distill. If the user declines, proceed directly to the next item.
   If no eligible risk exists, continue without offering `$safeword:spike` and update
   frontmatter directly to `phase: plan-implementation` in the next item.
8. **Update frontmatter:** `phase: plan-implementation` — implementation design (the accepted approach, proof boundaries, and any durable architecture records) happens there; see `PLAN_IMPLEMENTATION.md`. Execution Planning owns concrete build and proof order.
9. **Work log:** the phase hook stamps the transition with real time (Claude Code — on other harnesses add a short transition entry yourself); optionally add a narrative entry (validation outcome, proof-plan highlights).

## Optional: codify the scenarios

After the gate, `safeword project codify <ticket>` derives implementation stubs from the `.feature` source — a front-loaded "N tests to make pass" board, instead of writing each test at its RED step. Cucumber acceptance proof still comes from matching step definitions and `test:bdd`. When `.safeword/config.json` sets `bdd.conventions`, read that doc and follow its stub shape, verification lane, and tag rules over these defaults.

- Default: a native vitest skeleton — one `describe` per rule, `it.todo` per scenario (`--red` for failing bodies); print to stdout or `--out <path>`.
- `--format gherkin`: prints the feature source when one exists; on legacy tickets, emits a migration `.feature` from markdown scenarios.

Either way `.feature` is the scenario source of truth. test-definitions.md is the R/G/R ledger for checkboxes and hooks.
