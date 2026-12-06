# Implementation plan for complete independent review coverage

**Status:** planned
**Planned on:** 2026-12-05

## Approach

Give the maintainer an implementation coverage command with three operations. Preview computes the required paths from Git using the phase gate's own scope. Run submits one selected bounded portion to the normal independent coordinator. Status compares all recorded attempts with the live scope and names the review IDs credited and the paths still open. The implementation stamp and its resume verifier must call that same comparison. A preview or successful submission alone earns no credit.

Prove the riskiest assumption first by exercising the real coordinator store and stamp boundary in a disposable Git checkout. Review 64 files, request exit, and observe that file 65 is named. Review that file separately and request exit again. Assert the two contributing IDs survive a fresh process. A deterministic reviewer transport can prove what was delivered and how an answer was handled. It cannot establish whether a model made a sound judgment.

| Approved example | Primary proof and boundary |
| --- | --- |
| Last portion completes review | Integration through CLI dispatch, stamp and exit in the 65-file checkout. |
| Overlap leaves file 65 open | Integration using two overlapping approvals. Also cover complete overlap with a third approval for the missing file. |
| Small change | Regression through the existing single-ID writer and verifier using one complete receipt. |
| Ineligible portion | Integration varies the disposition, reviewer independence, read result, before/after deletion, repository, change, ticket and interface context. Pair rejected deletion evidence with a review of the actual deletion. |
| Oversized retry | Integration submits 65 targets in one call and checks that provider dispatch never occurred and status still lists all files. Include context in the limit. |
| Resume unchanged | Fresh-process verification of the original approved set without a new provider call. |
| Resume edited | Change only file 65, then change context alone in a separate case. Check the named stale portion and the surviving receipt. |
| Resume expanded | Add file 66 after stamping. Check that exit is held and the original approvals remain useful. |
| Retry revised content | Approve revised file 65, retain the stale attempt in history and check the two current IDs at exit. |

Exercise the packaged CLI and native writer for the maintainer's entry point. Exercise Claude Code, Codex, Cursor and OpenCode through their generated shared gate wiring and existing host conformance checks. Those checks establish routing and behavior at the common boundary. Only a real host run establishes provider availability. The M3 maintainer owns the separate live run.

### Persona consequences

The Safeword Maintainer sees which file or archive member needs attention, the reason, the eligible receipts and what to submit next. Resume uses the same checkout and ticket. A contributor can choose related targets and necessary interface context before sending them. The command confers no human consent or merge permission.

### Current and target truth

Today the implementation stamp expects one receipt to cover the change. The owner's M3 inventory contains 265 tracked paths and one transient fence. Its 18 gzip tar archives include regular members and directory records. One archive contains 283 entries. The existing bounded lockfile diff already checks reconstruction. Complete combined coverage, archive-member delivery and reviewed deletion are proposed behavior. The M3 run will establish actual coverage on that checkout.

## Decisions

### Recorded Decisions

- Decision: How to credit multiple portions.
- Choice: Bind an implementation coverage attempt to the coordinator's private job data at dispatch. Use exact repository/worktree, ticket, branch and merge base, policy, normalized logical targets, base blob and mode, resulting content and mode, and the context fingerprints. Use the gate's trusted exclusions for the entire scope. Keep every path required by the existing gate, including its transient fence. If it cannot receive a current eligible review, report it as outstanding. Record explicit paths actually presented to the reviewer. Recompute coverage on stamp and resume. Keep legacy single-ID receipts on their existing verifier.
- Alternative considered: Accept a caller-supplied list of approved IDs or raise the file limit.
- Rejected because: A selected list can omit an unresolved request for changes. Raising the limit changes reviewer workload and leaves retries unaddressed.
- Evidence reference: `packages/cli/templates/hooks/lib/review-receipt.ts`, `packages/cli/templates/hooks/lib/verify-stamp-claims.ts`, `packages/cli/src/review/job.ts`.
- Retrieval date: 2026-12-05
- Applicable version: Safeword 2.0.1.

- Decision: What a reviewer receives for inputs with special representations.
- Choice: Preserve native reconstructed diffs for bun.lock. Show deletions with baseline bytes, original path and mode, and an explicit deleted state. For gzip tar files, bound compressed input, decompression, member count and total decoded bytes before admission. Parse in memory without extracting to disk. Present the complete member names, types, metadata and text with original archive identity, additions, changes and removals. Partition deterministic member records across native packets, preserving each packet's file, per-file and total byte limits. Compare old and new member manifests and metadata. Credit the archive only after all required portions clear against those exact archive bytes. Stream or cap reads before allocating. Reject ambiguous entries, unsupported types, binary content, excessive sizes or incomplete decoding with the parent and affected member named where known. Compression-only differences must be identified explicitly for review.
- Alternative considered: Send a checksum, filenames or a truncated listing.
- Rejected because: Each would let arbitrary member content change without being examined.
- Evidence reference: `packages/cli/src/review/packet.ts`, `packages/cli/src/review/lockfile-diff.ts`, and the M3 gate-placement and draft-forward archives.
- Retrieval date: 2026-12-05
- Applicable version: Safeword 2.0.1.

