---
id: 8PS6H9
slug: deliver-reviewed-scenario-integration
type: task
subtype: bug-investigated
phase: verify
status: in_progress
created: 2026-12-04T13:38:47.416Z
last_modified: 2026-12-04T13:53:11.000Z
---

# Give reviewers a verified integration of scenario approval

**Goal:** Deliver the published scenario-approval shared base and its integration fixes for human review in PR #8883.

**Why:** A separate delivery record lets reviewers assess this integration while the remaining epic milestones continue.

This task covers the shared base published for the [scenario approval epic](../4C04D5-review-scenarios-before-user-approval/ticket.md), including M1 and its published follow-up. The delivery boundary is the branch proposed in [PR #8883](https://github.com/ArcadeAI/safeword/pull/8883). M3 and the epic retain their own completion criteria.

## Completion criteria

- Both published histories are ancestors of the integration branch. Generated files, installed mirrors and architecture agree with their sources.
- The shipped Claude Code and Codex plugins each ask once for a cleared revision, record one chat acceptance and resume without asking again. The ordinary planning transition requires a current acceptance.
- Harbor distinguishes earlier review from clearance of the final revision. The PR discloses the remaining early Codex question observed in the held-review control.
- The reviewer can find the tests, installed-client results, review findings and limitations for the shared base.
- The required dependency audit passes with its configured checks intact, and the documentation website builds with the resolved Mermaid dependency.

## Work Log

<!-- Progress history, not part of the accepted contract: record scope and decisions above. -->

- 2026-12-04T13:38:47.416Z Opened the integration task.
- 2026-12-04 Verified the published ancestry, installed clients, Harbor revision checks, derived files and index architecture. The [verification report](verify.md) records the results. The [M1 follow-up](../E3QJ69-withhold-premature-scenario-signoff/ticket.md) retains its open criterion for an early visible Codex question.
- 2026-12-04 Reopened verification after the newly published DOMPurify advisory failed CI. Updated the existing website override, reran the dependency audit and built the website with the patched library.

## Root Cause

The Harbor checkpoint verified feature bytes and review order, but a reviewer could omit the operator’s amended spec. Six offline relay cases accepted signoff with the spec missing from a required review. The historical comparison intentionally runs the general review first. Each configured policy now requires evidence that its reviewers received the effective spec.

The local Opus fallback scenario gave its compatibility check and review three seconds combined. A 3.5-second first probe reproduced the wrong failure classification even though Sonnet completed. With the suite’s standard budgets, the same probe finishes, Opus times out during review and Sonnet completes. All original assertions pass.
