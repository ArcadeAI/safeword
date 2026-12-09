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

Keep the packaged Cursor ordering regression. The first continuation must display the outstanding path and reason and hold dispatch. Only the matching delivery event releases that report in the same chat. Use the host observations already recorded in verify.md, including failed or inconclusive observations.

Use the recorded chat reopens and the automated counting-reviewer test for quiet waiting. Check for zero new submissions and the original review ID.

**Starting point.** Implementation Plan approved at 79ae13fbe, design approval not required. Manual dispatch, archive/member and lockfile handling, linked retries and aggregate admission exist. The M3 stamp used 29 approvals on its new base. None of that demonstrates reuse across a merge, or automatic completion. Keep these open until current proofs pass.

1. **RED first — partial reuse after a real merge.** Extend `packages/cli/tests/fixtures/implementation-coverage.ts` and `packages/cli/tests/integration/implementation-coverage.test.ts` with a mixed approval for files 64 and 65 on a feature branch. Commit new starting contents for 65 on main, merge main while preserving 65’s final bytes, and run packaged status and the fresh stamp reader. Assert 64 retains its original review ID, only 65 is held, and its starting contents are named. Run the integration proof below before production edits. Today the changed base discards all credit. Use the installed executable-RED workflow for the matching scenario, retaining the assertion failure. An undefined step or a broken fixture is not evidence.
2. **GREEN — compare each subject.** Extend coverage-inventory, coverage-attempt and implementation-coverage under packages/cli/src/review. Authenticate both sides, mode, representation, required packet context, reviewer policy, checkout, branch and ancestry against the original immutable job. Capture dispatch HEAD for new jobs. Handle legacy missing facts explicitly. Exercise all four merge outline rows, changed packet-wide interface, changed branch, ambiguous ancestry, damaged history, retained rejection, withdrawal and reintroduction, linked repair and retention sweep. Run integration then tagged BDD. Check surviving IDs and named outstanding subjects at both status and fresh gate. Refactor comparison only after both pass.
3. **RED/GREEN — finish and resume.** In the same public CLI fixture add a counting reviewer executable and durable event log; invoke finish on 65 small files, interrupt after the 64-file approval and resume by ticket in a new process. First assert the missing finish/progress behavior, then implement the shared coordinator reservation and CLI entry point. Race manual overlapping dispatch with two finish callers, suspend before and after job claim, and deliver late authoritative results. Assert 64 approved/one outstanding, bounded packets, one send per file, preserved budget, and exit after 65 approvals. Check held, rejected, unsupported and failed dispositions and existing manual selectors.
4. **Uncertain delivery.** Use a counting reviewer to check that three reopens preserve the original ID and current approvals and send zero new packets. Interrupt after reservation before launch and again after the send marker. Recover a confirmed unsent job, hold the ambiguous send, then check an authoritative late result through normal status.
5. **Maintainer display and host wiring.** Run the tagged command scenarios and the packaged Cursor ordering regression. Preserve the existing host observations and their limits. PR 1’s contributor owns the known Codex and OpenCode defect. At each supported pre-shell boundary, hold the continuation until the matching visible report is observed for that conversation. Add a deterministic adapter fixture that denies dispatch for missing, mismatched and other-session reports, and admits the matching report. Count submissions at the test transport. This planned test uses recorded or synthetic host events. Actual live display beyond the saved observations remains unverified. Additional live cross-host timing trials are outside this delivery.
6. **Retained coverage and rollout.** In the integration and tagged BDD lanes rerun the other eight accepted examples: last portion, overlap, ineligible input, oversized retry, unchanged/edited/expanded resume and fresh approval after an edit. Exercise bounded follow-up with full feedback, withdrawn/renamed paths, precise archive members and lockfile diffs, malformed/oversized archives, reader capability, runtime fence and damaged or missing jobs. Use the qualified Python path and the v2.0.1 Git tag; a skipped compatibility or archive test supplies no proof. Roll back finish and cross-base reuse in the disposable fixture and verify manual same-base coverage; the older single-review reader must hold aggregate-only exit. Check that a retention sweep preserves uncited rejections and that withdrawing then reintroducing the same path restores its findings. Retest the current reader with retained history. Reconcile smaller refactors in separate green commits. The oversized submission is an existing regression. No historical failure was observed. All other missing or stale historical evidence remains open.
7. **Documentation contract.** Add `packages/cli/tests/integration/coverage-guidance.test.ts` with a packaged-help and shipped-guide check. Run that exact file. An absent file, zero executed tests, or a missing required instruction leaves the obligation open. Capture a failure before repairing the missing documentation. Update `packages/cli/src/cli-protocol/catalog.ts`, the CLI reference, and the shared source `packages/cli/templates/skills/bdd/TDD.md`. Regenerate the Claude and Codex guides and exercise the schema-installed Cursor and OpenCode copies. Check finish/resume, counts and explanations, manual controls, aggregate and single-ID stamping, archive limits, open findings, drift and quiet waiting through their documented entry points. Check actual packaged help for the advertised operations and options.
8. **Qualification.** Generate through `scripts/dev bun packages/cli/scripts/check-generated-surfaces.ts --fix` after template changes and sync installed files using the repository installer. Check generated surfaces and parity, build, lint, all tests, then verify and audit through the native ticket workflow. Keep Vitest serialized. Record actual executable RED and delivery receipts; leave historical proof gaps open until current receipts exist. Keep the signed feature unchanged and use the targeted WIP acceptance configuration. Any final-phase conflict over signed bytes must go through the native supported review path.

