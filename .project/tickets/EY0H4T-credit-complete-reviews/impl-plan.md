# Implementation plan for complete independent review coverage

**Status:** planned
**Planned on:** 2026-12-06

## Approach

The default operation is `review coverage finish --ticket <ticket>`. A fresh session resumes through the same command. Keep three manual operations for maintainers who want direct control. Preview computes the required paths from Git using the phase gate's own scope. Run submits one selected bounded portion to the normal independent coordinator. Status compares all recorded attempts with the live scope and names the review IDs credited and the paths still open. The implementation stamp and its resume verifier must call that same comparison. A preview or successful submission alone earns no credit.

The riskiest assumption is that a receipt can still prove one subject after a real merge changes the comparison for another subject in the same packet. Prove the four merge cases below first, including an open rejection. Exercise the real coordinator store and stamp boundary in a disposable Git checkout. Review 64 files, request exit, and observe that file 65 is named. Review that file separately and request exit again. Assert the two contributing IDs survive a fresh process. A deterministic reviewer transport can prove what was delivered and how an answer was handled. It cannot establish whether a model made a sound judgment.

| Approved example | Primary proof and boundary |
| --- | --- |
| Last portion completes review | Integration through CLI dispatch, stamp and exit in the 65-file checkout. |
| Overlap leaves file 65 open | Integration using two overlapping approvals. Also cover complete overlap with a third approval for the missing file. |
| Finish after interruption | E2E. Ask the packaged finish command to review 65 small files. Stop after one approval before the next submission. In a fresh process ask it to finish with only the ticket. Require the fresh process itself to show 64 approved, one outstanding and file 65 before its first counting-transport submission. Assert zero prompts, zero caller-provided selectors or IDs, exactly one submission per file, at most 64 files per packet and a passing fresh gate. |
| Explain a merge of main | E2E with a real merge in the same branch. For a changed starting file use a mixed approval containing files 64 and 65 to prove partial reuse. For changed or unavailable interface context, review file 65 in its own packet with that context. Keep the other 64 files and their context identical. Vary file 65 independently across unchanged, changed starting bytes with equal final bytes, changed required interface and unverifiable prior context. Capture the actual user-visible count, paths and reasons and the counting reviewer's ordered submission events. Identical inputs produce zero repeat calls. For each other case, the explanation precedes any repeat and only file 65 is resubmitted when reviewable. |
| Ineligible portion | Integration varies the disposition, reviewer independence, read result, before/after deletion, repository, change, ticket and interface context. Pair rejected deletion evidence with a review of the actual deletion. |
| Oversized retry | Integration submits 65 targets in one call and checks that provider dispatch never occurred and status still lists all files. Keep this as an existing size-limit regression. No historical failure was observed. |
| Resume unchanged | Fresh-process verification of the original approved set without a new provider call. |
| Resume edited | Change only file 65, then change context alone in a separate case. Check the named stale portion and the surviving receipt. |
| Resume expanded | Add file 66 after stamping. Check that exit is held and the original approvals remain useful. |
| Retry revised content | Approve revised file 65, retain the stale attempt in history and check the two current IDs at exit. |

For Codex and OpenCode, drive each actual pre-shell adapter with frozen conversation transcripts or assistant-message events. Test absent, mismatched and other-session display evidence before a continuation, then supply the exact report for the same conversation. Check that the counting transport receives zero submissions while held and one on release. This offline proof can establish adapter ordering but cannot establish rendering in a live client. Preserve existing live observations and their limits.

For uncertain delivery, exercise the actual coordinator and worker with a counting transport. Interrupt after send, lose the response, race finish with resume, and reopen three times. The transport must record one original call, the report must retain the original ID and existing approvals, and every reopen must wait without another submission. A crash between persisting the send marker and invoking transport can mean zero calls. These checks establish local duplicate-send protection. They cannot establish remote exactly-once execution.

Keep the existing one-file writer/reader path as a compatibility regression outside the ten scenarios. Exercise the packaged CLI and native writer for the maintainer's entry point. Exercise Claude Code, Codex, Cursor and OpenCode through their generated shared gate wiring and existing host conformance checks. Those checks qualify shared routing only. Retain the observed host transcripts and the Cursor ordering regression. No additional live cross-host timing trials are in scope. Only a real host run establishes provider availability. The M3 maintainer owns the separate live run.

