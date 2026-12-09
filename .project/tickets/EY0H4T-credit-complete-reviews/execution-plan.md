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

**Starting point.** Finish, resume and partial reuse across a merge are implemented. Retain the existing proofs, including the real merge and four comparison cases. The missing behavior is capture of a deleted required context file for a linked follow-up. Independent Implementation Plan review `3cf4ecac-02c3-4e75-8a8b-5f23ffd870d4` approved that recovery design. Its fresh decision is the independent review of the actual deletion. The design requires no new maintainer approval.

1. **RED first for deleted context.** Use the committed interface and rejected portion in step 6 below. Require a successful linked preview after deleting that interface. The existing package fails while reading the required path. Preserve the matched failure and then implement the historical capture and admission checks.
2. **Retain partial reuse after a real merge.** Re-run the existing four merge rows using the unchanged prior product for the historical failure and the current build for the positive control. Check surviving IDs and named outstanding subjects at status and fresh gate. Keep the original recorded evidence.
3. **Strengthen the interrupted-session proof.** The original product lacked the finish operation. Replay the archived pre-change package, then exercise the supported command on the current product. Assert the fresh process itself reports 64 approved, one outstanding and file 65 before its first submission marker. Retain the existing packet, budget, resume and exit checks.
4. **Uncertain delivery.** Use a counting reviewer to check that three reopens preserve the original ID and current approvals and send zero new packets. Interrupt after reservation before launch and again after the send marker. Run the “resumes a review canceled during route probing” and “waits for the original uncertain review across three reopens” cases in the rejection-continuity suite. Race a finish and a fresh resume against the same held original. Assert one counted send, no prompt or dispatch action and retention of the original ID. Recover a confirmed unsent job, hold the ambiguous send, then check an authoritative late result through normal status.
5. **Maintainer display and host wiring.** Exercise the synchronous failed-Bash handler on Claude Code with a complete buffered report, a partial report and an unrelated failure. The exact report must be published only in the first case. Keep the Cursor ordering regression and exercise the implemented Codex and OpenCode pre-shell holds with the offline session fixtures. Missing, mismatched and other-session displays must each yield zero packets. The matching same-session report releases one packet. The contributor owns the current-head rerun. Use only the recorded live host observations for timing.
6. **Retained coverage and rollout.** In the integration and tagged BDD lanes rerun the other eight accepted examples: last portion, overlap, ineligible input, oversized retry, unchanged/edited/expanded resume and fresh approval after an edit. Exercise bounded follow-up with full feedback, withdrawn/renamed paths, precise archive members and lockfile diffs, malformed/oversized archives, reader capability, runtime fence and damaged or missing jobs. Use the qualified Python path and the v2.0.1 Git tag; a skipped compatibility or archive test supplies no proof. Roll back finish and cross-base reuse in the disposable fixture and verify manual same-base coverage; the older single-review reader must hold aggregate-only exit. Check that a retention sweep preserves uncited rejections and that withdrawing then reintroducing the same path restores its findings. Retest the current reader with retained history. Reconcile smaller refactors in separate green commits. The oversized submission is an existing regression. No historical failure was observed. All other missing or stale historical evidence remains open.
7. **Documentation contract.** Add `packages/cli/tests/integration/coverage-guidance.test.ts` with a packaged-help and shipped-guide check. Run that exact file. An absent file, zero executed tests, or a missing required instruction leaves the obligation open. Capture a failure before repairing the missing documentation. Update `packages/cli/src/cli-protocol/catalog.ts`, the CLI reference, and the shared source `packages/cli/templates/skills/bdd/TDD.md`. Regenerate the Claude and Codex guides and exercise the schema-installed Cursor and OpenCode copies. Check finish/resume, counts and explanations, manual controls, aggregate and single-ID stamping, archive limits, open findings, drift and quiet waiting through their documented entry points. Check actual packaged help for the advertised operations and options.
8. **Qualification.** Generate through `scripts/dev bun packages/cli/scripts/check-generated-surfaces.ts --fix` after template changes and sync installed files using the repository installer. Check generated surfaces and parity, build, lint, all tests, then verify and audit through the native ticket workflow. Keep Vitest serialized. Record actual executable RED and delivery receipts; leave historical proof gaps open until current receipts exist. Keep the signed feature unchanged and use the targeted WIP acceptance configuration. Any final-phase conflict over signed bytes must go through the native supported review path.

Run from the repository root. Target integration with `scripts/dev bun run test packages/cli/tests/integration/implementation-coverage.test.ts`. Run the ten scenarios including every outline row with `scripts/dev bun x cucumber-js --config packages/cli/tests/fixtures/coverage-cucumber.mjs features/credit-complete-reviews.feature`. Run `scripts/dev bun packages/cli/scripts/check-generated-surfaces.ts`, `scripts/dev bun scripts/parity-check.ts`, `scripts/dev bun run build`, `scripts/dev bun run lint` and `scripts/dev bun run test:all` sequentially before final verification.

## Obligation ownership

For the resumed-session assertion in step 3, inspect only the fresh process's trace. Require the count, file 65 and its reason before the first reviewer submission marker.

For deleted required context in step 6, start with a committed supporting file and an independently rejected portion. Delete the supporting file, commit its absence, and preview the linked follow-up. First reproduce the current capture error. Require the follow-up to present the prior text authenticated by the recorded digest and the current deletion in one bounded review. Recheck the logical path at dispatch and during fresh stamp verification. Exercise reappearance and a historical digest with no matching Git bytes. In both cases the prior decision must leave the work open. Include a separate ordinary review rejection control in the coverage integration suite to distinguish it from a ticket-bound request for changes.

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

- How to credit multiple portions: unchanged. Ordinary review jobs remain outside the ticket index. The approved deleted-context follow-up design delivers authenticated prior text plus current absence and requires a fresh linked approval.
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
| claude-progress | command | integration | Synchronous Claude failed-Bash hook emits the complete report and ignores unrelated or partial output | real_boundary | current_required | {"type":"command","cwd":".","argv":["scripts/dev","bun","run","test","packages/cli/tests/smoke/coverage-progress.test.ts"]} |
| quiet-recovery | command | integration | Real coordinator and worker keep one original send through uncertain delivery, racing finish and resume, and three reopens | real_boundary | current_required | {"type":"command","cwd":".","argv":["scripts/dev","bun","run","test","packages/cli/tests/integration/coverage-rejection-continuity.test.ts"]} |
| buffered-hold | command | integration | Real Codex and OpenCode pre-shell adapters hold missing, mismatched and other-session reports at zero sends and release one matching same-session submission | real_boundary | current_required | {"type":"command","cwd":".","argv":["scripts/dev","bun","run","test","packages/cli/tests/integration/buffered-coverage-hold.test.ts"]} |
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
| claude-ordering | testing | Verify Claude's synchronous failed-shell report in the packaged hook suite | contributor | claude-progress | open | missing | | |
| quiet-reopens | testing | Retain the original review and current approvals during concurrent or repeated resume without another send | contributor | quiet-recovery | open | missing | | |
| buffered-ordering | testing | Rerun the repaired Codex and OpenCode holds on the current build. Live confidence is limited to the recorded sessions. | contributor | buffered-hold | open | missing | | |
| completion-evidence | completion evidence | Record receipts, exact coverage and named outstanding work across resume | contributor | coverage | open | missing | | |
