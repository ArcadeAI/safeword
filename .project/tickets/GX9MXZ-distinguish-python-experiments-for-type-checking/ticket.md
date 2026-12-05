---
id: GX9MXZ
slug: distinguish-python-experiments-for-type-checking
type: task
phase: intake
status: open
created: 2026-12-02T14:46:11.523Z
last_modified: 2026-12-02T14:46:11.523Z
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