- Decision: Archive reader dependency.
- Choice: Select the optional isolated Python 3.12 standard library, verified locally at 3.12.14. Gate by supported major/minor and capability. Bound decompression before handing the seekable byte buffer to tarfile. Inspect raw 512-byte headers, checksum, record lengths, permitted PAX fields, padding and end blocks in addition to decoded member iteration. Reject trailing data and concatenated streams. Reader behavior outside the tested range is unsupported.
- Alternative considered: Build the complete tar and PAX decoder in Bun over its gzip primitive.
- Rejected because: Reimplementing member-name and PAX decoding introduces a second parser for archives with extended metadata. Python's optional availability costs archive coverage on some machines and is reported during preview.
- Evidence reference: Installed Python 3.12.14 gzip and tarfile modules, TarInfo.frombuf and TarInfo.issparse. The M3 set includes PAX mtime and Apple provenance fields, 1,125 regular members, and no binary member text. The module API does not itself prove complete end and padding checks.
- Retrieval date: 2026-12-05
- Applicable version: Python 3.12, Safeword 2.0.1.

- Decision: Downgrade behavior for an aggregate stamp.
- Choice: A new tagged aggregate reference with coordinator independence and no single-ID field. Prior verifier source rejects a coordinator claim missing a review ID. End-to-end compatibility is an unverified release prerequisite. If the old parser can pass such a line, prohibit publishing it, use an aggregate store separate from the legacy stamp log, and return to design review before that alternative ships.
- Alternative considered: Put a synthetic aggregate ID in the single-review field.
- Rejected because: It would make one identifier represent two incompatible evidence types and require every consumer to distinguish them during lookup.
- Evidence reference: packages/cli/templates/hooks/lib/verify-stamp-claims.ts in verifiedPhaseReviews, including the independence filter before the ID check.
- Retrieval date: 2026-12-05
- Applicable version: Safeword 2.0.1.

### Data applicability

Data applicability: The private coordinator store owns versioned attempt bindings and immutable dispositions. A portion is pending until the coordinator commits an authenticated result. Only a current eligible approval supplies coverage. An unresolved change request on any required subject blocks it even alongside another approval. A changed subject or context needs a new review. An explicit coordinator follow-up resolving the request can close it. Re-read all relevant attempts regardless of IDs nominated by a caller. Allocate and register attempts before dispatch under the coordinator's serialization boundary, and verify complete registration before publishing a stamp. Fail closed on missing records, interrupted writes or concurrent scope change. Repeated status reads have no side effects. A stamp references contributing IDs and the change binding. Resume verifies both afresh. Preserve prior records under existing private retention and access controls. Keep reviewed bytes out of tracked reports. No migration or inferred backfill of legacy approvals. Rollback disables aggregate admission and preserves single-review verification and private history.

Purpose and store: coordinator jobs attest what was delivered to an independent reviewer. The stamp log separately stores only a reference to the computed coverage and contributing jobs. Cross-system flow: eligible target bytes, including deleted baseline and archived text, go through existing credential filters and local review routing to the configured provider. Scope errors give the agent a plain-language next action.

### Command and recovery contract

The local maintainer or agent with the existing review permission calls `review coverage preview|run|status --ticket <ticket>`. Preview lists stable portion selectors and required context; run requires one selector and the preview identity. An expired preview returns the changed paths before dispatch. The JSON result uses separate codes for missing, stale, pending, changes requested, ineligible, unreadable, over budget, policy disabled and complete. Preview and status are repeatable reads. Run obtains an attempt ID under a per-change lock before scheduling any paid call. Repeating an identical live submission returns the existing attempt ID. A worker timeout, interruption or lost response remains pending until coordinator recovery establishes a terminal failed or canceled result. Retry then creates a linked attempt. A failed scheduling operation cannot supply evidence. Status encountering a missing or damaged indexed job holds the portion open. To retry after a rejection, use run with --follow-up <rejected-review-id> for any current portion carrying an affected subject. The resolution unit is the subject identified by repository path and member name when applicable. Several approved follow-ups may partition the original subjects. Each receives its original findings and required context. Recompute selectors from current scope after edits. A deletion requires review of the baseline and absence. Treat a rename as deletion plus addition and new paths as ordinary uncovered work. For an ambiguity about which subject a finding affects, bind it to every original subject. Retain only independently resolved subjects. Repartition when several subjects no longer fit. If even one subject plus its complete findings and required context exceeds capture limits, keep it open with the specific limit. Never truncate the finding. Reject unrelated IDs or a resolution lacking the original findings. A follow-up explicitly references the request for changes, delivers its findings alongside the revised subject, and requires a current eligible approval that addresses them. A second independent approval alone cannot resolve it.

Prove this at the command boundary: reject a full portion, change and delete affected subjects, then split follow-ups across new selectors. Inspect both delivered findings, approve one part and observe that only the other remains open. Pair with an unrelated follow-up ID and a single subject whose full context cannot fit. Race two submissions and interrupt a worker to check duplicate dispatch, pending recovery and stale-scope refusal. Run a mixed-version writer/reader pair before publishing aggregate evidence.

