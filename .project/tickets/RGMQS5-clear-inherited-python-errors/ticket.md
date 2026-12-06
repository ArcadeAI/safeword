---
id: RGMQS5
slug: clear-inherited-python-errors
type: task
phase: intake
status: in_progress
created: 2026-12-06T00:10:14.394Z
last_modified: 2026-12-06T00:10:14.394Z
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