### Persona consequences

The Safeword Maintainer sees which file or archive member needs attention, the reason, the eligible receipts and what to submit next. Resume uses the same checkout and ticket. A contributor can choose related targets and necessary interface context before sending them. The command confers no human consent or merge permission.

### Current and target truth

Ticket-bound manual dispatch, automatic finish and partial reuse after merging main are implemented. Four merge comparisons pass in the packaged acceptance lane. Quiet waiting for the original submission is implemented, including three reopens with no replacement call. The aggregate stamp writer and current reader are implemented. Mixed-version and downgrade qualification of the revised stamp remains a release prerequisite. The released reader alone cannot verify aggregate coverage.

The pre-shell repair for Codex and OpenCode has offline adapter coverage. The fresh-session interruption proof still needs to require the resumed process itself to display the counts before dispatch. The current implementation blocks capture of deleted required context. This is a known recovery defect. The proposed deletion review below requires a fresh decision. See [verify.md](verify.md) for the evidence.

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

- Decision: Recognize unchanged reviewed work after merging main.
- Choice: Retain each immutable dispatch binding. Separately prove equivalence per subject under current policy during reconciliation. Supersede only the base-reset rule in the [coverage continuity decision](../../architecture/20261206-resume-independent-review.md).
- Alternative considered: Restart the whole review, or compare only the final file.
- Rejected because: Restarting discarded 27 approvals on M3. Equal final files can have different starting contents or interface obligations.
- Evidence reference: Git merge-base and the current Safeword inventory and authenticated job records.
- Retrieval date: 2026-12-06
- Applicable version: Git 2.54.0 and Safeword 2.0.1 development branch.

- Decision: Resume automatic dispatch from durable coordinator state.
- Choice: Reserve an immutable dispatch intent once under the coordinator lock. A new session derives the next action from that record and the current inventory.
- Alternative considered: Persist a client-side portion cursor or repeat the last provider call after a timeout.
- Rejected because: A crash after dispatch but before cursor advancement can submit a paid review twice.
- Evidence reference: AWS Builders’ Library on idempotent request identifiers and atomic recording, and Safeword job reservation.
- Retrieval date: 2026-12-06
- Applicable version: Safeword 2.0.1 development branch.

- Decision: Publish the explanation before starting a repeat on the supported maintainer-facing workflow.
- Choice: The packaged command writes the report on its ordinary progress stream before it calls the reviewer. For host integrations with buffered tool results, return a report-only result first. The host workflow presents it in its normal visible message, then continues the same scope without another user turn. Recompute and explain again if scope changes. A failed write or unavailable presentation stops that workflow before dispatch. No new host UI, human approval or caller identification.
- Alternatives: Showing the reason with the final result is too late. A new permission or identity check adds an interaction that the approved examples do not require.
- Evidence and limits (2026-12-06): the installed Claude Code 2.1.337, Codex 0.173.0, Cursor Agent 2026.11.22-e9042b2 and OpenCode 1.19.3 provide the target workflows. Existing Codex and Cursor stop adapters consume session transcripts. The saved actor-facing observations establish only what those sessions displayed.
- Release proof: on Claude Code, the first buffered finish returns its report without dispatch. The synchronous failed-Bash hook publishes that report to the chat. Check the actual hook's `systemMessage` and its rejection of partial or unrelated output. That suite also checks Cursor's host acknowledgement before continuation. Exercise the Codex transcript and OpenCode session-message holds offline. The adapter checks establish event ordering. Use [recorded live observations](verify.md) for host display timing.

### Implementation Inspiration

