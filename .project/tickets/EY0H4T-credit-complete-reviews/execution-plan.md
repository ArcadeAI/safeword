# Execution Plan: Finish a bounded implementation review

**Status:** planned
**Prepared on:** 2026-12-06

## Pull-request slicing

**Decision:** one pull request

**Rationale:** Dispatch, authenticated history, the writer and the resume verifier implement one authorization boundary. Shipping a writer without its verifier would create incompatible stamps. Keep small commits on the coverage branch.

## PR 1 — Credit complete implementation reviews

- **Purpose:** Let a maintainer finish and resume an independent review even when the change exceeds one packet.
- **Boundary:** The shared implementation stamp, preview, bounded coordinator submission and reporting across all four hosts. M3's independent run belongs to its maintainer.
- **Prerequisites:** None.
- **Proof:** A disposable Git project with 65 changed files and a real coordinator, public CLI, writer and verifier. Substitute only the provider transport. Add lossless deletion, archive and lockfile capture with a current and a failing example.
- **Completion signal:** After the missing last portion is approved, exit cites both reviews and a fresh process reuses them. A single edit blocks just its portion. A mixed-version consumer refuses aggregate evidence.
- **Relies on an unmerged successor:** no

### Tasks and tests

For the buffered progress regression, use a fresh signed-in host and a counting transport. Compare emission of the complete user-visible path and reason with the time the reviewer receives the packet. Exercise interruption and an actual merge separately. With the Cursor hooks installed, the first continuation must display the report and hold dispatch. Only the matching native delivery event releases the same report. Check failed and missing delivery as well as success. For Codex and OpenCode, qualify the adapter's own display observation and verify missing presentation holds dispatch before claiming four-host release readiness.

For quiet recovery, reopen the same uncertain review in three independent chats. Inspect the actual final replies and transport counts for prompts, manual recovery steps and new submissions. Check explicit retry separately with a counting transport, including concurrent clicks, a killed caller, and a late original verdict. Never exercise a paid replacement to qualify the flow.

**Starting point.** Implementation Plan approved at 79ae13fbe, design approval not required. Manual dispatch, archive/member and lockfile handling, linked retries and aggregate admission exist. The M3 stamp used 29 approvals on its new base. None of that demonstrates reuse across a merge, automatic completion or a single authorized replacement. Keep these open until current proofs pass.

1. **RED first — partial reuse after a real merge.** Extend `packages/cli/tests/fixtures/implementation-coverage.ts` and `packages/cli/tests/integration/implementation-coverage.test.ts` with a mixed approval for files 64 and 65 on a feature branch. Commit new starting contents for 65 on main, merge main while preserving 65’s final bytes, and run packaged status and the fresh stamp reader. Assert 64 retains its original review ID, only 65 is held, and its starting contents are named. Run the integration proof below before production edits. Today the changed base discards all credit. Use the installed executable-RED workflow for the matching scenario, retaining the assertion failure. An undefined step or a broken fixture is not evidence.
2. **GREEN — compare each subject.** Extend coverage-inventory, coverage-attempt and implementation-coverage under packages/cli/src/review. Authenticate both sides, mode, representation, required packet context, reviewer policy, checkout, branch and ancestry against the original immutable job. Capture dispatch HEAD for new jobs. Handle legacy missing facts explicitly. Exercise all four merge outline rows, changed packet-wide interface, changed branch, ambiguous ancestry, damaged history, retained rejection, withdrawal and reintroduction, linked repair and retention sweep. Run integration then tagged BDD. Check surviving IDs and named outstanding subjects at both status and fresh gate. Refactor comparison only after both pass.
3. **RED/GREEN — finish and resume.** In the same public CLI fixture add a counting reviewer executable and durable event log; invoke finish on 65 small files, interrupt after the 64-file approval and resume by ticket in a new process. First assert the missing finish/progress behavior, then implement the shared coordinator reservation and CLI entry point. Race manual overlapping dispatch with two finish callers, suspend before and after job claim, and deliver late authoritative results. Assert 64 approved/one outstanding, bounded packets, one send per file, preserved budget, and exit after 65 approvals. Check held, rejected, unsupported and failed dispositions and existing manual selectors.
4. **RED/GREEN — one exceptional spend.** Extend the integration fixture with a deliberately ambiguous fake provider delivery. Verify the short-lived warning through the OS device-owner dialog in a local terminal on the same checkout. A buffered host can hand off a selected retry to that terminal. Capture the warning before any decision. Decline, omit a reply, send an agent-issued reply, replay in another session, alter scope and exhaust budget: assert zero replacements. Exercise the real coordinator through the selected retry action with a disposable authenticator and an isolated counting transport. Probe actual OS capability separately without granting live consent. A positive event consumes authorization and reserves one linked ID atomically. Double-click, race two callers, restart on both sides of the send boundary and lose the replacement response. Assert at most one replacement and no new offer in the family. Deliver original approval/rejection before claim, then after send in each order: require zero unnecessary sends, stale stamp rejection after a late adverse result and a findings-linked repair before exit. Re-run current and released single-ID reader/writer pairing. No real duplicate spending or fabricated production user event is part of the proof.
5. **RED/GREEN — maintainer display and host wiring.** Bind the two new UX examples in `packages/cli/features/steps/credit-complete-reviews.steps.ts` to real command calls and saved transport events. Run tagged BDD below. First observe failed progress/order assertions. Implement ordinary CLI progress, report-only first response on buffered hosts, scope recheck before continuation and failure hold. Update CLI help and four shipped host guides. Qualify each supported installed host on the disposable fixture: request finish, interrupt, resume, merge main, capture visible counts/path/reason and ordered submission events. Inject a presentation failure and verify no repeat. Capture build IDs and actual displayed messages. Tool JSON and generated parity alone cannot qualify display. For retry handoff test host-authored user vs agent events against the isolated transport only; absent native evidence leaves that path on Wait. Keep failed or missing host proof visible and hold release.
6. **Retained coverage and rollout.** In the integration and tagged BDD lanes rerun the other eight accepted examples: last portion, overlap, ineligible input, oversized retry, unchanged/edited/expanded resume and fresh approval after an edit. Exercise bounded follow-up with full feedback, withdrawn/renamed paths, precise archive members and lockfile diffs, malformed/oversized archives, reader capability, runtime fence and damaged or missing jobs. Use the qualified Python path and the v2.0.1 Git tag; a skipped compatibility or archive test supplies no proof. Roll back finish and cross-base reuse in the disposable fixture and verify manual same-base coverage; the older single-review reader must hold aggregate-only exit. Retest the current reader with retained history. Reconcile smaller refactors in separate green commits.
7. **Qualification.** Generate through `scripts/dev bun packages/cli/scripts/check-generated-surfaces.ts --fix` after template changes and sync installed files using the repository installer. Check generated surfaces and parity, build, lint, all tests, then verify and audit through the native ticket workflow. Keep Vitest serialized. Record actual executable RED and delivery receipts; leave historical proof gaps open until current receipts exist. Keep the signed feature unchanged and use the targeted WIP acceptance configuration. Any final-phase conflict over signed bytes must go through the native supported review path.