The change identity includes the merge base because it defines the before image under review. A new branch or base requires a new comparison and change binding. Preserve referenced jobs while their aggregate is active. Record a missing or damaged job explicitly and require fresh review. Rollout qualification covers the previous 2.0.1 reader and every other supported mixed-version reader. Unknown versions cannot participate.

Use a distinctly tagged aggregate stamp carrying real coordinator independence and a new aggregate reference, without a legacy single review ID. The legacy verifier source suggests this will reject a stamp without a single ID; end-to-end confirmation is required. Verify that behavior using the prior reader before shipping. Ship the capable coordinator, writer and reader together through existing generators. A capability check rejects mixed or unknown versions before aggregate submission or stamp publication. Old single stamps need no conversion. Downgrades retain history and hold aggregate-only exits until the capable bundle returns or one ordinary review suffices.

### Archive capture and proof

Use the locally verified Python 3.12 standard library in isolated mode as an optional reader for gzip tar archives, with fixed arguments, bounded stdin/stdout, a timeout and no extraction. No third-party code is incorporated or redistributed. Python's installed standard library remains under its PSF license. Python absence or unsupported parser capability holds that archive open and leaves normal files reviewable. Bound compressed input at 8 MiB, decompressed tar at 16 MiB and members at 4096. Validate complete gzip and tar termination, padding and header checksums, enforce unique safe logical names and reject links, sparse entries and unknown extensions. Include recognized PAX metadata and directory records in the delivered representation. Apply the existing credential checks to every delivered subject and context. Any unsupported member blocks credit for its parent. Removing this reader disables archive admission without changing existing single receipts.

Integration proof uses real gzip tar fixtures with multiple packets, a directory, PAX metadata and a changed or removed member. Capture the exact handed-off member content, reject one portion and observe the archive remains open, then approve all current parts. Boundaries include invalid gzip or tar, duplicate names, unreadable text, a size over each limit, a missing interpreter and drift between capture and status. Use a disposable synthetic archive for provider transport. The live M3 run is separate evidence about its 18 actual archives.

### Change scope

The Product Plan's 255 tracked files were the earlier M3 measurement. The later 265-path measurement came from the coordinating maintainer. The existing gate additionally includes its transient fence. Apply the same required-path rule on M3. A changing or ineligible private fence remains open with its reason. No exclusion is added. The owner explicitly requested a bounded route for the 18 archives and native bun.lock handling in the later M3 inventory. Unresolved findings apply to the same changed path until a linked review addresses them, even when the bytes change.

Schema and relationships: one ticket/change has many attempts and each attempt covers specific subjects and context. Identity and integrity: job records and membership are authenticated by the coordinator. Compliance and access: the existing local reviewer route and credential filtering apply to deleted and archived bytes before dispatch. Keep content out of preview reports and public history; retention follows existing job policy. No separate telemetry, cloud store or new access grant.

### Measurement applicability

Measurement applicability: skip: the product promise is a pass or a named outstanding change. The file limit is a contract boundary covered by executable examples.

## Design alignment

| Principle | Consequence | Proof | Conflict |
| --- | --- | --- | --- |
| 1. Structure enforces; instructions suggest | A stamp requires current independent receipts for every required subject. | features/credit-complete-reviews.feature | |
| 2. Fire at boundaries, not every turn | Recheck when requesting status, stamping or resuming. | features/credit-complete-reviews.feature | |
| 3. Add, never replace | The single-review stamp retains its semantics. | features/credit-complete-reviews.feature | |
| 6. Correct and safe; then clear; then simple | Report unsupported archive members and keep the parent open. | .project/tickets/EY0H4T-credit-complete-reviews/dimensions.md | |

Architecture applicability: The coordinator owns review evidence and the shared hook owns phase admission across hosts, following [the repository architecture](../../../ARCHITECTURE.md). Extend both through their existing shared entry points and generated deliveries.

The proposed aggregate contract is recorded in the [host-owned cross-agent adversarial review coordinator decision](../../architecture/host-owned-cross-agent-adversarial-review-coordinator.md). The same record owns the bounded lockfile representation and job fingerprint.

## Known deviations

Use a trusted host Python resolved outside the repository, with an absolute executable path, isolated mode and fixed argv. Python 3.12 is the first proved version. Add newer minors only after their archive conformance checks pass. The native library owns tar and PAX decoding; bounded raw validation only covers structural conditions the high-level reader permits. If the transient fence keeps changing, the M3 gate can stay open even after all 265 tracked paths pass.

Archive projection introduces an optional Python interpreter in the Bun-based CLI. Its absence is an explicit coverage limitation. Plain source and native lockfile review remain available.

## Doc impact

Update CLI review help and the implementation-phase guide with preview, bounded submission, status, retry and stamp examples. Explain archive limits, open requests, source drift, context and the existing single-ID route.

## Assessment triggers

Reassess when a new archive format requires a lossless reviewer representation, a reviewer policy changes eligibility, or concurrent dispatch changes the coordinator's consistency boundary. Surface unsupported work until that boundary has its own proof.