[Git 2.54.0 installed manual (Apple Git-157)](https://git-scm.com/docs/git-merge-base) — A merge base is a common ancestor. Multiple best ancestors are possible. Use a verified unique comparison and check ancestry. The base identifier alone cannot establish subject equivalence.

#### PlanEvidenceRecordV1

```json
{
  "schema_version": 1,
  "source_identity": "https://git-scm.com/docs/git-merge-base",
  "checked_version": "Git 2.54.0 installed manual (Apple Git-157)",
  "source_version": "Git 2.54.0 installed manual (Apple Git-157)",
  "target_version": "Git 2.54.0",
  "supported_claim": "A merge base is a common ancestor. Multiple best ancestors are possible. Use a verified unique comparison and check ancestry. The base identifier alone cannot establish subject equivalence.",
  "license_identifier": "none_declared",
  "attribution_notice": "none_declared",
  "redistribution_limit": "none_declared",
  "security_limit": "none_declared",
  "privacy_limit": "none_declared",
  "reuse_limit": "Concept only. No external code, text or service is incorporated."
}
```

[unversioned Builders’ Library article by Malcolm Featonby](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/) — A stable intent identifier and atomic recording allow a caller to recover a prior request after an uncertain response. Local reservation cannot guarantee remote exactly-once execution after an ambiguous provider failure.

#### PlanEvidenceRecordV1

```json
{
  "schema_version": 1,
  "source_identity": "https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/",
  "checked_version": "unversioned Builders\u2019 Library article by Malcolm Featonby",
  "source_version": "unversioned Builders\u2019 Library article by Malcolm Featonby",
  "target_version": "Safeword 2.0.1",
  "supported_claim": "A stable intent identifier and atomic recording allow a caller to recover a prior request after an uncertain response. Local reservation cannot guarantee remote exactly-once execution after an ambiguous provider failure.",
  "license_identifier": "none_declared",
  "attribution_notice": "none_declared",
  "redistribution_limit": "none_declared",
  "security_limit": "none_declared",
  "privacy_limit": "none_declared",
  "reuse_limit": "Concept only. No external code, text or service is incorporated."
}
```

### Data applicability

Data applicability: The private coordinator store owns versioned attempt bindings and immutable dispositions. A portion is pending until the coordinator commits an authenticated result. Only a current eligible approval supplies coverage. An unresolved change request on any required subject blocks it even alongside another approval. A changed subject or context needs a new review. An explicit coordinator follow-up resolving the request can close it. Re-read all relevant attempts regardless of IDs nominated by a caller. Allocate and register attempts before dispatch under the coordinator's serialization boundary, and verify complete registration before publishing a stamp. Fail closed on missing records, interrupted writes or concurrent scope change. Repeated status reads have no side effects. A stamp references contributing IDs and the change binding. Resume verifies both afresh. Pin the entire ticket attempt index and every indexed job, including pending, rejected, dormant, approved, failed and linked attempts, through ticket archival and stamp retirement. Apply existing private access controls. Missing indexed data blocks admission. Keep reviewed bytes out of tracked reports. No migration or inferred backfill of legacy approvals. Rolling back this revision restores the existing manual, same-base aggregate path and holds claims that depend on cross-base reuse. Only removing aggregate support entirely (such as downgrading to the released single-review reader) holds all aggregate-only exits. Both rollback levels preserve private history and single-review verification.

Purpose and store: coordinator jobs attest what was delivered to an independent reviewer. The stamp log separately stores only a reference to the computed coverage and contributing jobs. Cross-system flow: eligible target bytes, including deleted baseline and archived text, go through existing credential filters and local review routing to the configured provider. Scope errors give the agent a plain-language next action.

Membership is explicit. Only submissions through ticket-bound `review coverage run`, finish or resume register in the aggregate index and take its reservation lock. Ordinary `review run` accepts arbitrary work products and has no ticket or portion binding. Its approvals give no partial credit and its rejections create no aggregate hold. The existing single-ID exit still verifies one ordinary approval against the complete current scope. To check this distinction, obtain an ordinary rejection for a file and inspect the ticket's coverage status. It must show that file as uncovered with no linked rejection. A ticket-bound rejection of the same file must remain outstanding alongside another approval until its linked follow-up clears it.

### Command and recovery contract

The local maintainer or agent with the existing review permission calls `review coverage preview|run|status --ticket <ticket>`. Preview lists stable portion selectors and required context; coverage run requires one selector and the preview identity. Explicit --only paths filter the inventory before partitioning. The ordinary review run command accepts direct targets and independently enforces the 64-file limit. An expired preview returns the changed paths before dispatch. The JSON result uses separate codes for missing, stale, pending, changes requested, ineligible, unreadable, over budget, policy disabled and complete. Preview and status are repeatable reads. Run obtains an attempt ID under the checkout/ticket/branch lock shared by manual dispatch, finish and resume before scheduling any paid call. Repeating an identical live submission returns the existing attempt ID. On timeout, interruption or lost response use only the recovery contract in Finish and resume below. A failed scheduling operation cannot supply evidence. Status encountering a missing or damaged indexed job holds the portion open. To retry after a rejection, use run with --follow-up <rejected-review-id> for any current portion carrying an affected subject. The resolution unit is the subject identified by repository path and member name when applicable. Several approved follow-ups may partition the original subjects. Each receives its original findings and required context. Recompute selectors from current scope after edits. A deletion requires review of the baseline and absence. Treat a rename as deletion plus addition and new paths as ordinary uncovered work. For an ambiguity about which subject a finding affects, bind it to every original subject. Retain only independently resolved subjects. Repartition when several subjects no longer fit. If even one subject plus its complete findings and required context exceeds capture limits, keep it open with the specific limit. Never truncate the finding. Reject unrelated IDs or a resolution lacking the original findings. A follow-up explicitly references the request for changes, delivers its findings alongside the revised subject, and requires a current eligible approval that addresses them. A second independent approval alone cannot resolve it.

**Deleted required context in a linked follow-up (proposed).** Keep the original logical context path. If it was deleted, identify the exact prior text from Git against the digest in the authenticated ticket-bound attempt. Send the prior text, its source identity and an explicit current absence to the reviewer alongside the open findings. Include all distinct versions required by the affected attempts. Apply the same file and packet budgets, path safety and disclosure restrictions as for live context. Recheck the absence during capture, registration and admission. A reappearing file invalidates that decision. If a recorded digest, authentic prior text, committed deletion or safe bounded representation cannot be established, name the affected path and keep its findings open. A maintainer can supply the missing original Git history and retry the linked preview; where the evidence no longer exists, the hold remains. Prove that an unchanged historical approval earns zero deletion credit, a fresh linked review can clear the finding and recreating the file invalidates that credit.

The change identity includes the merge base because it defines the before image under review. A new base requires a fresh inventory and stamp identity. The per-subject comparison below can credit original evidence in the new inventory. A different branch remains a different authority boundary. Pin the entire indexed history, irrespective of whether a stamp cites an attempt, while the ticket remains resumable or its current stamp depends on it. Release pins only after both ticket archival and retirement of every admissible stamp depending on the index. Retire the index and its job references in one coordinator transaction; collect job data only when no other pin remains. Apply existing retention only to unpinned jobs. Record a missing or damaged job explicitly and require fresh review. Rollout qualification covers the previous 2.0.1 reader and every other supported mixed-version reader. Unknown versions cannot participate.

Use a distinctly tagged aggregate stamp carrying real coordinator independence and a new aggregate reference, without a legacy single review ID. Earlier v2.0.1 compatibility evidence covers the original aggregate shape. Requalify the revised format and downgrade before release. Verify that behavior using the prior reader before shipping. Ship the capable coordinator, writer and reader together through existing generators. A capability check rejects mixed or unknown versions before aggregate submission or stamp publication. Old single stamps need no conversion. Downgrades retain history and hold aggregate-only exits until the capable bundle returns or one ordinary review suffices.

### Comparing subjects after main merges

Persist the original checkout/repository, ticket, branch ref, dispatch HEAD and base, canonical scope policy, actual reviewer and independence, immutable job and packet membership, and a versioned comparison record per subject. Resolve the original branch tip on the current branch's first-parent history and the integrated main baseline through Git's verified ancestry. Require a unique supported comparison; rewritten or ambiguous lineage cannot carry credit. Re-enumerate the current gate scope, including newly added, deleted and unsupported paths. Continue to validate every original receipt against the coordinator and verify original projection bytes. Never rewrite its base, mint a replacement approval, or transfer a stamp.

Compare logical path and member, type and file mode, presence or absence and content identities on **both** sides of the change, representation version, and the complete authenticated list of required context paths with their content/representation identities. Recover these from the original packet, snapshot and Git objects; an absent file is distinct from missing evidence. For archives include the whole archive and relevant member record; for lockfiles revalidate the reconstructed diff against its original before and after bytes. All evidence is held to current policy, route, exclusions and independence. A mixed portion can contribute its original ID for each provably equivalent subject while other subjects remain outstanding. All supporting files are required by every subject in that packet. A context change reopens every subject in that packet. No finer dependency is inferred. Group eligible subjects with the same required context. Inherit the full original context on retry and combine it with current coordinator-required context; an unavailable context source holds the group. Recompute the aggregate identity against current scope even if all originating job IDs survive. Same-base single-ID behavior stays intact.

For old records use only facts provable from authenticated native data. If evidence for a subject, required context, or branch ancestry is absent, explain the missing comparison and request a fresh review of the affected work. A completely unreadable history cannot be treated as empty. Fail closed until recoverable from the existing trusted store. No inferred historical backfill. Preserve adverse and pending history across the merge: match the stable logical subject independent of the new base or its current bytes. A new approval alone cannot cancel an old rejection. Carry the complete findings and required context into an explicitly linked follow-up for the revised in-scope subject; ambiguous membership holds all affected subjects. If a rejected addition disappears completely from the canonical diff, retain its history as dormant. It contributes no approval and cannot block current scope. Reattach the unresolved findings if the same logical subject returns. A tracked deletion still in scope needs review of baseline bytes and absence. Preserve rename/deletion evidence and block unresolvable mappings. Both status and the real gate use this reconciliation, under the existing bounded receipt deadline.

### Finish and resume at the maintainer boundary

**Uncertain delivery.** Finish and resume keep current approvals, show the original job ID and wait for its result. Three reopens produce zero prompts and zero resubmissions. Read authenticated history from earlier versions, including linked attempts and adverse results. Only a linked repair can resolve a rejection.
The CLI and four host guides route “finish this review” to the same coordinator operation. Start by displaying approved and outstanding logical file counts, then list changed paths with reasons such as “starting contents changed,” “required interface changed,” or “previous context unavailable.” Keep the manual preview, run, status, explicit context and selectors as power-user controls. Use the presentation order in Recorded Decisions. Exercise interruption and merge through the packaged CLI. For buffered hosts, use the adapter proof and retained observations described in the Approach. A changed inventory expires a previously displayed explanation.

Derive a deterministic next bounded group from uncovered eligible subjects and inherited context. Include the full feedback for its outstanding parent. Reserve under a checkout/ticket/branch lock shared by finish, resume and manual dispatch. Reconcile approvals, pending attempts and intersecting reservations under that lock before claiming work. Key the intent by scoped comparison, ordered subjects, required context, policy and follow-up parent; different revisions are distinct intents. Persist the reservation, membership and coordinator job ID atomically before external dispatch. The coordinator registers a reserved job before worker launch. A single worker claims it under the existing job lock with coverage_submitted false. It must durably set that marker true immediately before invoking the provider. A still-live worker retains its reservation. Once the coordinator establishes that the worker is gone and the job terminal, an unclaimed reservation or an explicit false marker proves that a new worker can safely submit the work. A true or unavailable send marker after a claim means delivery is uncertain. Only an authoritative pre-send failure or verified provider refusal proving non-delivery permits automatic recovery. An ordinary cancellation alone cannot establish that proof. Poll a running job or return progress and resume later. If dispatch may have crossed the provider boundary but no terminal answer is known, hold and explain the uncertainty. Do not replay on a timer. A missing response, dead worker or elapsed deadline cannot authorize a repeat. Report “waiting for reviewer result”, the job ID and the status/resume command. Reconcile via the existing coordinator job by ID. A genuine later approval is reusable after current-scope checks; a rejection enters the normal linked repair flow. Resume eligible work only with authoritative evidence of non-delivery. While reconciling, hold automatic repeat dispatch and preserve all other valid approvals. After each terminal result, re-read scope and findings, emit progress and continue until complete or until there is a concrete blocker. Rejection without a repair, unreviewable input, exhausted budget, disabled policy or lost evidence stops automatic work with a reason. Preserve existing dollar, byte, file, time and independence limits. Finish reports success only after the existing writer and fresh verifier accept the current aggregate.

### Archive capture and proof

Use the locally verified Python 3.12 standard library in isolated mode as an optional reader for gzip tar archives, with fixed arguments, bounded stdin/stdout, a timeout and no extraction. No third-party code is incorporated or redistributed. Python's installed standard library remains under its PSF license. Python absence or unsupported parser capability holds that archive open and leaves normal files reviewable. Bound compressed input at 8 MiB, decompressed tar at 16 MiB and members at 4096. Validate complete gzip and tar termination, padding and header checksums, enforce unique safe logical names and reject links, sparse entries and unknown extensions. Include recognized PAX metadata and directory records in the delivered representation. Apply the existing credential checks to every delivered subject and context. Any unsupported member blocks credit for its parent. Removing this reader disables archive admission without changing existing single receipts.

### Change scope

Apply the same required-path rule to M3, including its transient fence, bounded archives and native lockfile representation. A changing or ineligible fence remains open with its reason. Preserve outstanding findings across edits until a linked review addresses them. The [verification record](verify.md) contains the measured M3 inventories.

Schema and relationships: one ticket/change has many attempts and each attempt covers specific subjects and context. Identity and integrity: job records and membership are authenticated by the coordinator. Compliance and access: the existing local reviewer route and credential filtering apply to deleted and archived bytes before dispatch. Keep content out of preview reports and public history; only jobs outside every pinned ticket index follow ordinary retention. No separate telemetry, cloud store or new access grant.

### Measurement applicability

Measurement applicability: skip: the product promise is a pass or a named outstanding change. The file limit is a contract boundary covered by executable examples.

## Design alignment

| Principle | Consequence | Proof | Conflict |
| --- | --- | --- | --- |
| 1. Structure enforces; instructions suggest | A stamp requires current independent receipts for every required subject. | features/credit-complete-reviews.feature | |
| 2. Fire at boundaries, not every turn | Recheck when requesting status, stamping or resuming. | `packages/cli/tests/integration/implementation-coverage.test.ts` — Instrumented coordinator reads at gate, explicit status and resume, with an unrelated turn as negative control. | |
| 3. Add, never replace | The single-review stamp retains its semantics. | `packages/cli/tests/fixtures/coverage-compatibility.ts` — Separate single-review compatibility regression at the real stamp boundary, including the released v2.0.1 reader/writer pair | |
| 6. Correct and safe; then clear; then simple | Report unsupported archive members and keep the parent open. | `packages/cli/tests/fixtures/coverage-archive-proof.ts` — Archive integration check with an unsupported member and a held parent. | |
| Optimize for the NTB without constraining the TBU | Finish chooses bounded work automatically and retains explicit selectors. | `features/credit-complete-reviews.feature` — Compare automatic completion with the manual selector regression. | |

## Architecture applicability

The [resume decision](../../architecture/20261206-resume-independent-review.md) supersedes unconditional reset after a merge. The coordinator owns review evidence and the shared hook owns phase admission across hosts, following [the repository architecture](../../../ARCHITECTURE.md). Extend both through their existing shared entry points and generated deliveries.

The proposed aggregate contract is recorded in the [host-owned cross-agent adversarial review coordinator decision](../../architecture/host-owned-cross-agent-adversarial-review-coordinator.md). The same record owns the bounded lockfile representation and job fingerprint.

## Known deviations

Use a trusted host Python resolved outside the repository, with an absolute executable path, isolated mode and fixed argv. Python 3.12 is the first proved version. Add newer minors only after their archive conformance checks pass. The native library owns tar and PAX decoding; bounded raw validation only covers structural conditions the high-level reader permits. If the transient fence keeps changing, the M3 gate can stay open even after all tracked paths pass.

Archive projection introduces an optional Python interpreter in the Bun-based CLI. Its absence is an explicit coverage limitation. Plain source and native lockfile review remain available.

## Doc impact

Document quiet waiting and how to check the original review.

Update CLI help and the implementation guides on all four hosts with automatic finish and resume, counts, merge explanations, bounded manual controls and stamp examples. Explain archive limits, open requests, source drift, context and the existing single-ID route.

## Assessment triggers

Reassess when a new archive format requires a lossless reviewer representation, a reviewer policy changes eligibility, or concurrent dispatch changes the coordinator's consistency boundary. Surface unsupported work until that boundary has its own proof.