Run from the repository root. Target integration with `scripts/dev bun run test packages/cli/tests/integration/implementation-coverage.test.ts`. Run the ten scenarios including every outline row with `scripts/dev bun x cucumber-js --config packages/cli/tests/fixtures/coverage-cucumber.mjs features/credit-complete-reviews.feature`. Run `scripts/dev bun packages/cli/scripts/check-generated-surfaces.ts`, `scripts/dev bun scripts/parity-check.ts`, `scripts/dev bun run build`, `scripts/dev bun run lint` and `scripts/dev bun run test:all` sequentially before final verification. Capture real host qualification through a project-contained runner, `scripts/dev bun packages/cli/scripts/qualify-coverage-hosts.ts`, to be added in step 5. It must exercise the prepared fixture on each actual host, compare the captured visible events against the independent transport log, and return nonzero for a missing, unsupported or failing surface.

## Obligation ownership

Add two controls to the integration proof above. In step 2, instrument the disposable coordinator's coverage-status reads. Exercise one unrelated chat turn through the native hook; require zero coverage reads. Explicit status, resume and stamp verification each require a fresh read. In step 6, reject a full portion, edit one file and delete another, recompute selectors, and submit two linked follow-ups. After the first approval only the unresolved subject stays open. Assert both received the original findings. An unrelated follow-up ID or missing findings must refuse resolution. Make a single subject plus its full findings and required context exceed the capture limit: require the named limit, no truncated submission, and continued refusal of exit. Both controls must pass in the `coverage` proof.

| Accepted obligation | Owning PRs |
| --- | --- |
| All ten scenarios, named recovery paths, durable receipts and legacy compatibility | PR 1 |
| Merge comparison, retry authorization and rejection precedence, display ordering on each supported host, both rollback levels and current proof | PR 1 |
| M3 archive, lockfile and runtime fence representation, shared host routing and operator documentation | PR 1 |

## Deferred scope ownership

- The M3 maintainer owns running this entry point on the live M3 change and publishing the actual coverage results. No duplicate live trials.
- Other phase exit policies and merge authority remain outside scope.

## Decision accounting

- Verify a selected single paid replacement using an OS-owned challenge: unchanged. Both generated runtimes must contain the reviewed Swift source and invoke the system interpreter with the restricted environment and bounded wait. Verify that the coordinator receives the child result under the original job lock. A fake authenticator proves the coordinator rules only.

