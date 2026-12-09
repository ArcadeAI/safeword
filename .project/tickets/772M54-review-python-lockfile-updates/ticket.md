---
id: 772M54
slug: review-python-lockfile-updates
type: task
phase: done
status: done
external_prs: [https://github.com/ArcadeAI/safeword/pull/9351]
created: 2026-12-09T05:37:12.905Z
last_modified: 2026-12-09T06:46:00.000Z
---

# Keep large Python lockfile updates reviewable

**Goal:** Let a reviewer verify a focused dependency update in a large uv.lock file.

**Why:** M3 could not complete review of its Python dependency update because the full lockfile exceeded the packet limit.

**Type:** Improvement

**Scope:** Quality review sends a tracked `uv.lock` larger than 256 KiB in the same bounded Git patch format already used for `bun.lock`, with the approval bound to the complete before and after file digests. One filename is added to the eligibility rule in `packages/cli/src/review/packet.ts`; the two plugin runtime bundles and their identity and inventory metadata are regenerated from it.

**Out of Scope:** Other lockfile formats, other review kinds, context files, the 256 KiB patch limit, the 8 MiB source limit, how the patch is built (`lockfile-diff.ts`), and the two reviewer warnings recorded below.

**Done When:**

- [x] A focused update to a nested tracked `uv.lock` over 256 KiB is prepared as one logical file whose patch shows the changed line and whose digests cover the full old and new file.
- [x] M3's real 640,091-byte Harbor `uv.lock` update is reviewed and credited (345/345 files).
- [x] The change is verified on the revision that includes the latest parent (`c481aeea3`, then its repair `2d172c6e1`), with each lane's source named.

**Tests:**

- [x] `packages/cli/tests/review/lockfile-packet.test.ts` — "reviews a nested uv.lock dependency update against the complete tracked source". RED on the old rule at the 256 KiB limit (`REVIEW_TARGET_TOO_LARGE`), GREEN in d01e5052d.
- [x] Existing lockfile packet and review job tests keep passing (135 at d01e5052d).

## Reviewer warnings left open

Independent review 891f3803-7872-4a09-8fd6-f297348b8990 approved with two warnings about the existing bounded format, both present before this change and not widened in kind by it:

- The workspace snapshot of a projected lockfile is named after the original path but holds a patch.
- Per-lockfile generated-file and baseline checks spawn Git and re-read the source on each stability pass.

## Work Log

<!-- Progress history, not part of the accepted contract: record scope and decisions above. -->

- 2026-12-09T05:37:12.905Z Started: Created ticket 772M54
- 2026-12-09T04:38Z RED then GREEN in d01e5052d: the nested `uv.lock` test failed at the 256 KiB limit, then 135/135 packet and job tests passed. Independent review 891f3803 approved; M3's real lockfile review 6439459c approved and M3 credited 345/345 files.
- 2026-12-09T05:40Z Parent `c481aeea3` merged in as 84223669f. Local checks on that revision pass: 135/135 targeted tests, lint, typecheck, five generated surfaces, version and parity guards. The merged shipped runtime reviews a real 640 KB `uv.lock` update that the parent's runtime refuses (review 30faaea9).
- 2026-12-09T06:05Z Blocked: the remote full suite fails on 84223669f with four Cursor hook-order tests that parent `c481aeea3` also fails on its own head. They are outside this ticket's diff and need a fix on the parent branch (PR #9125). Ticket stays in progress; details in verify.md.
- 2026-12-09T06:44Z Unblocked: parent repaired the hook order in `2d172c6e1`, merged here as 79f2ea4f3. On that revision the remote full suite passes (12462 passed, 12 skipped, both Node versions; 602 acceptance scenarios), the four Cursor cases' files and the lockfile tests pass locally (155/155), and independent review 9337455f approved with no findings.
- 2026-12-09T06:46:02.119Z Phase: intake → done
- 2026-12-09T07:08Z Reopened briefly to record a local limit: the closing gate's acceptance run on 0360d0dc5 had 2 of 602 scenarios time out at 5 s under heavy machine load. Both pass when rerun alone on the same revision and remotely at 79f2ea4f3. Recorded in verify.md; no product change.