Run from the repository root. Target integration with `scripts/dev bun run test packages/cli/tests/integration/implementation-coverage.test.ts`. Run the ten scenarios including every outline row with `scripts/dev bun x cucumber-js --config packages/cli/tests/fixtures/coverage-cucumber.mjs features/credit-complete-reviews.feature`. Run `scripts/dev bun packages/cli/scripts/check-generated-surfaces.ts`, `scripts/dev bun scripts/parity-check.ts`, `scripts/dev bun run build`, `scripts/dev bun run lint` and `scripts/dev bun run test:all` sequentially before final verification.

## Obligation ownership

Add two controls to the integration proof above. In step 2, instrument the disposable coordinator's coverage-status reads. Exercise one unrelated chat turn through the native hook; require zero coverage reads. Explicit status, resume and stamp verification each require a fresh read. In step 6, reject a full portion, edit one file and delete another, recompute selectors, and submit two linked follow-ups. After the first approval only the unresolved subject stays open. Assert both received the original findings. An unrelated follow-up ID or missing findings must refuse resolution. Make a single subject plus its full findings and required context exceed the capture limit: require the named limit, no truncated submission, and continued refusal of exit. Both controls must pass in the `coverage` proof.

| Accepted obligation | Owning PRs |
| --- | --- |
| All ten scenarios, named recovery paths, durable receipts and legacy compatibility | PR 1 |
| Merge comparison, quiet waiting and rejection precedence, the Cursor ordering regression and existing host observations, both rollback levels and current proof | PR 1 |
| Correct the Codex and OpenCode pre-shell holds and qualify them with offline adapter fixtures | PR 1 |
| M3 archive, lockfile and runtime fence representation, shared host routing and operator documentation | PR 1 |

## Deferred scope ownership

- The M3 maintainer owns running this entry point on the live M3 change and publishing the actual coverage results. No duplicate live trials.
- Other phase exit policies and merge authority remain outside scope.

## Decision accounting

- How to credit multiple portions: unchanged.
- What a reviewer receives for inputs with special representations: unchanged.
- Archive reader dependency: unchanged.
- Downgrade behavior for an aggregate stamp: unchanged.

- Recognize unchanged reviewed work after merging main: unchanged.
- Resume automatic dispatch from durable coordinator state: unchanged. Reconcile the original job on resume.
- Publish the explanation before starting a repeat: unchanged.

