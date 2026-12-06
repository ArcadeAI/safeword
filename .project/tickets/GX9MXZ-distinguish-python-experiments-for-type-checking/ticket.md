---
id: GX9MXZ
slug: distinguish-python-experiments-for-type-checking
type: task
phase: done
status: done
created: 2026-12-02T14:46:11.523Z
last_modified: 2026-12-06T00:10:14.394Z
---

# Distinguish Python experiments for type checking

**Goal:** Give mypy the same module identities that each experiment uses at runtime.

**Why:** A filename collision stops the repository check before it can report type errors.

## Reproduction

Run `.venv/bin/mypy --no-incremental .` from the repository root. On both M1 and its shared base `c17b5fae3`, mypy 2.3.1 assigns the module name `run` to both `experiments/gepa-review-spec/gepa/run.py` and `experiments/harbor/intake/run.py`. Checking just the two Harbor runners finds the same collision between `intake/run.py` and `scenario/run.py`.

Using the Harbor directory as an explicit package base gets past those runners. The repository check then encounters two modules named `prepare`, under `preservation-pilot` and `workflow-routing`. The M1 adapter and its tests pass strict mypy with the Harbor package base.

## Completion criteria

The repository type-check entry point traverses all experiment roots using their runtime import names. Demonstrate that it reaches type analysis for both pairs of scripts and that existing Harbor launch commands and test discovery still work.

## Work Log

<!-- Progress history, not part of the accepted contract: record scope and decisions above. -->

- 2026-12-02T14:46:11.523Z Started: Created ticket GX9MXZ
- 2026-12-05 Verified that root mypy discovers the GEPA runner as `run`, the Harbor runners as `intake.run` and `scenario.run`, and the preservation script as `prepare`. The repository typecheck plan invokes the workflow-routing project separately and checks its own `prepare`. All four scripts reached type analysis. Private runs and generated environments are excluded by their Git ignore rules. Strict checking remains enabled. The root invocation exposed 1,492 type errors. The separate routing invocation exposed 56, including imported files. These counts overlap. For comparison, a like-for-like Harbor-only probe reported 1,220 errors on main and 1,458 on the M3 branch.
- 2026-12-05 Completed discovery verification. The Harbor suite ran 133 tests with two skips. All 19 M3 Python files are clear under strict mypy. The owner assigned the inherited diagnostics to [the Python type-check cleanup](../RGMQS5-clear-inherited-python-errors/ticket.md). The repository type check still fails.
