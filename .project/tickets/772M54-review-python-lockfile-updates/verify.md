# Verify — 772M54

Verified revision: `84223669f1222e47e1b57ffec5db4a100240f5fe` (this branch's `d01e5052d` merged with parent `c481aeea3`). The ticket is **not closed**: the full suite fails on this revision because of four tests the parent already fails.

## Verify Checklist

**Test Suite:** ❌ 4 failures — remote full suite at 84223669f: 12458 passed, 4 failed, 12 skipped (779 files) on both Node versions; retro-relay and retro-collector pass. All four failures are inherited from parent `c481aeea3` (see Failed lane). Local targeted run at 84223669f: 135/135 pass.
**Gherkin:** ⏭️ Skipped — not run separately for this ticket; the remote test job stopped at the failing Vitest step. The change adds no scenario.
**Build:** ✅ Success — CLI build ran inside the local targeted test wrapper at 84223669f; remote `CLI contract` and `Dogfood parity` pass.
**Lint:** ✅ Clean — local `bun run lint` (ESLint, Gherkin lint) exit 0 at 84223669f; remote `lint` passes.
**Typecheck:** ✅ Clean — local `tsc --noEmit` exit 0 at 84223669f.
**Scenarios:** ⏭️ Skipped — task ticket; inline tests listed in ticket.md
**Refactor:** ✅ No change warranted — the change adds one filename to an existing two-line eligibility rule.
**PR Scope:** ✅ Diff matches ticket scope — against parent `c481aeea3` the diff is `packet.ts`, its test, the two regenerated runtime bundles, `plugin/identity.json`, `plugin/inventory.json`, and this ticket folder.
**Dep Drift:** ✅ Clean — no dependency changes
**Parent Epic:** N/A
**Reconcile:** ✅ No pattern deviation — `uv.lock` reuses the existing `bun.lock` bounded format unchanged.
**Experience:** ⏭️ N/A — not persona-facing (review packet plumbing)
**Surface Evidence:** ✅ 1/1 affected surfaces have recorded proof — the shipped Claude plugin runtime (`plugin/runtime/cli.js`), see End-user run.
**Evidence limits:** ⚠️ The full suite is red on this revision for reasons outside this change; full-suite, Gherkin and Harbor pytest lanes were not run locally (remote-preferred policy, shared test lock held by another checkout).

## Evidence by source

| Lane                          | Source                                           | Revision    | Result                                                           |
| ----------------------------- | ------------------------------------------------ | ----------- | ---------------------------------------------------------------- |
| Targeted packet and job tests | Local, `/tmp/m3-uv-int-targeted.log`             | 84223669f   | 135/135 pass (2 files)                                           |
| Lint and typecheck            | Local, `/tmp/m3-uv-int-lint.log`                 | 84223669f   | exit 0                                                           |
| Generated surfaces            | Local `check-generated-surfaces.ts`              | 84223669f   | All 5 current                                                    |
| Version, plugin, parity       | Local guards                                     | 84223669f   | All pass (plugin 2.0.1; 281 pairs, 11 contracts)                 |
| Full suite                    | GitHub run 48237822705                           | 84223669f   | **Failed** — 4 tests, both Node versions                         |
| Other required checks         | GitHub run 48237822705                           | 84223669f   | lint, CLI contract, Dogfood parity, Dependency audit, relay pass |
| Parent's full suite           | GitHub run 48236837325                           | c481aeea3   | **Failed** — the same 4 tests                                    |
| New test fails on the old rule | Local, `/tmp/m3-uv-red.log`                     | before d01e5052d | Fails with `exceeds the 262144-byte limit: app/uv.lock`     |
| Independent code review       | Review 891f3803-7872-4a09-8fd6-f297348b8990      | d01e5052d   | Approved; reviewed files are byte-identical at 84223669f         |
| Real M3 lockfile              | Review 6439459c-8e7f-4bb7-8bff-b4985dbefde3      | d01e5052d   | Approved; M3 credited 345/345 files                              |

## Failed lane

`test (node 22.23.2)` and `test (node 24.18.1)` fail on 84223669f with four tests:

- `tests/commands/setup-cursor.test.ts` — "should reference correct hook script paths in hooks.json"
- `tests/commands/setup-cursor.test.ts` — "should replace older safeword Cursor shell hooks on setup"
- `tests/integration/pr-readiness-install.test.ts` — "fresh install denies Ready promotion on Cursor"
- `tests/integration/pr-readiness-install.test.ts` — "update install denies Ready promotion on Cursor"

Each expects the Cursor shell guard to be the first `beforeShellExecution` hook and finds `post-tool-coverage-progress` there instead. Parent `c481aeea3` added that hook (`.cursor/hooks.json`, `packages/cli/src/templates/config.ts`) and fails the same four tests on its own head. This ticket's diff touches none of those files. The fix belongs to the parent branch (PR #9125).

## End-user run

On a scratch Git repository holding the real 640,094-byte Harbor `uv.lock` as `app/uv.lock` with three version lines changed, `review run quality-review app/uv.lock`:

- Parent's shipped runtime (`c481aeea3:plugin/runtime/cli.js`): refused with `REVIEW_TARGET_TOO_LARGE` (262144-byte limit).
- This revision's shipped runtime (`plugin/runtime/cli.js` at 84223669f): dispatched. Independent review 30faaea9-bf29-4d3f-9648-220249b11271 (Codex, cross-agent) read the whole change and requested changes, because the synthetic edit bumped two versions without updating their artifact hashes. That verdict is about the scratch lockfile, not this change; it shows the reviewer received the complete update.

## Review

Test quality: the new test drives the public `prepareReviewPacket` against real Git, asserts the changed line, the logical path and both full-file digests, and failed for the intended reason before the fix. Independent quality review 891f3803 approved with two warnings about the existing bounded format, recorded on the ticket as out of scope.

## Audit

Diff-scoped against parent `origin/codex/m3-review-coverage`: 0 errors, 0 warnings — no dependency violations (105 modules), dependency-cruiser config in sync, no weak assertions or sleeps in the changed test, no documentation describes the lockfile rule. Not a closing audit: the ticket stays open until the full suite is green.
