# Verify approved ticket splits

Product revision `99b5fb240c0a78d2ce2aba28ca45d75c08540d1d` is under review in [the standalone command PR](https://github.com/ArcadeAI/safeword/pull/9358).

## Verify Checklist

**Test Suite:** The Node 22 CLI suite passed 12,453 tests across 777 files, including all 12 ticket split tests. Eleven CLI tests were skipped. The relay passed 198 tests with one skip, the collector passed 153, and all 81 release tests passed. The Node 24 package test step also passed. [Node 22 job](https://github.com/ArcadeAI/safeword/actions/runs/48247366617/job/148109185174)

**Gherkin:** ✅ Acceptance lane passes. All 602 scenarios and 12,451 steps passed on Node 24. Both full package jobs and all 12 CI checks passed. Three deployment jobs were skipped on this PR. [Node 24 job](https://github.com/ArcadeAI/safeword/actions/runs/48247366617/job/148109185181)

**Build:** The build inside the full package tests passed. All five generated surfaces matched their sources.

**Lint:** Local ESLint and Gherkin lint passed.

**Typecheck:** The local CLI TypeScript check passed as the final step of `scripts/dev bun run lint`.

**Scenarios:** The task uses CLI integration tests. On a complete garden plan the packaged Codex runtime created children A7ZMW5 and 9VHHKV. Repeating the command returned the same IDs and kept three ticket directories. An incomplete garden plan returned an error about the missing parent Product Plan section and preserved the single original ticket. The integration suite also covers interrupted writes, preserved user edits and recovery.

**Refactor:** The four production files match the previously reviewed implementation at M3 revision `7e5fa6bed`. The tests now own their fixture bytes.

**PR Scope:** The diff against main contains the standalone ticket, command, registration, documentation, tests, fixtures and generated artifacts. Decisions about when to suggest a split are in [the M3 guidance PR](https://github.com/ArcadeAI/safeword/pull/8719).

**Dependencies:** No dependency manifests or lockfiles changed.

**Audit:** Diff-scoped audit passed. Dependency analysis found zero violations across 88 modules and 151 dependencies. The command's integration tests cover the three task acceptance criteria, including preserving edits during recovery. The audit found no broken project references or workflow changes outside the ticket.

**Evidence limits:** Local package tests queued behind another checkout's full suite. The recorded package results above come from current-head CI. The command uses local ticket identities. Tracker-managed identities use their existing workflow.

## Independent review

Claude reviewed the implementation and tests and requested assertions on returned IDs. The updated test checks the first and repeated responses against the saved child IDs. Review `8cb48556-11b4-4d43-a4ef-74b214c8b553` approved the revised command, tests and documentation. The docs tell users to resume with the original plan. If recovery encounters a conflicting edit, the command names the affected file and asks the user to preserve their edit.
