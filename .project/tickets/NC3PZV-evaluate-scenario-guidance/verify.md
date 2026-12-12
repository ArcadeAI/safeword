# Scenario guidance verification

## Verify Checklist

**Scenarios:** All 9 scenarios marked complete. The current feature ran all 37 examples and 1,861 steps.

**Gherkin:** ✅ The repository acceptance lane passed all 602 scenarios and 12,451 steps. Its proof-tag suite passed all 54 tests. M3's broken-ledger control prevents removal of a worked example when the candidate loses a scenario title.

**Refactor:** Completed in `85ba00123`. Grade verification and specialist-receipt verification have separate checks. Independent code review `d28e84ae-dab0-4ccc-b577-742acd8b3a26` approved the nine-file checker and scorecard packet after the regression fix.

**PR Scope:** The M3 evaluator, controls, operator instructions and guidance report implement this ticket. The branch also carries earlier epic work, sibling experiments and the owner's workflow repair. The native phase stamp measures that larger branch.

**Test Suite:** At `57d6fcdf2` the verifier selected an unavailable pytest executable. The updated packaged CLI emits `uv run --locked python -m unittest discover` for Harbor. All 133 tests ran, with two skips, after adding controls for a missing comparison archive and a changed guide-read count. The 37 M3 acceptance examples passed all 1,861 steps after typing the evidence modules. In the first local CLI pass, the reviewer-routing timing test failed while 12,427 tests passed. The second complete pass passed all 12,428 active tests with 15 skipped. The aggregate command preserved the first failure. On GitHub, both Node suites passed on the same code. [CI run](https://github.com/ArcadeAI/safeword/actions/runs/47587401166). Both Docker controls and the 20-ledger replay passed.

**Build:** ✅ Repository builds completed, including the CLI and website.

**Lint:** Targeted Python checks passed. The configured ESLint run ignores the two M3 TypeScript helpers. Forcing their inclusion reports that they fall outside the TypeScript project configuration.

**Typecheck:** Both strict Python checks passed on the integrated branch at `b61046982`. The repository check covered 99 sources and the separate workflow-routing check covered four. Both ran with `--no-incremental`. The [Python cleanup](https://github.com/ArcadeAI/safeword/pull/9138) fixed the 1,248 previously reported repository diagnostics. TypeScript checks passed in CI on the same head.

**Dep Drift:** The branch pins the existing transitive cross-spawn dependency at 7.1.1. The frozen Bun install and GitHub high-severity audit passed.

**Parent Epic:** Review scenarios before asking the user (4C04D5). M2 retained both independent reviews. M1 tracks the visible premature question.

**Reconcile:** The actual comparison uses fresh shift and café controls. The owner retained the specialist instructions in the review guide after considering both Claude differences.

**Experience:** In the two café Codex attempts the relay recorded one acceptance after review. The full shift comparison retained its cutoffs. The owner's placement choice leaves the missing review-time read unresolved. The stricter UTC check scores all four shift first drafts 8/10 and separates the final Claude drafts (9/10) from the final Codex drafts (8/10). [UTC grading audit](shift-timezone-grading.md)

## Native implementation exit

On the previous merge base, the original single-receipt gate refused the implementation because one packet accepts at most 64 files. The coverage-aware Safeword candidate then verified 27 independent Claude approvals across all 266 tracked paths plus the runtime fence. Its native writer stamped implementation, and a fresh reader accepted the stamp. The coordinator reported zero uncovered paths, unsupported files and outstanding rejections. [Review dispositions and receipt IDs](m3-review.md)

After the merge from main, the coordinator credited 28 current cross-agent approvals across 266 paths on `c37ee4488`. All findings have approved follow-ups. The first stamp attempt on the integrated work exceeded the verifier’s five-second lookup budget. The [coverage prerequisite](https://github.com/ArcadeAI/safeword/pull/9125) repaired the timeout under independent review `d8865417-2167-4eb2-a7c9-6f5988f5c7b4`. At `7046e015b` all ten delivery checks passed. Recording those checks updated one runtime counter. Only that file needed another approval, `76cfc0c2-692a-4028-baca-acfaf8cb722e`. The repaired verifier stamped all 29 approvals, and a fresh process accepted the stamp. The current PR description records the final recheck after publishing this evidence. [Current-base receipts](m3-review.md#review-after-merging-main)

After the Python cleanup merged at `b61046982`, the coordinator credited 29 prior reviews and reported 81 paths still needing review. Of these, 80 are eligible for submission. The remaining path, `experiments/harbor/uv.lock`, contains 640,091 bytes and exceeds the 262,144-byte whole-file limit. The production reader accepts a bounded diff for `bun.lock` only. In a read-only diagnostic the same diff builder produced an 11,851-byte representation for the Harbor lockfile, reproduced the changed bytes from the baseline and matched the full source digest. Crediting the file still requires support on the normal review path and an independent review. The earlier implementation stamp covers the pre-cleanup branch.

On December 8 the coordinator rechecked M3 at `13936fa8e` and credited 264 files from the earlier reviews. Independent Claude reviews `07bc365c-dcce-48de-ad3d-0f92afdce066` (64 files) and `74fcc9b5-48be-4dce-ba59-414561474953` (16 files) raised the count to 344. The remaining file was the Harbor Python lockfile.

[The reader patch](https://github.com/ArcadeAI/safeword/pull/9351) enabled the existing verified Git patch format for tracked `uv.lock` files. The regression first failed on the 256 KiB limit. With the patch all 135 packet and review-job tests passed. Independent review `891f3803-7872-4a09-8fd6-f297348b8990` approved the reader source and regression. A separate Claude review, `6439459c-8e7f-4bb7-8bff-b4985dbefde3`, approved the filelock version and distribution-hash changes in the actual 640,091-byte M3 lockfile.

The patched coordinator reported 345 approved files, zero outstanding and 32 contributing reviews. Its finish command stamped aggregate `ab0897436f67299fd06b1d8486409ff12eca1a18b458d96b82318a01d74241b4`. A fresh process using the independently reviewed candidate as its verifier accepted that identity. With default verifier discovery on this machine, the command returned `verified: false`. The default installation still needs the coordinator and reader changes.

## Surface evidence

| Surface | Observed comparison | Evidence limit |
| --- | --- | --- |
| Claude Code | Four fresh shift and café attempts reached the specialist. On café the moved final lost the fractional-size example during review. On shift the moved first and final drafts required conflict-message wording. | The moved reads preceded review entry. Neither difference establishes that placement caused it. |
| Codex | Four fresh attempts reached the specialist. Both moved runs read the guide before drafting. Both café placements reached reviewed acceptance. | Reading before drafting leaves receipt during review unknown. |

**Audit:** After integrating main at `2552e9bf4`, the architecture check found zero dependency violations across 619 modules and 1,105 dependencies. A separate static import walk found no cycle among the 50 Harbor scenario modules. The Python dead-code tool flagged ten fields in M3’s three typed dictionaries. Each field is part of the serialized evidence format and appears as a string key in the implementation. The project scans also reported candidates outside M3. All five generated surfaces matched.

**Documentation:** The [operator instructions](../../../experiments/harbor/scenario/README.md) describe the offline check. The [passage scorecard](../../../experiments/harbor/scenario/guidance-section-scorecard.md) links the eight attempts, costs and quality outcomes.

## Integration with the Go verification fix

At `e1e4539bb`, the repository generator rebuilt and checked all five delivery surfaces after the [Go fix](https://github.com/ArcadeAI/safeword/pull/9361) merged. M3 registers two additional Cursor files, `bdd/SCENARIO_GATE.md` and `review-spec/REVIEW.md`, in [the schema](../../../packages/cli/src/schema.ts). A fresh Cursor install therefore reports a different result from main. Compared with M3 immediately before the Go merge (`eb2e2ed8d`), all three Cursor operation result hashes stayed identical. Only the installed tree hash changed, from `6b4ef966…` to `7e67be96…`, after the installed test runner changed. The manifest records the resulting fixture and template digests. The [lifecycle contract](../../../packages/cli/tests/lifecycle/origin-main-contract.test.ts) pins `f22e2997` as its historical reference and computes the result and installed-tree digests independently.

The root [package manifest](../../../package.json) and `bun.lock` both pin minimatch 11.0.10. The Harbor lock check passed for 103 packages. The local approval-fence file belongs to Safeword's review ledger and is untracked. The staged and published changes contain no copy of that file.

All ten reviewed delivery checks ran after the integration, including the Docker controls and the scorecard rebuild. The [execution plan](execution-plan.md) records their receipts. Both strict Python checks passed (99 repository sources and four workflow-routing sources), as did the 895 schema checks before push. The pre-integration review covered 337 files; the new base required fresh review of both lockfiles and the generated Cursor fixtures.

The full dependency audit on December 12 found three moderate advisories in the website's CSS parser and four in Harbor's JSON dependency. In an isolated copy I tested css-what 8.1.0 with SVGO 4.1.0. Both supported Node versions, 22.23.2 and 24.18.1, produced byte-identical output to the previous parser for a styled SVG, and the website built all nine pages. Bun's audit passed. [CSS parser advisory](https://github.com/advisories/GHSA-4x64-245j-54h4)

Updating the transitive LangSmith package from 0.15.0 to 0.16.12 replaced orjson with meteorjson. Harbor stays at 0.25.0 with its tracing integration enabled. Harbor's locked audit passed across 102 packages, and all five trial-evidence tests passed, including the completion-feedback integration. [LangSmith release](https://pypi.org/project/langsmith/0.16.12/)

## Final M3 verification

Both full local CLI test runs passed 12,455 tests with 15 skips each. The acceptance suite passed all 602 scenarios and 12,451 steps. All 54 proof tests passed. Harbor ran 133 tests with two skips. Builds and type checks passed, including strict Python checks across 99 and four sources. The [execution plan](execution-plan.md) records ten passing delivery checks, including the Docker controls and offline scorecard rebuild.

The first combined run reported vulnerabilities in the user-installed Python scanner's own environment when it visited ignored Harbor trial directories. I reran the complete 32-command dependency check with the same pip-audit version in a fresh environment. It passed. The tracked checkout also passed all five dependency checks. Independent implementation review covered all 337 paths before these closing records were added.
