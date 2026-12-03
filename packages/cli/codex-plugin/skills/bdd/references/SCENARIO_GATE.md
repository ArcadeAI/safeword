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
3. **Check the saved feature and its Rule coverage before stamping.**

   ```bash
   safeword project lint-gherkin <feature-file>
   safeword doctor
   ```

   Fix every `lint-gherkin` finding on the feature and rerun until clean. This
   includes invalid Gherkin, duplicate scenario names or tags, and outlines
   without examples. Use `doctor` to check lineage and coverage across the project.
   For this gate, resolve findings that affect the ticket's feature, accepted Rules
   or inherited references. Report unrelated findings separately.

   Fix missing or conflicting lineage tags, stale references and orphans that
   break this ticket's Rule-to-scenario links. Cover every accepted Rule. If a
   Rule should leave scope, return to intake for the owner's decision. The gate
   stays blocked until the Rule is covered or the owner approves the scope change
   and the revised scenarios are reviewed. For an untagged affected surface or
   a declared Killer Demo, the [drafting guide](SCENARIOS.md) identifies where
   to record an explicit `skip: <reason>`. A missing `@rejection` example alone
   is advisory. If an accepted Rule requires the rejection, cover that outcome.
   Review scenario quality with the vacuous-pass and AODI checks above.

4. The approved terminal result's provenance is recorded in the `scenario-gate` review stamp; a pending, failed, stale, rejected, or unstamped review cannot exit.
5. **Run the general review second.** Once the specialist approves, run independent `quality-review` when the phase-exit gate covers `define-behavior` (the default). Give it the same saved scenario source, the ledger, and the approved ticket, spec, dimensions and project context. Record its approval with `--phase define-behavior`. After a repair, restart with the specialist and obtain the configured approvals on the revised files.
6. **Get human approval of the reviewed set.** On Claude and Codex with native hooks, run the packaged helper’s `review status <review-id>` in a separate shell call after stamping the last required review. Do this again on resume. Only the current hook-supplied brief opens signoff. If it is missing or withheld, keep signoff out of chat and question tools. Resolve a genuine product choice separately, repair the review evidence and rerun the check. An edit to reviewed files, including a ticket work-log entry, requires a fresh check. Present the concrete examples, boundaries and reviewer notes before the exact decision brief supplied privately by the hook. Keep the reviewed files stable while awaiting the reply. An outstanding request stays visible in session history. The explicit reply records one work-log entry with the reviews current at consent. Reuse a recorded decision on resume.
   On other hosts, present the saved scenarios once and wait for the user's decision. Ask: **Do these scenarios fully describe the intended behavior and important boundaries, or is anything missing? Does any scenario go past what we agreed not to build?** For example: “Independent review cleared the four dry-run scenarios. They cover the output and side effects. A new conflict warning goes past the agreed behavior, so I dropped it. Do you approve these scenarios?” Record acceptance with the review ID in the work log. On resume, reuse acceptance of that same reviewed set.
   A genuine product question can go to the user at any time. If the user requests a change, review the revision before asking again. If the **user** adds behavior or amends `out_of_scope`, return to define-behavior. A reviewer-requested repair within the approved Rules is a scenario edit, not a scope change.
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
