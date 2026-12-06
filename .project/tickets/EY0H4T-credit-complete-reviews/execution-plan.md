# Execution Plan: Finish a bounded implementation review

**Status:** planned
**Prepared on:** 2026-12-05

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

Task 3 has a dedicated RED/GREEN case in implementation-coverage.test.ts for the testing and monitoring checklist items. Reject a full portion, edit one subject and delete another, and recompute preview. Invoke `review coverage run --follow-up <rejected-review-id>` once per new selector. Inspect each captured provider packet for the original relevant findings, accept one part, and assert status names only the remaining unresolved subject. Accept its linked follow-up and verify complete coverage at exit. Assert an unrelated approval leaves changes requested, an unrelated ID or absent finding cannot resolve a rejection, and an irreducibly oversized subject plus findings and context returns over-budget and stays open without truncation. Start with those assertions failing before implementing linked resolution.

In the same suite, expire a preview by adding a file and assert zero provider calls, exercise a rename as deletion plus addition, change branch and merge base independently, and damage or remove an indexed job. Each case must name the outstanding work. For task 4, distinguish invalid gzip, invalid tar, duplicate names, invalid UTF-8, links, sparse entries, trailing data, concatenated streams, drift after capture, unsupported Python minor, and each compressed, decompressed and member-count limit. For task 5, deliberately present unknown consumer versions and require capability refusal.

1. RED: In `packages/cli/tests/integration/implementation-coverage.test.ts`, make a disposable repository with a baseline, a ticket and 65 changes. Include the native transient fence if present, observe it across the review cycle and require its coverage, or explicitly assert the resulting outstanding path. Exercise the public CLI and assert that the real writer refuses exit until both current approvals exist, then stamps and verifies. The expected initial failure is the unavailable coverage command. Capture expected provider output through a deterministic separate reviewer executable. Record executable RED evidence against the feature and ledger using the coordinator.
2. GREEN: Reuse the implementation scope finder, bounded capture, native job integrity, policy and stamp reader. Wire preview, run and status. Atomically bind attempts and dispositions, require exact paths and revalidate on resume. Verify the public command and writer in a fresh process. Prove complete overlap, missing 65, oversize retry and changed context.
3. RED and GREEN: Extend that fixture to cover stale file 65, a new file 66, retry, conflicting findings, weak policy, wrong ticket, worktree and change, and failure on missing job data. Test two concurrent submissions and interrupted scheduling. Demonstrate successful targeted recovery and no duplicate paid dispatch on identical retry.
4. RED and GREEN: Exercise reviewed deletion and stale pre-deletion evidence, existing lockfile reconstruction, bounded gzip tar with PAX and directory metadata, multiple portions, missing Python, unsupported and corrupt members and size limits. Compare exact captured member bytes to fixture input and check that a rejected member holds the named archive open. Assert the fence remains required when the native scope includes it.
5. RED and GREEN: Exercise actual old and new writer/reader pairs, mixed-version refusal, and generated delivery entry points for Claude Code, Codex, Cursor and OpenCode. Extend the CLI help and implementation guide with the tested operator commands. Regenerate installed and shipped surfaces from templates. Keep old history intact on rollback.
6. REFACTOR: Consolidate pure scope comparison and report formatting after the boundary tests pass. Keep the coordinator the sole owner of receipt identity and current status. Commit test-preserving cleanups separately.
7. Run the scoped integration suite, root BDD acceptance lane for this feature, generated-surface checks, build, lint and the normal full verification and audit. Obtain independent review through the supported coordinator and stamp only its actual outcome. Notify the M3 maintainer as soon as the independently reviewed functional entry point is available. Hold release on unsupported coverage or a downgrade that accepts an aggregate stamp.

All task 2–5 cases live in the integration test named in task 1. Include a passing single-ID regression, admit exactly 64 entries including context, and exercise a one-file change. The fixture checks all four generated host routes against the common admission hook and replays the legacy single writer/reader pair from the v2.0.1 Git tag. This is the only supported mixed-version pair. Disable aggregate operation on unknown combinations. If the legacy reader accepts an aggregate stamp, stop publication and return to plan-implementation for a revised design and independent review.