**Separate native confirmation proof.** In a disposable macOS checkout using only the counting reviewer, a maintainer can select the uncertain original with `safeword review coverage retry --ticket <fixture-ticket> --original <fixture-original>` in a real local terminal. Observe the original ID and possible double charge in the OS dialog. Closing it must leave one original packet. A separate positive control requires the maintainer's genuine biometric input and may send at most one packet to the local counting reviewer. Repeat opening and the late original must preserve that bound. Record runtime version, dialog observation and before/after counts; never capture biometric data. A capability probe or a substituted authenticator cannot close the positive native control. Until a willing maintainer performs it against the local reviewer, record it as open. No production provider is involved.

- How to credit multiple portions: unchanged.
- What a reviewer receives for inputs with special representations: unchanged.
- Archive reader dependency: unchanged.
- Downgrade behavior for an aggregate stamp: unchanged.

- Recognize unchanged reviewed work after merging main: unchanged.
- Resume automatic dispatch from durable coordinator state: unchanged. Includes the scoped single-use offer and late-result reconciliation.
- Publish the explanation before starting a repeat: unchanged.

The documentation test must open the delivered TDD guide for each host, follow its link to the selected retry procedure, and run the packaged help for each public command. Assert progress-before-preview in the ordinary path and the duplicate-charge warning, macOS confirmation and waiting behavior in the selected path. Exercise the remaining documented commands and help for archive limits and drift. Removing a required phrase or breaking its guide link must fail the test.

## Proof specifications

| Proof ID | Method | Scope | Boundary exercised | Qualifies as | Currency | Invocation |
| --- | --- | --- | --- | --- | --- | --- |
| coverage | command | integration | CLI dispatch, immutable jobs, writer and fresh-process verifier in a real Git checkout | real_boundary | current_required | {"type":"command","cwd":".","argv":["scripts/dev","bun","run","test","packages/cli/tests/integration/implementation-coverage.test.ts"]} |
| scenarios | command | E2E | Ten accepted scenarios at the packaged command and gate | real_boundary | current_required | {"type":"command","cwd":".","argv":["scripts/dev","bun","x","cucumber-js","--config","packages/cli/tests/fixtures/coverage-cucumber.mjs","features/credit-complete-reviews.feature"]} |
| host-display | command | E2E | Visible progress and explanation before submissions on the four native host surfaces | real_boundary | current_required | {"type":"command","cwd":".","argv":["scripts/dev","bun","packages/cli/scripts/qualify-coverage-hosts.ts"]} |
| documentation-contract | command | integration | Shipped guide and command help exercised through the documentation cases in the coverage integration suite | real_boundary | current_required | {"type":"command","cwd":".","argv":["scripts/dev","bun","run","test","packages/cli/tests/integration/implementation-coverage.test.ts","-t","shipped guidance and CLI help"]} |

## Delivery checklist

<!-- safeword:delivery-checklist:v1 -->

| ID | Category | Obligation | Owner | Required proof | Disposition | Evidence class | Revision | Evidence, reason, or dependency |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| outcome-scope | outcome and scope | Exit and resume the 65-file implementation | contributor | coverage | open | missing | | |
| resolved-decisions | resolved decisions | Reconstruct reviewed source and enforce the recorded policy | contributor | coverage | open | missing | | |
| pr-decomposition | dependency and pull-request decomposition | Exercise the coherent CLI-to-stamp slice | contributor | coverage | open | missing | | |
| testing | testing | Prove all ten accepted scenarios at the actor boundary | contributor | scenarios | open | missing | | |
| data-compatibility | data and compatibility | Read old single-ID receipts and reject unsupported aggregate stamps on old readers | contributor | coverage | open | missing | | |
| monitoring | monitoring and failure signals | Return named outstanding subjects and dispositions | contributor | coverage | open | missing | | |
| security-privacy | security and privacy | Reject untrusted bytes, wrong bindings and unsupported archive entries | contributor | coverage | open | missing | | |
| rollout-rollback | rollout and rollback | Exercise mixed versions and recovery on a capable bundle | contributor | coverage | open | missing | | |
| documentation | documentation | Exercise documented preview, run, status, ordinary finish and resume. Check four shipped guides and CLI help for merge explanations, outstanding files, archive limits, source and context drift, and the original single-ID path. Verify that only selecting retry exposes possible double charging, separate local macOS confirmation and waiting when unavailable. | contributor | documentation-contract | open | missing | | |
| ownership-dependencies | ownership and human dependencies | Qualify visible progress and merge explanations in all four host sessions | contributor | host-display | open | missing | | |
| native-confirmation | ownership and human dependencies | Observe the OS double-charge warning and give genuine biometric input against the local counting reviewer. | human | | pending_human | missing | | Requires a willing device owner on an enrolled macOS machine with the production provider disconnected. |
| completion-evidence | completion evidence | Record receipts, exact coverage and named outstanding work across resume | contributor | coverage | open | missing | | |
