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
| Finish after interruption | E2E. Ask the packaged finish command to review 65 small files. Stop after one approval before the next submission. In a fresh process ask it to finish with only the ticket. Capture progress showing 64 approved and one outstanding. Assert zero prompts, zero caller-provided selectors or IDs, exactly one submission per file, at most 64 files per packet and a passing fresh gate. |
| Explain a merge of main | E2E with a real merge in the same branch. For a changed starting file use a mixed approval containing files 64 and 65 to prove partial reuse. For changed or unavailable interface context, review file 65 in its own packet with that context. Keep the other 64 files and their context identical. Vary file 65 independently across unchanged, changed starting bytes with equal final bytes, changed required interface and unverifiable prior context. Capture the actual user-visible count, paths and reasons and the counting reviewer's ordered submission events. Identical inputs produce zero repeat calls. For each other case, the explanation precedes any repeat and only file 65 is resubmitted when reviewable. |
| Ineligible portion | Integration varies the disposition, reviewer independence, read result, before/after deletion, repository, change, ticket and interface context. Pair rejected deletion evidence with a review of the actual deletion. |
| Oversized retry | Integration submits 65 targets in one call and checks that provider dispatch never occurred and status still lists all files. Include context in the limit. |
| Resume unchanged | Fresh-process verification of the original approved set without a new provider call. |
| Resume edited | Change only file 65, then change context alone in a separate case. Check the named stale portion and the surviving receipt. |
| Resume expanded | Add file 66 after stamping. Check that exit is held and the original approvals remain useful. |
| Retry revised content | Approve revised file 65, retain the stale attempt in history and check the two current IDs at exit. |

Keep the existing one-file writer/reader path as a compatibility regression outside the ten scenarios. Exercise the packaged CLI and native writer for the maintainer's entry point. Exercise Claude Code, Codex, Cursor and OpenCode through their generated shared gate wiring and existing host conformance checks. Those checks qualify shared routing only. The host transcript and submission-order checks below are required for the two actor-facing examples. Only a real host run establishes provider availability. The M3 maintainer owns the separate live run.

### Persona consequences

The Safeword Maintainer sees which file or archive member needs attention, the reason, the eligible receipts and what to submit next. Resume uses the same checkout and ticket. A contributor can choose related targets and necessary interface context before sending them. The command confers no human consent or merge permission.

### Current and target truth

The branch already has bounded manual dispatch, partial retries, archive handling and a verifier that re-reads the coordinator. M3 demonstrated a real stamp and fresh gate with 29 approvals after obtaining new reviews on its new base. The branch currently requires an exact merge-base binding. Automatic finish and evidence reuse across a merge are proposed here. That M3 stamp does not prove either change.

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
- Evidence and limits (2026-12-06): the installed Claude Code 2.1.337, Codex 0.173.0, Cursor Agent 2026.11.22-e9042b2 and OpenCode 1.19.3 provide the target workflows. Existing Codex and Cursor stop adapters consume session transcripts. Use a real user-facing transcript or screen capture for host proof. A raw tool result establishes neither display nor ordering. Test the supported workflow, including failed presentation; this is an ordering contract, not an authorization boundary for arbitrary clients.
- Release condition: record counts and reasons on the user-facing surface and compare their order with actual transport submissions. Report an unqualified host explicitly; a fallback or conformance check cannot claim that host passed.

### Qualification of the recorded decisions

The bounded archive reader and member dispatch are already implemented. The archive decision above records their original design. Their current evidence is the 18-archive M3 delivery in the [dispatch handoff](dispatch-handoff.md).

For buffered Cursor sessions, the shell hook holds the preview command and publishes the file and reason using Cursor's user-facing hook message. The matching native permission-denied event must echo that message before the same chat can continue with that report identity. Claude uses its synchronous failed-shell message. A report digest alone proves identical report contents. Actor-facing evidence compares a real host display event with receipt of the review packet. The OpenCode 1.19.3 observation and the CI pin of 1.18.23 are distinct qualifications. Record the exact host version for each result.