Run these commands from the repository root. Each must exit zero for release. The BDD output must execute all nine scenarios including every outline example. For the targeted WIP lane, add a fixture config at packages/cli/tests/fixtures/coverage-cucumber.mjs that reuses the root imports and selects the feature without the default WIP filter. Remove WIP for the default final acceptance lane through the normal signed-source workflow.

- Targeted BDD: `scripts/dev bun x cucumber-js --config packages/cli/tests/fixtures/coverage-cucumber.mjs features/credit-complete-reviews.feature`.
- Integration and host routes: `scripts/dev bun run test packages/cli/tests/integration/implementation-coverage.test.ts`.
- Generated host routing: `scripts/dev bun packages/cli/scripts/check-generated-surfaces.ts` and `scripts/dev bun scripts/parity-check.ts`.
- Build and lint: `scripts/dev bun run build` and `scripts/dev bun run lint`.
- Final verification: `scripts/dev bun run test:all`, then invoke the installed verify and audit skills against the ticket and branch diff. Record actual failures separately from coverage results.

## Obligation ownership

| Accepted obligation | Owning PRs |
| --- | --- |
| All nine scenarios, named recovery paths, durable receipts and legacy compatibility | PR 1 |
| M3 archive, lockfile and runtime fence representation, shared host routing and operator documentation | PR 1 |

## Deferred scope ownership

- The M3 maintainer owns running this entry point on the live M3 change and publishing the actual coverage results. No duplicate live trials.
- Other phase exit policies and merge authority remain outside scope.

## Decision accounting

- How to credit multiple portions: unchanged.
- What a reviewer receives for inputs with special representations: unchanged.
- Archive reader dependency: unchanged.
- Downgrade behavior for an aggregate stamp: unchanged.

## Proof specifications

| Proof ID | Method | Scope | Boundary exercised | Qualifies as | Currency | Invocation |
| --- | --- | --- | --- | --- | --- | --- |
| coverage | command | integration | CLI dispatch, immutable jobs, writer and fresh-process verifier in a real Git checkout | real_boundary | current_required | {"type":"command","cwd":".","argv":["scripts/dev","bun","run","test","packages/cli/tests/integration/implementation-coverage.test.ts"]} |

## Delivery checklist

<!-- safeword:delivery-checklist:v1 -->

| ID | Category | Obligation | Owner | Required proof | Disposition | Evidence class | Revision | Evidence, reason, or dependency |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| outcome-scope | outcome and scope | Exit and resume the 65-file implementation | contributor | coverage | open | missing | | |
| resolved-decisions | resolved decisions | Reconstruct reviewed source and enforce the recorded policy | contributor | coverage | open | missing | | |
| pr-decomposition | dependency and pull-request decomposition | Exercise the coherent CLI-to-stamp slice | contributor | coverage | open | missing | | |
| testing | testing | Prove all accepted scenarios and boundary cases | contributor | coverage | open | missing | | |
| data-compatibility | data and compatibility | Read old single-ID receipts and reject unsupported aggregate stamps on old readers | contributor | coverage | open | missing | | |
| monitoring | monitoring and failure signals | Return named outstanding subjects and dispositions | contributor | coverage | open | missing | | |
| security-privacy | security and privacy | Reject untrusted bytes, wrong bindings and unsupported archive entries | contributor | coverage | open | missing | | |
| rollout-rollback | rollout and rollback | Exercise mixed versions and recovery on a capable bundle | contributor | coverage | open | missing | | |
| documentation | documentation | Exercise the documented preview, run and status with the packaged CLI | contributor | coverage | open | missing | | |
| ownership-dependencies | ownership and human dependencies | Verify shared routing and dispatch handling through the common boundary; the M3 maintainer owns the separate live run | contributor | coverage | open | missing | | |
| completion-evidence | completion evidence | Record receipts, exact coverage and named outstanding work across resume | contributor | coverage | open | missing | | |
