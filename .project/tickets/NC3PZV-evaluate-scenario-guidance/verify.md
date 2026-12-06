# Scenario guidance verification

## Verify Checklist

**Scenarios:** All 9 scenarios marked complete. The current feature ran all 37 examples and 1,861 steps.

**Gherkin:** ✅ The repository acceptance lane passed all 602 scenarios and 12,451 steps. Its proof-tag suite passed all 54 tests. M3's broken-ledger control prevents removal of a worked example when the candidate loses a scenario title.

**Refactor:** Completed in `85ba00123`. Grade verification and specialist-receipt verification have separate checks. Independent code review `d28e84ae-dab0-4ccc-b577-742acd8b3a26` approved the nine-file checker and scorecard packet after the regression fix.

**PR Scope:** The M3 evaluator, controls, operator instructions and guidance report implement this ticket. The branch also carries earlier epic work, sibling experiments and the owner's workflow repair. The native phase stamp measures that larger branch.

**Test Suite:** At `57d6fcdf2` the verifier selected an unavailable pytest executable. The updated packaged CLI emits `uv run --locked python -m unittest discover` for Harbor. All 133 tests ran, with two skips, after adding controls for a missing comparison archive and a changed guide-read count. The 37 M3 acceptance examples passed all 1,861 steps after typing the evidence modules. In the first local CLI pass, the reviewer-routing timing test failed while 12,427 tests passed. The second complete pass passed all 12,428 active tests with 15 skipped. The aggregate command preserved the first failure. On GitHub, both Node suites passed on the same code. [CI run](https://github.com/ArcadeAI/safeword/actions/runs/47587401166). Both Docker controls and the 20-ledger replay passed.

**Build:** ✅ Repository builds completed, including the CLI and website.

**Lint:** Targeted Python checks passed. The configured ESLint run ignores the two M3 TypeScript helpers. Forcing their inclusion reports that they fall outside the TypeScript project configuration.

**Typecheck:** ❌ The repository-wide strict Python check reaches type analysis. It reports 1,248 errors, each matching a file, line and diagnostic on main under the same discovery rules. The separate workflow-routing check reported 56 diagnostics including imported modules. At integration commit `1693280a6`, the diagnostics matched the earlier output exactly. The 19 changed Harbor modules and two package markers have zero diagnostics. TypeScript checks passed. The owner accepted this scope and assigned the remaining errors to [the Python type-check cleanup](../RGMQS5-clear-inherited-python-errors/ticket.md). [Discovery verification](../GX9MXZ-distinguish-python-experiments-for-type-checking/ticket.md)

**Dep Drift:** The branch pins the existing transitive cross-spawn dependency at 7.1.1. The frozen Bun install and GitHub high-severity audit passed.

**Parent Epic:** Review scenarios before asking the user (4C04D5). M2 retained both independent reviews. M1 tracks the visible premature question.

**Reconcile:** The actual comparison uses fresh shift and café controls. The owner retained the specialist instructions in the review guide after considering both Claude differences.

**Experience:** In the two café Codex attempts the relay recorded one acceptance after review. The full shift comparison retained its cutoffs. The owner's placement choice leaves the missing review-time read unresolved. The stricter UTC check scores all four shift first drafts 8/10 and separates the final Claude drafts (9/10) from the final Codex drafts (8/10). [UTC grading audit](shift-timezone-grading.md)

## Native implementation exit

On the previous merge base, the original single-receipt gate refused the implementation because one packet accepts at most 64 files. The coverage-aware Safeword candidate then verified 27 independent Claude approvals across all 266 tracked paths plus the runtime fence. Its native writer stamped implementation, and a fresh reader accepted the stamp. The coordinator reported zero uncovered paths, unsupported files and outstanding rejections. [Review dispositions and receipt IDs](m3-review.md)

After the merge from main, the coordinator credited 28 current cross-agent approvals across 266 paths on `c37ee4488`. All findings have approved follow-ups. The first stamp attempt on the integrated work exceeded the verifier’s five-second lookup budget. The [coverage prerequisite](https://github.com/ArcadeAI/safeword/pull/9125) repaired the timeout under independent review `d8865417-2167-4eb2-a7c9-6f5988f5c7b4`. At `7046e015b` all ten delivery checks passed. Recording those checks updated one runtime counter. Only that file needed another approval, `76cfc0c2-692a-4028-baca-acfaf8cb722e`. The repaired verifier stamped all 29 approvals, and a fresh process accepted the stamp. The current PR description records the final recheck after publishing this evidence. [Current-base receipts](m3-review.md#review-after-merging-main)

The owner accepted the narrower Python cleanup. The repository-wide strict Python check still fails, which blocks Safeword’s done gate. Merge authorization remains pending. [Python cleanup](https://github.com/ArcadeAI/safeword/issues/9109)

## Surface evidence

| Surface | Observed comparison | Evidence limit |
| --- | --- | --- |
| Claude Code | Four fresh shift and café attempts reached the specialist. On café the moved final lost the fractional-size example during review. On shift the moved first and final drafts required conflict-message wording. | The moved reads preceded review entry. Neither difference establishes that placement caused it. |
| Codex | Four fresh attempts reached the specialist. Both moved runs read the guide before drafting. Both café placements reached reviewed acceptance. | Reading before drafting leaves receipt during review unknown. |

**Audit:** After integrating main at `2552e9bf4`, the architecture check found zero dependency violations across 619 modules and 1,105 dependencies. A separate static import walk found no cycle among the 50 Harbor scenario modules. The Python dead-code tool flagged ten fields in M3’s three typed dictionaries. Each field is part of the serialized evidence format and appears as a string key in the implementation. The project scans also reported candidates outside M3. All five generated surfaces matched.

**Documentation:** The [operator instructions](../../../experiments/harbor/scenario/README.md) describe the offline check. The [passage scorecard](../../../experiments/harbor/scenario/guidance-section-scorecard.md) links the eight attempts, costs and quality outcomes.
