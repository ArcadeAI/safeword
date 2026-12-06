# Verification for RGMQS5

The two strict Python checks pass at implementation commit `4afd1c4ee`. The root baseline was 1,248 errors across 64 files. Standalone workflow routing had 56 errors across four files. The two checks overlap.

## Verify Checklist

**Test Suite:** Harbor passed 131 of 131 offline tests. Discovery found 133 tests, including two opt-in live-model checks that skipped. The first broad CLI run timed out in a hook-reset fixture. The second failed four cases across hook reset, review routing and coding authorization. After isolating the hook-file tests from npm installation, all 11 passed with the real setup and reset CLI and the original file assertions. Two of the other three cases passed in a focused rerun. The OpenCode route with a funded deadline failed again in that rerun and passed unchanged when run alone. The cause of those three intermittent failures is unresolved.

**Gherkin:** A complete acceptance run passed all 602 scenarios and 12,451 steps. A subsequent run during a distribution rebuild passed 597 of 602 scenarios. Five examples in the predictable-CLI feature received empty JSON output. After the build finished, a focused run covering all five passed all 10 scenarios and 200 steps with the original time limits. The separate BDD proof lane passed all 54 tests at `4afd1c4ee`.

**Build:** The repository builds passed for the CLI, collector, website and Go checker.

**Lint:** Repository lint and formatting passed. Ruff checked all 73 changed Python sources and declarations. The architecture freshness check passed against the staged index and in GitHub lint after regenerating from a clean checkout.

**Typecheck:** Root `uv run --locked mypy .` passed on 99 sources, including six declarations for the pinned vendor packages. Standalone `../../../.venv/bin/mypy .` in `experiments/harbor/workflow-routing` passed on four sources. Both checks passed without an incremental cache. Repository TypeScript checks also passed.

**Scenarios:** Both type checks and the task's launch and discovery requirements were exercised. This task has no feature-scenario ledger.

**Refactor:** Harbor's shared archive reader validates file members and closes their streams. Workflow routing shares its archive helpers. The GEPA adapter was exercised with recorded outputs and captured trajectories.

**PR Scope:** ✅ Diff matches RGMQS5 against its direct M3 base, `c3e71d056`. It includes the Python fixes, vendor declarations, lock updates required by the dependency audit and the hook-reset test fixture correction needed for delivery verification. The generated architecture document is byte-identical to the M3 base.

**Dep Drift:** The JavaScript, Python and Go audits passed after updating minimatch and filelock. No runtime dependency was added.

**Parent Epic:** RGMQS5 tracks inherited type errors independently of M3. PR 9138 targets the M3 branch because it supplies Python module discovery.

**Reconcile:** Audit passed. Neither revision had a top-level cycle in the Harbor modules checked. The static unused-code findings included unittest discovery hooks, GEPA callbacks, third-party fields and persisted keys used at runtime.

**Experience:** A contributor can prepare a bookmark fixture and run both type checks with the existing pinned mypy. The extra directory change for workflow routing remains the least convenient step.

**Surface Evidence:** See the checks below.

| Surface | Observed result |
| --- | --- |
| Bookmark intake | Replayed the prepare command at `4afd1c4ee`. The fixture retained the duplicate-label preference and both native plugins. Its archive matched the recorded commit and SHA-256 `04f8ae4974a054e3e5d8f32b489f2e0c508f91a1370f6aa233d267e488999915`. |
| Workflow routing | Each of the six starters scored 0 and each reference scored 1. The compact bundle was byte-identical to the pre-change file. |
| Frozen plugin compatibility | The old and new policy readers agreed on a legacy hook, a current hook and a missing hook, including the raised exception. |
| GEPA integration | Cached evaluation, reflection and seed and non-seed archive packaging worked offline. |
| Independent review | Four source reviews approved the Python changes. A fifth approved the dependency and generated-document patch. Review `aff99d36-9d71-47d8-8d6b-56cad7c7a688` approved the hook fixture change. |

**Evidence limits:** No paid optimization trial was run. GitHub reported 13 passing checks and three skips on the preceding `9d8cac21f` commit. The exact closure commit's local verification and hosted CI are separate merge checks.
