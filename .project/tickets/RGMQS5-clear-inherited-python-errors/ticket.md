---
id: RGMQS5
slug: clear-inherited-python-errors
type: task
phase: done
status: done
created: 2026-12-06T00:10:14.394Z
last_modified: 2026-12-06T06:51:18Z
---

# Restore a passing Python type check for contributors

**Goal:** Resolve the inherited strict mypy errors reported by both repository type-check commands.

**Why:** Contributors need the repository type check to distinguish a new regression from existing failures.

[GitHub issue 9109](https://github.com/ArcadeAI/safeword/issues/9109) tracks this work independently of the M3 branch.

## Reproduction and baseline

Run `uv run --locked mypy .` at the repository root. From `experiments/harbor/workflow-routing/`, run `../../../.venv/bin/mypy .` to check its separate module root with the same pinned mypy. Keep both results visible because their imports overlap.

At M3 commit `e795a9964`, the root command reported 1,248 errors in 64 files. With the same discovery rules, main at `da73d62c1` reported 1,254 errors. Each of the 1,248 remaining M3 diagnostics matched a path, line and message on main. The standalone command separately reported 56 errors in four files, including imports. The 19 Harbor Python files changed for M3 were clear.

## Completion criteria

Both commands exit successfully under the existing strict settings, cover the same maintained sources, and preserve the experiment launch commands and test discovery. Until then, the repository type check is failing.

## Work Log

<!-- Progress history, not part of the accepted contract: record scope and decisions above. -->

- 2026-12-06T00:10:14.394Z Started: Created ticket RGMQS5

### First cleanup batch

The first PR covers intake fixture preparation, decision grading and the callers that consume their results. It leaves both strict checking configurations and the discovery rules intact. The full ticket stays open.

- The root check fell from 1,248 errors in 64 files to 988 in 61, with 93 sources checked in both runs. Comparing the diagnostic messages and their frequency per path showed 260 removed and zero added.
- The standalone workflow-routing check still reports 56 errors in four files. Some of those files also appear in the root check.
- Harbor unittest discovery ran 133 tests with two skips. The intake prepare command produced a bookmark fixture with the supplied preference and an archive containing both native plugins.
- Independent review flagged optional catalog lookups in two tests and untyped functions in the decision grader. This batch now checks those lookups and types the grader, including the inputs and results used by its callers.

### Complete cleanup under review

The remaining changes cover the Harbor agents, relay, reporting, grading, fixtures, archived controls and their tests. Local declarations describe the interfaces used from the pinned Harbor 0.25.0 and harbor-langsmith 0.3.1 packages. Contributors can run the root checker without installing the model providers. The declarations add sources to discovery. The strict settings, both module roots and the existing exclusions are intact.

- Both completion commands exited zero. The root checked its previous 93 sources and six additional declaration files. Workflow routing checked its three original scripts and a shared bundle reader.
- The Harbor test suite discovered 133 tests, with its two live-model controls skipped. The workflow-routing prepare command calibrated each starter and reference against the actual grader. The compact plugin archive matched the pre-change archive byte for byte.
- Review the interfaces and observable behavior of the direct PR diff. The work changes how missing required archive members, malformed inputs and absent expected values are reported. Stored receipts and frozen archives remain inputs to the tests.

### Findings from verification

Four independent Claude reviews approved the Python changes. The suggested archive compatibility check compared the old and new native policy readers on the same three inputs. Both returned the legacy policy for an old hook, selected specialist-first for a new hook, and raised a missing-member error for an absent hook. The unchanged GEPA cost reader still expects a non-null agent result. Neither paid live control ran.

The delivery audit found GHSA-3924-r96c-gp9w in minimatch 11.0.8 and filelock advisories in both Python locks. The JavaScript override now selects 11.0.10 and both Python locks select 4.3.3. Bun and both uv audits passed after these updates. Independent review approved the dependency updates and a locally generated architecture update. GitHub then rejected the architecture update. A clean checkout reproduced that failure. Regeneration there restored the exact file from the M3 base, and the clean-checkout freshness check passed.

An offline comparison against the installed Harbor packages identified two declaration corrections. Claude's permission mode accepts six named values and None. The base agent accepts five positional arguments after self. The corrected declarations passed strict mypy and Ruff. The independent intake reviewer approved the updated packet.

### Closed with verification evidence

- 2026-12-06T06:46:44Z Done: Both strict type checks passed at `4afd1c4ee`, the root command on 99 sources and standalone workflow routing on four. The full evidence is in [verify.md](./verify.md).
- 2026-12-06T06:51:21.674Z Phase: verify → done
- 2026-12-06T06:51:21.801Z Phase: verify → done
