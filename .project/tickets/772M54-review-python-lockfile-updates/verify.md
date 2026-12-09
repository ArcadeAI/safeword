# Verify — 772M54

Verified revision: `79f2ea4f35e6dc514077e16c802cc737f024edb9` (this branch merged with parent `2d172c6e1`, which repaired the Cursor hook order). An earlier attempt on `84223669f` failed and is kept below under Earlier failed attempt.

## Verify Checklist

**Test Suite:** ✓ 12462/12462 tests pass (12 skipped, 779 files) — remote full suite at 79f2ea4f3 on both Node versions; retro-relay 198 and 199 pass, retro-collector 153 pass. Local at 79f2ea4f3: 155/155 across the two Cursor files and the two lockfile review files.
**Gherkin:** ✅ Acceptance lane passes — 602 scenarios / 13655 steps, remote at 79f2ea4f3 (Node 24 job)
**Build:** ✅ Success — CLI build ran inside the local test wrapper at 79f2ea4f3; remote `CLI contract` and `Dogfood parity` pass.
**Lint:** ✅ Clean — remote `lint` passes at 79f2ea4f3; local ESLint and Gherkin lint printed no findings.
**Typecheck:** ✅ Clean — local `tsc --noEmit` printed no errors at 79f2ea4f3; the remote `lint` job runs the same check.
**Scenarios:** ⏭️ Skipped — task ticket; inline tests listed in ticket.md
**Refactor:** ✅ No change warranted — the change adds one filename to an existing two-line eligibility rule.
**PR Scope:** ✅ Diff matches ticket scope — against parent `2d172c6e1` the diff is `packet.ts`, its test, the two regenerated runtime bundles, `plugin/identity.json`, `plugin/inventory.json`, and this ticket folder.
**Dep Drift:** ✅ Clean — no dependency changes
**Parent Epic:** N/A
**Reconcile:** ✅ No pattern deviation — `uv.lock` reuses the existing `bun.lock` bounded format unchanged.
**Experience:** ⏭️ N/A — not persona-facing (review packet plumbing)
**Surface Evidence:** ✅ 1/1 affected surfaces have recorded proof — the shipped Claude plugin runtime (`plugin/runtime/cli.js`), see End-user run.
**Evidence limits:** ⚠️ Local environment limitation: a local acceptance run at closure had 2 of 602 scenarios time out under heavy machine load; both pass when rerun alone and remotely (see Local acceptance timeouts at closure). The full suite and the Gherkin lane were proven remotely, not locally (remote-preferred policy; the shared test lock was held by another checkout). Harbor pytest was not run; this change touches no Python. The local lint wrapper did not capture an exit code, so local lint rests on clean output plus the remote `lint` pass. The end-user run was made on 84223669f; the runtime's lockfile rule is unchanged since.

## Evidence by source

| Lane                           | Source                                      | Revision         | Result                                                   |
| ------------------------------ | ------------------------------------------- | ---------------- | -------------------------------------------------------- |
| Full suite                     | GitHub run 48241926035                      | 79f2ea4f3        | 12462 passed, 12 skipped, both Node versions             |
| Gherkin acceptance             | GitHub run 48241926035                      | 79f2ea4f3        | 602 scenarios, 13655 steps pass                          |
| Other required checks          | GitHub run 48241926035                      | 79f2ea4f3        | All pass; three deployment jobs skipped                  |
| Cursor cases and lockfile tests | Local, `/tmp/m3-uv-int2-targeted.log`      | 79f2ea4f3        | 155/155 pass (4 files)                                   |
| Generated surfaces and guards  | Local, `/tmp/m3-uv-int2-static.log`         | 79f2ea4f3        | 5 surfaces current; version, parity, plugin 2.0.1 pass   |
| Lint and typecheck             | Local, `/tmp/m3-uv-int2-static.log`         | 79f2ea4f3        | No findings                                              |
| Local acceptance at closure    | Closing gate, then rerun by name            | 0360d0dc5        | 600/602, 2 load timeouts; both pass alone                |
| Independent code review        | Review 9337455f-24c0-472b-ab11-c5a7006a95a9 | 79f2ea4f3        | Approved, no findings (Codex, cross-agent)               |
| New test fails on the old rule | Local, `/tmp/m3-uv-red.log`                 | before d01e5052d | Fails with `exceeds the 262144-byte limit: app/uv.lock`  |
| Earlier independent review     | Review 891f3803-7872-4a09-8fd6-f297348b8990 | d01e5052d        | Approved with two out-of-scope warnings                  |
| Real M3 lockfile               | Review 6439459c-8e7f-4bb7-8bff-b4985dbefde3 | d01e5052d        | Approved; M3 credited 345/345 files                      |

