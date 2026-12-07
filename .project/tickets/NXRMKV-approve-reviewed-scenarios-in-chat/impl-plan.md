# Impl Plan: Approve reviewed scenarios in the existing chat

**Status:** planned
**Planned on:** 2026-12-06

## Approach

The local Codex and Claude Code adapters forward review completion, the final assistant message, and the next human message to the existing scenario-handoff coordinator. The coordinator owns the question, the current review check, the signed decision and the planning check. A model can explain the decision. Only a human reply observed by the owning host may grant it.

The riskiest assumption is that each shipped host can distinguish the prepared question the builder saw from an intervening question. Prove “Only the prepared question can receive a decision” first on both installed host surfaces. Pair it with “Approve the corrected behavior in the same chat”: vary the approved wording, pause and resume the host, then compare the transcript, actual ticket entries and planning result. The prior prototype exercised these events but did not run the shipped integration.

| Behavior | Primary proof and limit |
| --- | --- |
| Presentation, direct replies, intervening questions, conditional edits, agent quotations and legacy full replies | Host E2E on local Codex and Claude Code observes the displayed text, the genuine next user event and planning admission. Unit examples exercise punctuation, casing and qualified or interrogative replies. Parser tests cannot establish who spoke. |
| Replacement chat | Two real sessions for the same ticket. Present on demand in the second, deliver a late reply in the first, then accept in the second. Count actual entries and attempt planning. An idle second chat must cause no transfer. |
| Write failure, readback failure and retry | Coordinator integration against its real file store, with a fault at each write or readback boundary. Inspect ticket and signed decision independently after restart and retry. Probe both native transcripts for the correct failure and eventual confirmation naming the behavior. |
| Changed examples, qualifications, scope or exclusions, pending or rejected reviews, restoration and withdrawal | Integration through review, state reload and planning admission. Vary one input at a time and inspect the visible difference or actual rejection finding, decision count and admission. Exercise loss of prior evidence. A fresh ID alone changes no behavior. |

Native transcripts must also show the broader-scope explanation before the new question on both hosts. An on-demand transfer proves ownership, not crash recovery. Fault injection proves storage recovery, not host delivery. Matrix tests prove comparison and admission, not what a person saw. Run the presentation cases with the shipped Stop hooks enabled: if formatting or retrospective output displaces or repeats the decision turn, invalidate the pending presentation and require a fresh one.

### Persona consequences

A Technical Builder can inspect which version the review and original decision covered, resume in place, or deliberately take over in a new local chat. A Non-Technical Builder sees the behavior, limitations, and whether planning can start. A host transcript can show these details were supplied. Only user observation establishes whether they were easy to understand.

### Current and target truth

Granting and retiring consent use different authority. Only the owner of the current presentation can grant. Once a grant exists, a human in any native session bound to the same ticket and checkout may correct or withdraw it, even when no question is pending. On both real hosts exercise a correction from a second ticket-bound chat and a withdrawal in the original chat after acceptance. Restore identical files, attempt planning, and assert that both directives still require fresh consent. Run the agent-only restore with the same file history as the control: verified consent remains usable. This proves native turn routing for the tested utterances and versions; it cannot establish coverage of every paraphrase.

Preserve the parent's opt-out, authorized review skip, and separate Cursor/OpenCode phase-exit routes before any new check. On the two participating hosts, defer Safeword's retrospective and formatting follow-ups while the scenario presenter owns a decision turn. Only the presenter emits the decision. Resume deferred output on an ordinary turn. Prove exactly one question with the shipped hooks installed. Invalidate on an unexpected third-party rewrite.

Both hosts currently recognize a fixed review-ID reply. This ticket itself required a Terminal handoff to record it. Its 15 approved scenario definitions describe target behavior. Native prototype trials support the event design. The production implementation, regression proofs and host qualification remain outstanding.

## Decisions

### Recorded Decisions