The engineering choice for the optional retry is macOS LocalAuthentication with a fresh biometric challenge. An ordinary terminal confirmation or chat response would let the requesting agent answer its own warning. The native operating-system challenge costs a platform dependency and requires enrollment. When unavailable, preserve the original submission and keep waiting. The implementation calls `LAContext.evaluatePolicy` with `deviceOwnerAuthenticationWithBiometrics` and the specific double-charge warning. The same replacement reservation permits at most one provider send across all reviewer candidates, including fallback. A result from the original is reconciled before any replacement send. See the [Apple policy API](https://developer.apple.com/documentation/localauthentication/lapolicy/deviceownerauthenticationwithbiometrics) and the [retry decision](../../architecture/20261206-resume-independent-review.md).

On the supported Codex and OpenCode buffered paths, publish the complete report as an ordinary assistant message before the continuation. Qualify each adapter by correlating its host-authored message event, containing the exact paths and reasons, with the counting transport. To enforce a missing display, admit a continuation only after the host adapter observes that earlier message for the same conversation and report. Codex reads its conversation transcript at the pre-shell boundary; OpenCode uses its conversation message events before shell execution. If either host cannot supply that observation in time, keep the command at report-only. The CLI itself cannot detect screen presentation. A host that cannot pass the actor-facing proof blocks release on the four-surface contract. These adapter requirements describe the target; only the trials recorded in verify.md earn credit.

- Decision: Verify a selected single paid replacement using an OS-owned challenge.
- Choice: Invoke the system Swift interpreter by absolute path with the bundled Swift source, a private temporary working directory, a restricted environment, no reuse window and a bounded wait. The source travels inside both generated CLI runtimes. There is no separately installed helper binary. The coordinator receives the exit status from its own child process while holding the original job lock. Recheck the original before dispatch. A successful invocation creates at most one coordinator-recorded replacement for that original.
- Alternative considered: Accept a pasted code, a flag or a chat acknowledgment. Those inputs are available to the requesting agent. The native policy requires an enrolled device owner. The CLI and coordinator store rely on the same existing local trust boundary as ordinary review dispatch. The helper exit code is never a portable or reusable approval. A process able to replace the trusted runtime or signing authority falls outside that boundary.
- Evidence reference: Apple LocalAuthentication policy and evaluation declarations from the installed macOS SDK 27.0, checked December 8 on macOS 26.7.3 with Apple Swift 6.4; the two policy sources below and packages/cli/src/review/coverage-confirmation.ts. Only calls to system APIs are distributed. Removing retry disables new replacements while preserving the original jobs and their results.

### Implementation Inspiration

[2.43.0 manual](https://git-scm.com/docs/git-merge-base) — A merge base is a common ancestor. Multiple best ancestors are possible. Use a verified unique comparison and check ancestry. The base identifier alone cannot establish subject equivalence.

#### PlanEvidenceRecordV1

```json
{
  "schema_version": 1,
  "source_identity": "https://git-scm.com/docs/git-merge-base",
  "checked_version": "2.43.0 manual",
  "source_version": "2.43.0 manual",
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

[Biometric-only device owner verification](https://developer.apple.com/documentation/localauthentication/lapolicy/deviceownerauthenticationwithbiometrics)

#### PlanEvidenceRecordV1

```json
{
  "schema_version": 1,
  "source_identity": "https://developer.apple.com/documentation/localauthentication/lapolicy/deviceownerauthenticationwithbiometrics",
  "checked_version": "LocalAuthentication macOS SDK 27.0",
  "source_version": "macOS SDK 27.0",
  "target_version": "macOS 26.7.3 with Apple Swift 6.4",
  "supported_claim": "Select the biometric-only device-owner policy.",
  "license_identifier": "none_declared",
  "attribution_notice": "none_declared",
  "redistribution_limit": "Call the installed system API only.",
  "security_limit": "Trust the installed OS and the invoking coordinator. No portable proof of identity.",
  "privacy_limit": "No biometric data is read by the application.",
  "reuse_limit": "API contract only. No Apple source is copied."
}
```

[Evaluation of the selected policy](https://developer.apple.com/documentation/localauthentication/lacontext/evaluatepolicy(_:localizedreason:reply:))

#### PlanEvidenceRecordV1

```json
{
  "schema_version": 1,
  "source_identity": "https://developer.apple.com/documentation/localauthentication/lacontext/evaluatepolicy(_:localizedreason:reply:)",
  "checked_version": "LocalAuthentication macOS SDK 27.0",
  "source_version": "macOS SDK 27.0",
  "target_version": "macOS 26.7.3 with Apple Swift 6.4",
  "supported_claim": "Receive the system decision asynchronously for the supplied reason.",
  "license_identifier": "none_declared",
  "attribution_notice": "none_declared",
  "redistribution_limit": "Call the installed system API only.",
  "security_limit": "Trust the installed OS and the invoking coordinator. No portable proof of identity.",
  "privacy_limit": "No biometric data is read by the application.",
  "reuse_limit": "API contract only. No Apple source is copied."
}
```

### Data applicability

Data applicability: The private coordinator store owns versioned attempt bindings and immutable dispositions. A portion is pending until the coordinator commits an authenticated result. Only a current eligible approval supplies coverage. An unresolved change request on any required subject blocks it even alongside another approval. A changed subject or context needs a new review. An explicit coordinator follow-up resolving the request can close it. Re-read all relevant attempts regardless of IDs nominated by a caller. Allocate and register attempts before dispatch under the coordinator's serialization boundary, and verify complete registration before publishing a stamp. Fail closed on missing records, interrupted writes or concurrent scope change. Repeated status reads have no side effects. A stamp references contributing IDs and the change binding. Resume verifies both afresh. Pin the entire ticket attempt index and every indexed job, including pending, rejected, dormant, approved, failed and linked attempts, through ticket archival and stamp retirement. Apply existing private access controls. Missing indexed data blocks admission. Keep reviewed bytes out of tracked reports. No migration or inferred backfill of legacy approvals. Rolling back this revision restores the existing manual, same-base aggregate path and holds claims that depend on cross-base reuse. Only removing aggregate support entirely (such as downgrading to the released single-review reader) holds all aggregate-only exits. Both rollback levels preserve private history and single-review verification.

Purpose and store: coordinator jobs attest what was delivered to an independent reviewer. The stamp log separately stores only a reference to the computed coverage and contributing jobs. Cross-system flow: eligible target bytes, including deleted baseline and archived text, go through existing credential filters and local review routing to the configured provider. Scope errors give the agent a plain-language next action.

### Command and recovery contract

The local maintainer or agent with the existing review permission calls `review coverage preview|run|status --ticket <ticket>`. Preview lists stable portion selectors and required context; run requires one selector and the preview identity. An expired preview returns the changed paths before dispatch. The JSON result uses separate codes for missing, stale, pending, changes requested, ineligible, unreadable, over budget, policy disabled and complete. Preview and status are repeatable reads. Run obtains an attempt ID under the checkout/ticket/branch lock shared by manual dispatch, finish and resume before scheduling any paid call. Repeating an identical live submission returns the existing attempt ID. On timeout, interruption or lost response use only the recovery contract in Finish and resume below. Retry then creates a linked attempt. A failed scheduling operation cannot supply evidence. Status encountering a missing or damaged indexed job holds the portion open. To retry after a rejection, use run with --follow-up <rejected-review-id> for any current portion carrying an affected subject. The resolution unit is the subject identified by repository path and member name when applicable. Several approved follow-ups may partition the original subjects. Each receives its original findings and required context. Recompute selectors from current scope after edits. A deletion requires review of the baseline and absence. Treat a rename as deletion plus addition and new paths as ordinary uncovered work. For an ambiguity about which subject a finding affects, bind it to every original subject. Retain only independently resolved subjects. Repartition when several subjects no longer fit. If even one subject plus its complete findings and required context exceeds capture limits, keep it open with the specific limit. Never truncate the finding. Reject unrelated IDs or a resolution lacking the original findings. A follow-up explicitly references the request for changes, delivers its findings alongside the revised subject, and requires a current eligible approval that addresses them. A second independent approval alone cannot resolve it.

The change identity includes the merge base because it defines the before image under review. A new base requires a fresh inventory and stamp identity. The per-subject comparison below can credit original evidence in the new inventory. A different branch remains a different authority boundary. Pin the entire indexed history, irrespective of whether a stamp cites an attempt, while the ticket remains resumable or its current stamp depends on it. Release pins only after both ticket archival and retirement of every admissible stamp depending on the index. Retire the index and its job references in one coordinator transaction; collect job data only when no other pin remains. Exercise a retention sweep with an uncited rejected job, then a separate approval: the original job survives and still blocks. Apply existing retention only to unpinned jobs. Record a missing or damaged job explicitly and require fresh review. Rollout qualification covers the previous 2.0.1 reader and every other supported mixed-version reader. Unknown versions cannot participate.

Use a distinctly tagged aggregate stamp carrying real coordinator independence and a new aggregate reference, without a legacy single review ID. Earlier v2.0.1 compatibility evidence covers the original aggregate shape. Requalify the revised format and downgrade before release. Verify that behavior using the prior reader before shipping. Ship the capable coordinator, writer and reader together through existing generators. A capability check rejects mixed or unknown versions before aggregate submission or stamp publication. Old single stamps need no conversion. Downgrades retain history and hold aggregate-only exits until the capable bundle returns or one ordinary review suffices.

### Comparing subjects after main merges

Persist the original checkout/repository, ticket, branch ref, dispatch HEAD and base, canonical scope policy, actual reviewer and independence, immutable job and packet membership, and a versioned comparison record per subject. Resolve the original branch tip on the current branch's first-parent history and the integrated main baseline through Git's verified ancestry. Require a unique supported comparison; rewritten or ambiguous lineage cannot carry credit. Re-enumerate the current gate scope, including newly added, deleted and unsupported paths. Continue to validate every original receipt against the coordinator and verify original projection bytes. Never rewrite its base, mint a replacement approval, or transfer a stamp.

Compare logical path and member, type and file mode, presence or absence and content identities on **both** sides of the change, representation version, and the complete authenticated list of required context paths with their content/representation identities. Recover these from the original packet, snapshot and Git objects; an absent file is distinct from missing evidence. For archives include the whole archive and relevant member record; for lockfiles revalidate the reconstructed diff against its original before and after bytes. All evidence is held to current policy, route, exclusions and independence. A mixed portion can contribute its original ID for each provably equivalent subject while other subjects remain outstanding. All supporting files are required by every subject in that packet. A context change reopens every subject in that packet. No finer dependency is inferred. Group eligible subjects with the same required context. Inherit the full original context on retry and combine it with current coordinator-required context; an unavailable context source holds the group. Recompute the aggregate identity against current scope even if all originating job IDs survive. Same-base single-ID behavior stays intact.

For old records use only facts provable from authenticated native data. If evidence for a subject, required context, or branch ancestry is absent, explain the missing comparison and request a fresh review of the affected work. A completely unreadable history cannot be treated as empty. Fail closed until recoverable from the existing trusted store. No inferred historical backfill. Preserve adverse and pending history across the merge: match the stable logical subject independent of the new base or its current bytes. A new approval alone cannot cancel an old rejection. Carry the complete findings and required context into an explicitly linked follow-up for the revised in-scope subject; ambiguous membership holds all affected subjects. If a rejected addition disappears completely from the canonical diff, retain its history as dormant. It contributes no approval and cannot block current scope. Reattach the unresolved findings if the same logical subject returns. A tracked deletion still in scope needs review of baseline bytes and absence. Prove withdrawal, successful exit and reintroduction in one coordinator history. Preserve rename/deletion evidence and block unresolvable mappings. Both status and the real gate use this reconciliation, under the existing bounded receipt deadline.

### Finish and resume at the maintainer boundary

**Uncertain paid delivery.** Alex approved quiet recovery and a single optional replacement. Ordinary finish and resume reconcile the original by ID and display progress inline. Opening the chat three times causes zero prompts and zero resubmissions. Only selecting retry shows the possible double charge. Each submission needs its own verified confirmation. A close or decline leaves the review waiting. The owner authorized this design and no live duplicate spending.

**Confirmation boundary.** The first implementation uses separate confirmation in a local macOS terminal on the same checkout. The operating system presents the original job and possible double charge and requires a fresh device-owner biometric event. The warning and response stay together in that invocation. An unverified chat event, CLI flag or stdin cannot authorize a send. A buffered host presents the separate terminal action only after selection. Other environments can continue ordinary finish and resume. When the verifier or enrolled biometrics are unavailable, the job waits. The choice of Apple LocalAuthentication is an engineering decision. Its user-verification capability and the compiled helper can be checked without issuing a paid retry. [Apple LocalAuthentication](https://developer.apple.com/documentation/localauthentication/lacontext/evaluatepolicy(_:localizedreason:reply:))

Bind the warning and response to the checkout, ticket, original job, exact subjects, context, policy and current scope. Under the shared coordinator lock, reconcile both jobs and recheck budget and independence. In one durable transaction consume the single-use authorization and reserve exactly one linked replacement ID for the original attempt family. Repeated clicks, competing callers or a restarted process recover the same reservation. A changed scope expires the offer. Only one worker may claim the send. Once a send may have reached the provider, never replay it. An uncertain replacement stays held without another retry offer in that family.

Reconcile the original immediately before claiming dispatch. If its verdict is already known, retire the unused reservation and apply the verdict. If it arrives after the send boundary, retain both genuine outcomes and report both IDs. Either eligible approval can cover the subject while the other result is unknown after an authorized retry. Only an explicitly linked follow-up addressing a rejection can resolve it. A late rejection from either attempt overrides a separate approval, including after stamping: the next gate check invalidates the aggregate and names the finding. An uncertain job alone supplies no credit.

The CLI and four host guides route “finish this review” to the same coordinator operation. Start by displaying approved and outstanding logical file counts, then list changed paths with reasons such as “starting contents changed,” “required interface changed,” or “previous context unavailable.” Keep the manual preview, run, status, explicit context and selectors as power-user controls. Use the presentation order in Recorded Decisions. For direct CLI and host paths, test an interrupted run visibly reporting progress, and a merge visibly explaining each repeated file before submission. A changed inventory expires a previously displayed explanation.

Derive a deterministic next bounded group from uncovered eligible subjects and inherited context. Include the full feedback for its outstanding parent. Reserve under a checkout/ticket/branch lock shared by finish, resume and manual dispatch. Reconcile approvals, pending attempts and intersecting reservations under that lock before claiming work. Key the intent by scoped comparison, ordered subjects, required context, policy and follow-up parent; different revisions are distinct intents. Persist the reservation, membership and coordinator job ID atomically before external dispatch. Only one worker may claim a reserved job. Poll a running job or return progress and resume later. If dispatch may have crossed the provider boundary but no terminal answer is known, hold and explain the uncertainty. Do not replay on a timer. A missing response, dead worker or elapsed deadline cannot authorize a repeat. Report “waiting for reviewer result”, the job ID and the status/resume command. Reconcile via the existing coordinator job by ID. A genuine later approval is reusable after current-scope checks; a rejection enters the normal linked repair flow. Automatically retry only after authoritative evidence that the submission failed or was canceled. While reconciling, hold automatic repeat dispatch and preserve all other valid approvals. The single explicitly authorized replacement above is the only exception while delivery is uncertain. Exercise a delayed genuine result in a fresh session and count zero duplicate submissions. After each terminal result, re-read scope and findings, emit progress and continue until complete or until there is a concrete blocker. Rejection without a repair, unreviewable input, exhausted budget, disabled policy or lost evidence stops automatic work with a reason. Preserve existing dollar, byte, file, time and independence limits. Finish reports success only after the existing writer and fresh verifier accept the current aggregate.

### Archive capture and proof

Use the locally verified Python 3.12 standard library in isolated mode as an optional reader for gzip tar archives, with fixed arguments, bounded stdin/stdout, a timeout and no extraction. No third-party code is incorporated or redistributed. Python's installed standard library remains under its PSF license. Python absence or unsupported parser capability holds that archive open and leaves normal files reviewable. Bound compressed input at 8 MiB, decompressed tar at 16 MiB and members at 4096. Validate complete gzip and tar termination, padding and header checksums, enforce unique safe logical names and reject links, sparse entries and unknown extensions. Include recognized PAX metadata and directory records in the delivered representation. Apply the existing credential checks to every delivered subject and context. Any unsupported member blocks credit for its parent. Removing this reader disables archive admission without changing existing single receipts.

### Change scope

The Product Plan's 255 tracked files were the earlier M3 measurement. The completed M3 inventory was 266 tracked paths plus the fence. After the delivery recorder finished, the stable fence passed its own review and a fresh gate accepted 29 contributing approvals at 7046e015b. The existing gate additionally includes its transient fence. Apply the same required-path rule on M3. A changing or ineligible private fence remains open with its reason. No exclusion is added. The owner explicitly requested a bounded route for the 18 archives and native bun.lock handling in the later M3 inventory. Unresolved findings apply to the same changed path until a linked review addresses them, even when the bytes change.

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

Document the optional retry selection, possible double charge and separate local macOS confirmation. An unavailable verifier leaves the original waiting.

Update CLI help and the implementation guides on all four hosts with automatic finish and resume, counts, merge explanations, bounded manual controls and stamp examples. Explain archive limits, open requests, source drift, context and the existing single-ID route.

## Assessment triggers

Reassess when a new archive format requires a lossless reviewer representation, a reviewer policy changes eligibility, or concurrent dispatch changes the coordinator's consistency boundary. Surface unsupported work until that boundary has its own proof.
