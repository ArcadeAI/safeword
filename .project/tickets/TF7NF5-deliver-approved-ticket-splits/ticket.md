---
id: TF7NF5
slug: deliver-approved-ticket-splits
type: task
phase: intake
status: in_progress
created: 2026-12-09T06:45:22.243Z
last_modified: 2026-12-09T06:45:22.243Z
---

# Deliver approved ticket splits independently of scenario guidance

**Goal:** Ship the existing ticket split command with its own tests, CLI documentation and review.

**Why:** M3 evaluates guidance. The command creates child tickets and recovers interrupted writes, so it needs its own delivery.

## Delivery scope

Extract the implemented `safeword ticket split` command from the M3 guidance branch. The CLI accepts an already approved allocation, creates reviewable child tickets, and preserves edits when a split is interrupted. The author instructions for deciding when to suggest a split belong to M3.

The command implementation matches M3 revision `7e5fa6bed`. Its tests use the eight input documents from each of the original complete and incomplete garden examples. The examples now live with the CLI tests.

## Acceptance checks

- A complete plan creates two children and returns their IDs. Repeating the command with the same plan returns the same IDs.
- An incomplete parent plan leaves the original ticket intact.
- The existing interruption and concurrent-edit tests pass on the independent branch.

## Work Log

<!-- Progress history, not part of the accepted contract: record scope and decisions above. -->

- 2026-12-09T06:45:22.243Z Started: Created ticket TF7NF5