- Decision: Bind consent to the question the host presented.
- Choice: Prepare a bounded decision summary from the cleared inputs and store the exact approval turn to be presented. Allow different prepared phrasings. Only an exact, whole presentation with one decision question makes the pending request answerable. A subsequent assistant question invalidates it. Consume only a whole, unqualified affirmative in the next direct human reply after ordinary trimming, case folding and terminal punctuation handling. A requested change stays discussion and retires that request. Never use quoted assistant text as a reply.
- Alternative considered: Infer which question “go” answers from the free-form transcript, or require the user to echo the review identifier.
- Rejected because: Inference can assign permission to the wrong action. The fixed phrase binds an identifier but makes the builder copy internal bookkeeping.
- Evidence reference: [Claude Code hook reference](https://code.claude.com/docs/en/hooks) and [Codex hook reference](https://developers.openai.com/codex/hooks/). The local prototype exercised multiple prepared phrasings and an intervening question on both hosts.
- Retrieval date: 2026-12-06.
- Applicable version: Target local Codex CLI 0.173.0 and Claude Code 2.1.337 with the candidate Safeword bundle. The [native trial observations](native-trial.md) establish which events and fields were observed. Repeat both hosts against the packaged integration. If a supported installation omits final text, hold admission and explain that this host could not verify the question. Fix or update the installation before retrying. An earlier full-phrase prompt still uses the legacy rule.

#### PlanEvidenceRecordV1

```json
{"schema_version":1,"source_identity":"https://code.claude.com/docs/en/hooks","checked_version":"live reference 2026-12-06","source_version":"continuously published","target_version":"Safeword 2.0.1 local Claude Code adapter","supported_claim":"Stop and UserPromptSubmit distinguish assistant output from a submitted user turn.","license_identifier":"none_declared","attribution_notice":"none_declared","redistribution_limit":"none_declared","security_limit":"none_declared","privacy_limit":"none_declared","reuse_limit":"reference only"}
```

#### PlanEvidenceRecordV1

```json
{"schema_version":1,"source_identity":"https://developers.openai.com/codex/hooks/","checked_version":"live reference 2026-12-06","source_version":"continuously published","target_version":"Codex CLI 0.173.0","supported_claim":"Native hooks provide turn events and session identity for correlation.","license_identifier":"none_declared","attribution_notice":"none_declared","redistribution_limit":"none_declared","security_limit":"none_declared","privacy_limit":"none_declared","reuse_limit":"reference only"}
```

### Data applicability

**Human corrections.** Only a native user turn whose checkout and active ticket match can retire consent. File edits, restorations, tool output and assistant interpretation have no such authority. Explicit corrections or withdrawals supersede the grant. For other declarative human turns concerning the saved subject, conservatively suspend reuse rather than depending on a list of command verbs. Match scenario names, meaningful behavior terms and qualifications from the presented decision (including inflection variants), plus references back to that decision in a directly responding turn. A question such as “did I approve?”, quoted text and an ordinary status or navigation request leave consent intact. Unrelated discussion is silent. Treat an ambiguous statement about the approved behavior as a hold, even if that occasionally asks a builder to clarify a comment. An unchanged file restore cannot lift it. Present the current cleared set for fresh consent after a hold. Release requires zero missed withdrawals or corrections and zero grants after restoration across both native hosts on direct, indirect, and elliptical change requests, including “let’s allow two retries instead” and “actually make it offline-only”. Require ordinary status questions and agent-only restores to retain valid consent in every control. Any failed case blocks rollout. These cases bound the proof; they do not claim perfect natural-language recognition.

The following choices apply to the local scenario coordinator in Safeword 2.0.1, inspected 2026-12-06. The approved R1 and R2 examples, the existing scenario-handoff runtime and the planning-ledger decision linked below supply the comparison.

| Decision | Choice | Alternative considered | Rejected because |
| --- | --- | --- | --- |
| Decision authority | Keep scenario consent with the existing authenticated scenario writer. | Put a second copy in the planning ledger. | Its subject is a plan digest. Duplicate scenario authorities would require reconciliation before every admission. |
| Equivalent behavior | Compare typed decision inputs, including qualifications shown. | Key on the review ID or on a model's similarity judgment. | IDs rotate on unchanged inputs. Similar text can authorize a different scope. |
| Replacement chat | Transfer one generation under the ticket lock on verified presentation. | Accept an answer in any chat viewing the ticket. | A late reply could authorize a question the new owner changed. |
| Record compatibility | Isolate new-version records and cut over approval-capable bundles together. | Add optional fields to the legacy record in place. | The old reader interprets familiar fields without understanding retirement or generation. |


**Retry boundary.** Save and readback failures keep the same unanswered request and owner in a retryable state. The coordinator supplies a failure notice naming the original behavior and how to retry. Bind the next direct answer only if that precise notice was shown and no intervening turn displaced it. On retry first finish or verify the existing intent. Duplicate delivery for the same generation cannot append another acceptance. A different question or changed review inputs retire retry eligibility. Hooks consult the ticket's decision state and stay silent on ordinary turns when no pending request or earlier reusable consent needs evaluation.

**Authority and reconciliation.** The authenticated ticket-scoped record owns the ordered grant, suspension and supersession. The work log is its human-readable projection. Admission requires the latest authenticated grant, its matching projected entry and current clearance. Recover only exact before/after images from a signed recording intent. If neither matches, withhold admission and report the disagreement. A newly written work-log line alone grants nothing. Compliance: keep the bounded decision text, scope, qualifications and original review references in the local project's existing restricted state for its existing lifetime. Keep unrelated user text out of it. No new external transfer, reporting or retention requirement is introduced.

Data applicability: Extend the local ticket-scoped signed decision record. Give each prepared request a generation and store its owner, decision text, reviewed input identity and review provenance. Keep a single active owner per ticket under the existing ticket lock. Preparation alone grants nothing. Presenting the replacement request retires the former owner atomically. An older generation cannot write the ticket.

Keep the human decision distinct from current independent clearance. The decision identity includes exact scenario path and bytes, accepted scope, exclusions and the qualifications actually shown. Store these typed values or scoped snapshots alongside their digests so a difference can be explained. Exclude review IDs, timestamps and work-log bookkeeping from equivalence. Preserve original review IDs for audit. Every admission rechecks current clearance. A newer pending or rejecting review suspends admission. A current approval can reuse the latest verified human acceptance when its decision inputs match, including after the agent restores a discarded draft. A subsequent human correction or withdrawal retires previous consent even after byte-for-byte restoration. Record that supersession in ticket order under the same lock. If the intent or evidence is uncertain, hold planning and explain what the builder must decide.

Reuse the current durable recording intent, atomic rename and recovery path. Under the lock recheck owner, generation, input bytes and clearance before changing the ticket. Recover a partial write from the recorded before/after images. Verify the signed decision and ticket entry from disk before naming the accepted behavior or allowing planning. A write error says that saving failed. A readback error says that verification failed. Both preserve the ability to retry, and recovery must leave exactly one entry. Retain only decision-specific data in local project state and the existing ticket history. No transcript archive, external store, backfill or new telemetry.

Read legacy pending requests with their original exact phrase and owner. Legacy acceptance may carry forward only when each material input can be verified. Otherwise ask about the current cleared set. Use a distinct authenticated record version for new semantics. Roll back through a compatible reader or return to the legacy full-phrase flow with fresh consent. An old reader must never reinterpret a new or superseded decision as authorization. Check this before packaging either native bundle.

### Measurement applicability

Measurement applicability: skip: The product promises observable approval behavior and supplies no population or performance target.

## Design alignment

### Architecture applicability

The [scenario consent decision](../../architecture/scenario-consent-in-local-host-conversations.md) records the state owner, generation, activation boundary and reversal condition. Preserve the separate Cursor and OpenCode phase exits and verify them on the shared checkout.

Architecture applicability: Local host adapters share the scenario coordinator's ownership and persistence contract. The [planning-ledger decision](../../architecture/digest-bound-planning-decisions-in-the-shared-review-ledger.md) governs human approval of implementation plans. Adopt its digest binding and fail-closed compatibility rule while retaining the distinct scenario store already used before planning. Scenario approval opens planning only. The planning ledger remains the sole authority for approval of the resulting plan.

**Rollout and recovery.** Follow the linked scenario consent decision. Upgrade and drain both native bundles before publishing the checkout-wide activation manifest under the installation lock. Import legacy state lazily per ticket after publication. Blocking an unverifiable cutover keeps the legacy flow available. A duplicate grant, displaced question or stale admission pauses deployment. Test interruption on either side of manifest publication, concurrent first use of a ticket, previously presented legacy prompts, and rollback with old and new bundle versions.

“Optimize for the NTB without constraining the TBU” means the short answer works while the original review evidence remains inspectable. Prove this with the resumed-chat demo and a work-log inspection. “Structure enforces; instructions suggest” places admission in the shared authenticated coordinator. Prove it with the intervening-question, stale-reply and failed-readback cases.

## Known deviations

skip: The change is confined to the two local hosts and scenario approval. Existing plan acceptance and review remain separate authorities.

## Doc impact

Update the scenario-signoff guidance and host-facing examples to show a direct reply, what a retry looks like, and how the builder explicitly resumes an outstanding decision elsewhere. Preserve instructions for legacy pending prompts.

## Assessment triggers

Revisit the host binding if either installed host loses the final assistant text, user role, session identity or checkout correlation after resume. Keep that case ineligible for a short reply until native proof passes. Revisit the equivalence inputs if the reviewer begins returning material qualifications outside the captured decision summary.