## Local acceptance timeouts at closure

2026-12-09T07:05Z, revision `0360d0dc5` (79f2ea4f3 plus this ticket's closing record): the closing gate's local acceptance run finished 600 of 602 scenarios. Two scenarios in `packages/cli/features/feature-files-as-source.feature` hit the 5000 ms step timeout on `check --offline`:

- "Check reads feature tags before markdown scenario titles"
- "Check reports invalid feature syntax without parser stack"

The machine's load average was about 30 during that 18-minute run, with other checkouts running tests. Rerun by name on the same revision at 07:07Z, both pass (2 scenarios, 105 steps, 4.0 s; `/tmp/m3-uv-final-bdd-rerun.log`). Both also pass remotely at 79f2ea4f3. This change does not touch `check` or these features. Classified as a local load timeout, not a product failure; the remote acceptance lane is the proof of record.

## Earlier failed attempt

2026-12-09T06:05Z, revision `84223669f` (merge of parent `c481aeea3`): GitHub run 48237822705 failed 4 of 12474 tests on both Node versions.

- `tests/commands/setup-cursor.test.ts` — "should reference correct hook script paths in hooks.json"
- `tests/commands/setup-cursor.test.ts` — "should replace older safeword Cursor shell hooks on setup"
- `tests/integration/pr-readiness-install.test.ts` — "fresh install denies Ready promotion on Cursor"
- `tests/integration/pr-readiness-install.test.ts` — "update install denies Ready promotion on Cursor"

Each expected the Cursor shell guard to be the first `beforeShellExecution` hook and found `post-tool-coverage-progress` there. Parent `c481aeea3` introduced that order and failed the same four tests on its own head (run 48236837325). This ticket's diff touched none of the files involved. The parent repaired it in `2d172c6e1`; after that merge all four pass locally and remotely at 79f2ea4f3.

## End-user run

2026-12-09T05:42Z, on a scratch Git repository holding the real 640,094-byte Harbor `uv.lock` as `app/uv.lock` with three version lines changed, `review run quality-review app/uv.lock`:

- Parent's shipped runtime (`c481aeea3:plugin/runtime/cli.js`): refused with `REVIEW_TARGET_TOO_LARGE` (262144-byte limit).
- This branch's shipped runtime (`plugin/runtime/cli.js` at 84223669f): dispatched. Independent review 30faaea9-bf29-4d3f-9648-220249b11271 (Codex, cross-agent) read the whole change and requested changes, because the synthetic edit bumped two versions without updating their artifact hashes. That verdict is about the scratch lockfile, not this change; it shows the reviewer received the complete update.

## Review

Test quality: the new test drives the public `prepareReviewPacket` against real Git, asserts the changed line, the logical path and both full-file digests, and failed for the intended reason before the fix. Independent quality review 9337455f approved `packet.ts` and the test at 79f2ea4f3 with `lockfile-diff.ts` as context and no findings. The earlier review 891f3803 raised two warnings about the existing bounded format, recorded on the ticket as out of scope.

## Audit

Audit passed — 0 errors, 0 warnings (diff scope against the parent branch, run at 84223669f; the diff against the parent is unchanged since): no dependency violations, dependency-cruiser config in sync, no weak assertions or sleeps in the changed test, no documentation describes the lockfile rule.
