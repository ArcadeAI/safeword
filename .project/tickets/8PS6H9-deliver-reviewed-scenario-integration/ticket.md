---
id: 8PS6H9
slug: deliver-reviewed-scenario-integration
type: task
phase: intake
status: in_progress
created: 2026-12-04T13:38:47.416Z
last_modified: 2026-12-04T13:38:47.416Z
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

## Work Log

<!-- Progress history, not part of the accepted contract: record scope and decisions above. -->

- 2026-12-04T13:38:47.416Z Started: Created ticket 8PS6H9
