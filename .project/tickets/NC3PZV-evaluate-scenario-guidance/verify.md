# Scenario guidance verification

## Verify Checklist

**Scenarios:** All 9 scenarios marked complete. The current feature ran all 37 examples and 1,861 steps.

**Gherkin:** ✅ The repository acceptance lane passed all 602 scenarios and 12,451 steps. Its proof-tag suite passed all 54 tests. M3's broken-ledger control prevents removal of a worked example when the candidate loses a scenario title.

**Refactor:** Completed in `85ba00123`. Grade verification and specialist-receipt verification have separate checks. Independent code review `d28e84ae-dab0-4ccc-b577-742acd8b3a26` approved the nine-file checker and scorecard packet after the regression fix.

**PR Scope:** The M3 evaluator, controls, operator instructions and guidance report implement this ticket. The branch also carries earlier epic work, sibling experiments and the owner's workflow repair. The native phase stamp measures that larger branch.

**Test Suite:** ❌ Native verification exited 2. Its generic Harbor command could not start `pytest` in the locked environment. Harbor's configured unittest, Node and Docker controls passed through the delivery proof, including 70 scenario tests. The full CLI suite passed 12,427 tests with 15 skipped in each of two runs. The production parsers replayed 20 saved ledgers, and the guidance report matched the published comparison.

**Build:** ✅ Repository builds completed, including the CLI and website.

**Lint:** Targeted Python checks passed. The configured ESLint run ignores the two M3 TypeScript helpers. Forcing their inclusion reports that they fall outside the TypeScript project configuration.

**Typecheck:** ❌ The repository-wide mypy command stops on two modules named `run`, in `experiments/gepa-review-spec/gepa` and `experiments/harbor/intake`. Both files and the typecheck configuration match the base. TypeScript checks passed.

**Dep Drift:** M3 adds no dependency. Repository dependency audit findings remain open. The lockfile matches the base.

**Parent Epic:** Review scenarios before asking the user (4C04D5). M2 retained both independent reviews. M1 tracks the visible premature question.

**Reconcile:** The actual comparison uses fresh shift and café controls. The owner retained the specialist instructions in the review guide after considering both Claude differences.

**Experience:** In the two café Codex attempts the relay recorded one acceptance after review. The full shift comparison retained its cutoffs. The owner's placement choice leaves the missing review-time read unresolved.

## Native implementation exit

Independent cross-agent review `4efbcbf4-fb8f-47e7-99a7-628936999e0b` approved the final checker and scorecard packet after the owner retained the placement. The native checklist recorded ten satisfied contributor obligations and zero pending human items. Merge authorization is pending.

The phase stamp credited the nine reviewed files but requires one receipt covering **255 tracked paths** outside this ticket on the stacked branch. The native collector reported **256 paths** including its transient approval fence, leaving 247 uncovered. The coordinator refused the full submission with `REVIEW_PACKET_INVALID` and the message “Review packet exceeds the 64-file limit”. It admits regular files and checks coverage against one receipt. Dividing the files among reviews cannot satisfy this stamp. The ticket remains in implementation. [Scope limit tracker](https://github.com/ArcadeAI/safeword/issues/6518)

## Surface evidence

| Surface | Observed comparison | Evidence limit |
| --- | --- | --- |
| Claude Code | Four fresh shift and café attempts reached the specialist. On café the moved final lost the fractional-size example during review. On shift the moved first and final drafts required conflict-message wording. | The moved reads preceded review entry. Neither difference establishes that placement caused it. |
| Codex | Four fresh attempts reached the specialist. Both moved runs read the guide before drafting. Both café placements reached reviewed acceptance. | Reading before drafting leaves receipt during review unknown. |

**Audit:** The architecture check found zero dependency violations across 610 modules. A separate static import walk found no cycle among the 50 Harbor scenario modules. The audit's Python dead-code step found a Go executable of the same name and supplied no Python dead-code result.

**Documentation:** The [operator instructions](../../../experiments/harbor/scenario/README.md) describe the offline check. The [passage scorecard](../../../experiments/harbor/scenario/guidance-section-scorecard.md) links the eight attempts, costs and quality outcomes.
