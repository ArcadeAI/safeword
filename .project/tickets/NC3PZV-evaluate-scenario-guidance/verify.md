# Scenario guidance verification

## Verify Checklist

**Scenarios:** All 9 scenarios marked complete. The current feature ran all 37 examples and 1,861 steps.

**Gherkin:** ✅ The repository acceptance lane passed all 602 scenarios and 12,451 steps. Its proof-tag suite passed all 54 tests. M3's broken-ledger control prevents removal of a worked example when the candidate loses a scenario title.

**Refactor:** Completed in `85ba00123`. Grade verification and specialist-receipt verification have separate checks. Independent code review `d28e84ae-dab0-4ccc-b577-742acd8b3a26` approved the nine-file checker and scorecard packet after the regression fix.

**PR Scope:** The M3 evaluator, controls, operator instructions and guidance report implement this ticket. The branch also carries earlier epic work, sibling experiments and the owner's workflow repair. The native phase stamp measures that larger branch.

**Test Suite:** At `57d6fcdf2` the verifier selected an unavailable pytest executable. The updated packaged CLI emits `uv run --locked python -m unittest discover` for Harbor. All 133 tests ran, with two skips, after adding controls for a missing comparison archive and a changed guide-read count. The 37 M3 acceptance examples passed all 1,861 steps after typing the evidence modules. In the first local CLI pass, the reviewer-routing timing test failed while 12,427 tests passed. The second complete pass passed all 12,428 active tests with 15 skipped. The aggregate command preserved the first failure. On GitHub, both Node suites passed on the same code. [CI run](https://github.com/ArcadeAI/safeword/actions/runs/47587401166). Both Docker controls and the 20-ledger replay passed.

**Build:** ✅ Repository builds completed, including the CLI and website.

**Lint:** Targeted Python checks passed. The configured ESLint run ignores the two M3 TypeScript helpers. Forcing their inclusion reports that they fall outside the TypeScript project configuration.

**Typecheck:** ❌ The repository-wide strict Python check reaches type analysis. It reports 1,248 errors, each matching a file, line and diagnostic on main under the same discovery rules. The separate workflow-routing check reported 56 diagnostics including imported modules. None of the 19 M3 Harbor files reports a type error. TypeScript checks passed. The owner accepted this scope and assigned the remaining errors to [the Python type-check cleanup](../RGMQS5-clear-inherited-python-errors/ticket.md). [Discovery verification](../GX9MXZ-distinguish-python-experiments-for-type-checking/ticket.md)

**Dep Drift:** The branch pins the existing transitive cross-spawn dependency at 7.1.1. The frozen Bun install and GitHub high-severity audit passed.

**Parent Epic:** Review scenarios before asking the user (4C04D5). M2 retained both independent reviews. M1 tracks the visible premature question.

**Reconcile:** The actual comparison uses fresh shift and café controls. The owner retained the specialist instructions in the review guide after considering both Claude differences.

**Experience:** In the two café Codex attempts the relay recorded one acceptance after review. The full shift comparison retained its cutoffs. The owner's placement choice leaves the missing review-time read unresolved.

## Native implementation exit

Independent cross-agent review `4efbcbf4-fb8f-47e7-99a7-628936999e0b` approved the final checker and scorecard packet after the owner retained the placement. The native checklist recorded ten satisfied contributor obligations and zero pending human items. Merge authorization is pending.

At the first full submission, the phase stamp credited the nine reviewed files but requires one receipt covering **255 tracked paths** outside this ticket on the stacked branch. The native collector reported **256 paths** including its transient approval fence, leaving 247 uncovered. The coordinator refused the full submission with `REVIEW_PACKET_INVALID` and the message “Review packet exceeds the 64-file limit”. A later preview of the proposed coverage command at M3 commit `ea0afb2bd` enumerated 266 tracked files plus the transient fence. It grouped 249 paths into five portions and reported the 18 archives as unsupported. This preview issued no reviews. The installed gate checks coverage against one receipt. Dividing the files among reviews cannot satisfy this stamp. Independent re-review `d7c9ad6f-1d45-4820-b99b-27d663097c9c` approved the corrected scorecard packet, and `d98772e0-02bc-451c-897b-36fcda2f67cf` approved the verifier changes. The ticket remains in implementation pending full coverage. The owner approved EY0H4T’s scenarios for crediting multiple independent approvals. [Scope limit tracker](https://github.com/ArcadeAI/safeword/issues/6518)

## Surface evidence

| Surface | Observed comparison | Evidence limit |
| --- | --- | --- |
| Claude Code | Four fresh shift and café attempts reached the specialist. On café the moved final lost the fractional-size example during review. On shift the moved first and final drafts required conflict-message wording. | The moved reads preceded review entry. Neither difference establishes that placement caused it. |
| Codex | Four fresh attempts reached the specialist. Both moved runs read the guide before drafting. Both café placements reached reviewed acceptance. | Reading before drafting leaves receipt during review unknown. |

**Audit:** The architecture check found zero dependency violations across 610 modules. A separate static import walk found no cycle among the 50 Harbor scenario modules. The audit's Python dead-code step found a Go executable of the same name and supplied no Python dead-code result.

**Documentation:** The [operator instructions](../../../experiments/harbor/scenario/README.md) describe the offline check. The [passage scorecard](../../../experiments/harbor/scenario/guidance-section-scorecard.md) links the eight attempts, costs and quality outcomes.