Exercise shipped CLI help and the documented preview, run, status and finish operations. Check progress before dispatch, quiet waiting, archive limits and drift.

## Proof specifications

| Proof ID | Method | Scope | Boundary exercised | Qualifies as | Currency | Invocation |
| --- | --- | --- | --- | --- | --- | --- |
| coverage | command | integration | CLI dispatch, immutable jobs, writer and fresh-process verifier in a real Git checkout | real_boundary | current_required | {"type":"command","cwd":".","argv":["scripts/dev","bun","run","test","packages/cli/tests/integration/implementation-coverage.test.ts"]} |
| scenarios | command | E2E | Ten accepted scenarios at the packaged command and gate | real_boundary | current_required | {"type":"command","cwd":".","argv":["scripts/dev","bun","x","cucumber-js","--config","packages/cli/tests/fixtures/coverage-cucumber.mjs","features/credit-complete-reviews.feature"]} |
| cursor-ordering | command | integration | Cursor holds dispatch until delivery of the matching report | real_boundary | current_required | {"type":"command","cwd":".","argv":["scripts/dev","bun","run","test","packages/cli/tests/smoke/coverage-progress.test.ts","-t","waits for Cursor to deliver the exact report"]} |
| buffered-hold | command | integration | Planned offline Codex and OpenCode adapter fixtures for missing and matching reports | real_boundary | current_required | {"type":"command","cwd":".","argv":["scripts/dev","bun","run","test","packages/cli/tests/integration/buffered-coverage-hold.test.ts"]} |
| documentation-contract | command | integration | Shipped guide and command help exercised through the documentation cases in the coverage integration suite | real_boundary | current_required | {"type":"command","cwd":".","argv":["scripts/dev","bun","run","test","packages/cli/tests/integration/coverage-guidance.test.ts"]} |

## Delivery checklist

<!-- safeword:delivery-checklist:v1 -->

| ID | Category | Obligation | Owner | Required proof | Disposition | Evidence class | Revision | Evidence, reason, or dependency |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| outcome-scope | outcome and scope | Exit and resume the 65-file implementation | contributor | coverage | open | missing | | |
| resolved-decisions | resolved decisions | Reconstruct reviewed source and enforce the recorded policy | contributor | coverage | open | missing | | |
| pr-decomposition | dependency and pull-request decomposition | Exercise the coherent CLI-to-stamp slice | contributor | coverage | open | missing | | |
| testing | testing | Run all ten accepted scenarios. Count oversized rejection as an existing regression. Keep the seven other historical gaps individually visible. | contributor | scenarios | open | missing | | |
| data-compatibility | data and compatibility | Read old single-ID receipts and reject unsupported aggregate stamps on old readers | contributor | coverage | open | missing | | |
| monitoring | monitoring and failure signals | Return named outstanding subjects and dispositions | contributor | coverage | open | missing | | |
| security-privacy | security and privacy | Reject untrusted bytes, wrong bindings and unsupported archive entries | contributor | coverage | open | missing | | |
| rollout-rollback | rollout and rollback | Exercise mixed versions and recovery on a capable bundle | contributor | coverage | open | missing | | |
| documentation | documentation | Exercise documented preview, run, status, ordinary finish and resume. Check four shipped guides and CLI help for merge explanations, outstanding files, archive limits, source and context drift, and the original single-ID path. | contributor | documentation-contract | open | missing | | |
| ownership-dependencies | ownership and human dependencies | Retain the packaged Cursor ordering regression and existing host results with their limits. | contributor | cursor-ordering | open | missing | | |
| buffered-ordering | testing | Correct the observed Codex and OpenCode missing-display holds. The offline fixture is pending and live confidence is limited to the recorded sessions. | contributor | buffered-hold | open | missing | | |
| completion-evidence | completion evidence | Record receipts, exact coverage and named outstanding work across resume | contributor | coverage | open | missing | | |
