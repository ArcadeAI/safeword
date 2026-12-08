# Impl Plan: Approve reviewed scenarios in the existing chat

**Status:** planned
**Planned on:** 2026-12-06

## Approach

The local Codex and Claude Code adapters forward review completion, the final assistant message, and the next host-delivered user reply to the existing scenario-handoff coordinator. The coordinator owns the question, the current review check, the signed decision and the planning check. Accept typed replies in the owning chat. The host supplies the user role and chat identity. Proving who operated the keyboard is outside this ticket. Approval buttons are deferred.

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

Both hosts currently recognize a fixed review-ID reply. In the earlier 16-definition trial, the isolated Codex CLI saved approval only when the full reply reached the owning chat. The current revision has 19 definitions. In a separate coordinator fixture, “go”, “do it” and “approved” each left zero acceptances. The full reply recorded one. These are baseline results. Qualify the new behavior in actual Codex Desktop as well as the supported CLI and Claude Code paths. Record the Desktop build used. If it fails to deliver the required events, keep Desktop unqualified and surface the display failure. A CLI pass covers only CLI. In a clean project using the candidate bundle, answer one displayed question, verify one saved acceptance after reload, and attempt planning. Include a second-chat control: an unsolicited “go” there leaves the original question answerable. Use disposable projects and isolated, byte-verified candidate bundles.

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
{"schema_version":1,"source_identity":"https://code.claude.com/docs/en/hooks","checked_version":"live reference 2026-12-06","source_version":"continuously published","target_version":"Claude Code 2.1.337 with the candidate Safeword adapter","supported_claim":"Stop and UserPromptSubmit distinguish assistant output from a submitted user turn.","license_identifier":"none_declared","attribution_notice":"none_declared","redistribution_limit":"none_declared","security_limit":"none_declared","privacy_limit":"none_declared","reuse_limit":"reference only"}
```

#### PlanEvidenceRecordV1

```json
{"schema_version":1,"source_identity":"https://developers.openai.com/codex/hooks/","checked_version":"live reference 2026-12-06","source_version":"continuously published","target_version":"Codex CLI 0.173.0","supported_claim":"Native hooks provide turn events and session identity for correlation.","license_identifier":"none_declared","attribution_notice":"none_declared","redistribution_limit":"none_declared","security_limit":"none_declared","privacy_limit":"none_declared","reuse_limit":"reference only"}
```

### Showing and answering the question

Use the existing hook-to-assistant handoff on both hosts. When the owning chat collects current review clearance, the coordinator supplies the complete, prepared turn as hook context. The assistant displays it once as its final message. Only the subsequent native Stop observation of that whole message can make the question answerable. Hook output or an instruction to the assistant alone cannot establish what appeared. Resume preserves an already displayed question. Repeated status checks do not present it again.

| Last question and direct reply | What the builder sees and what Safeword records |
| --- | --- |
| “Use one retry locally and start planning?” → “Go.” | Confirm the local retry behavior once the acceptance is saved and verified. Planning opens. “Approved” and “do it” take the same path. |
| “Open the review report?” → “Go.” | Open the report. The earlier scenario decision stays pending. When the builder next requests planning or asks to see the decision, explain that the scenarios still need approval and show the current question once. |
| “Use one retry locally and start planning?” → “Approved, but make it two retries.” | Take up the requested change, retire the old question, and seek fresh review. The reply grants no approval. |

When the owning chat was given a prepared decision but displayed an edited copy or a quotation as its only question, a direct affirmative cannot authorize planning. In that case, the owning chat explains that approval was not saved and presents the current cleared decision once. A reply to a clearly different question follows that question's ordinary flow. A stale reply to a changed decision gets the material difference first, then the fresh question if review has cleared. A retired owner cannot take the question back through a late affirmative. If another hook displaces the recovery prompt again, stop automatic retries, report that this chat could not display a verifiable approval question, and leave planning pending. After the display problem is resolved, the builder can ask to see the pending decision in ordinary words. No identifier is required.

On each clean host, exercise the three exchanges above with the packaged hooks enabled. Capture the displayed turn, acceptance count and planning result. Displace the initial prompt and its single recovery attempt and check the transcript ends in an actionable notice with no repeated question. Check that the unrelated report opens immediately and that requesting planning later produces one fresh question.

**Who interprets the reply.** The shared coordinator classifies the actual host-delivered user turn locally, before the authoring agent acts. Use a deterministic matcher for whole utterances, with the outstanding question or saved subject as context. Compose ordinary affirmative forms, requests to show the pending decision, and explicit change or withdrawal directives with their subject. Account for negation, qualification, quotation and questions before taking an action. Examples are regression cases, not a required command vocabulary. The agent cannot nominate text or supply the classification. Calling a second model on each turn would add latency, cost and a second authority. No classifier can guarantee recognition of every paraphrase.

### Data applicability

**Ticket and subject.** Resolve the current checkout and host session to the existing active-ticket record written by the native ticket hooks. Read the signed decision for that ticket. A bare reference such as “make it two” resolves only against a currently presented choice in that chat. Otherwise use the named approved behavior and its reviewed values to identify a proposed alternative. A second chat cannot answer the first chat’s question. A plain status inquiry, quotation, or confirmation (“one retry is fine”) leaves the grant usable.

**Possible changes after approval.** A clear correction or withdrawal retires the grant before the agent acts. If a turn plausibly proposes an alternative to the saved behavior but its intent or reference is uncertain, keep the grant and suspend planning under the ticket lock. Record the subject, proposed alternative, owning chat and generation with that hold. Display one question naming both choices (“Keep one retry or change to two?”). Resume and duplicate delivery preserve the same unanswered question. “Keep one” lifts only that hold and rechecks clearance and inputs, reusing the original acceptance. “Make it two” retires the grant, routes the change to review and requires a fresh decision. An unrelated or unclear answer leaves the hold outstanding. Reopening or restoring files cannot clear it. Use the same signed state and write/readback boundary for hold and resolution. Preserve a digest of the triggering turn, without storing unrelated conversation.

**Planning already in progress.** Apply the scenario check from entry into Implementation Planning through the transition from Execution Planning to implementation, inclusive, on the participating host route. A hold preserves the planning phase and existing draft. Enforce the hold at the plan-file write and forward phase-transition boundaries. Recheck under the ticket lock as each such mutation commits. An independent review can run and finish normally, and the planning ledger can record its own decision about the reviewed bytes. A result from either remains inspectable while the ticket stays in its current phase. If an approve-plan operation also advances the ticket, apply the hold only to the transition. Preserve the existing command’s atomicity and decision provenance. Reads, unrelated work and resolving the scenario question remain available. Retirement blocks the same operations and permits return to scenario definition/review. Keeping the original choice releases only its hold. A newly approved change may resume planning after current plan evidence is rechecked. The planning ledger still decides plan approval independently. Stop watching for planning corrections after successful entry into implementation; later scope changes use the existing return-to-planning path, which checks the current scenarios again.

Start the hold, correction and withdrawal proof with an actual admitted planning ticket and a saved plan draft. Attempt a write, finish an in-flight independent review, and try the forward transition after restart. Verify the independent result is available while the draft and ticket phase remain unchanged. “Keep one” resumes from the saved draft with the original grant. After withdrawal, restoring the files cannot authorize the same actions.

The following choices apply to the local scenario coordinator in Safeword 2.0.1, inspected 2026-12-06. The approved R1 and R2 examples, the existing scenario-handoff runtime and the planning-ledger decision linked below supply the comparison.

| Decision | Choice | Alternative considered | Rejected because |
| --- | --- | --- | --- |
| Decision authority | Keep scenario consent with the existing authenticated scenario writer. | Put a second copy in the planning ledger. | Its subject is a plan digest. Duplicate scenario authorities would require reconciliation before every admission. |
| Equivalent behavior | Compare typed decision inputs, including qualifications shown. | Key on the review ID or on a model's similarity judgment. | IDs rotate on unchanged inputs. Similar text can authorize a different scope. |
| Replacement chat | Only the coordinator can arm a takeover after the replacement host delivers a user turn explicitly asking to see the pending decision for this ticket and checkout. Accept an ordinary-language request. An ambiguous request needs clarification. Bind the request to that chat and the current generation. Transfer ownership under the ticket lock when that chat displays the prepared question. | Let an agent, a status poll or session startup present a replacement on its own. | An unsolicited presentation would revoke the original chat's authority. Verify that displaying a copy without a user request transfers nothing and that the original chat can still approve. |
| Record compatibility | Isolate new-version records and cut over approval-capable bundles together. | Add optional fields to the legacy record in place. | The old reader interprets familiar fields without understanding retirement or generation. |


**Presentation failure.** A displayed question becomes answerable only when the coordinator durably records its presentation. Under the same ticket lock, compare the expected generation and owner before publishing the new owner and generation together. If a write fails, reread the signed state: the last committed owner remains authoritative. If ownership cannot be verified, withhold acceptance. Tell the affected chat the displayed question could not be activated and offer to show it again. Retry by rereading the current decision, then preparing and displaying a fresh question only if it is still outstanding. If the original owner's reply commits first, show the saved acceptance in the replacement chat. If transfer commits first, the original reply grants nothing. Test both orderings and failures immediately before and after publication, including restart before the notice can be shown. On the next reply or explicit recovery request report the verified outcome before requesting further input.

**Retry boundary.** Save and readback failures during acceptance keep the same unanswered request and owner in a retryable state. The coordinator supplies a failure notice naming the original behavior and how to retry. Bind the next direct answer only if that precise notice was shown and no intervening turn displaced it. On retry first finish or verify the existing intent. Duplicate delivery for the same generation cannot append another acceptance. A different question or changed review inputs retire retry eligibility. Hooks consult the ticket's decision state and stay silent on ordinary turns when no pending request or earlier reusable consent needs evaluation.

**Authority and reconciliation.** The authenticated ticket-scoped record owns the ordered grant, suspension and supersession. The work log is its human-readable projection. Admission requires the latest authenticated grant, its matching projected entry and current clearance. Recover only exact before/after images from a signed recording intent. If neither matches, withhold admission and report the disagreement. A newly written work-log line alone grants nothing. Compliance: keep the bounded decision text, scope, qualifications and original review references in the local project's existing restricted state for its existing lifetime. Keep unrelated user text out of it. No new external transfer, reporting or retention requirement is introduced.

Data applicability: Store the new ticket-scoped signed record in a distinct versioned namespace. Give each prepared request a generation and store its owner, decision text, reviewed input identity and review provenance. Keep a single active owner per ticket under the existing ticket lock. Preparation alone grants nothing. Presenting the replacement request retires the former owner atomically. An older generation cannot write the ticket.

Keep the human decision distinct from current independent clearance. The decision identity includes exact scenario path and bytes, accepted scope, exclusions and the qualifications actually shown. Store these typed values or scoped snapshots alongside their digests so a difference can be explained. Exclude review IDs, timestamps and work-log bookkeeping from equivalence. Preserve original review IDs for audit. Every admission rechecks current clearance. A newer pending or rejecting review suspends admission. A current approval can reuse the latest verified human acceptance when its decision inputs match, including after the agent restores a discarded draft. A subsequent human correction or withdrawal retires previous consent even after byte-for-byte restoration. Record that supersession in ticket order under the same lock. If the intent or evidence is uncertain, hold planning and explain what the builder must decide.

Reuse the current durable recording intent, atomic rename and recovery path. Under the lock recheck owner, generation, input bytes and clearance before changing the ticket. Recover a partial write from the recorded before/after images. Verify the signed decision and ticket entry from disk before naming the accepted behavior or allowing planning. A write error says that saving failed. A readback error says that verification failed. Both preserve the ability to retry, and recovery must leave exactly one entry. Retain only decision-specific data in local project state and the existing ticket history. No transcript archive, external store, backfill or new telemetry.

Read legacy pending requests with their original exact phrase and owner. Legacy acceptance may carry forward only when each material input can be verified. Otherwise ask about the current cleared set. Use a distinct authenticated record version. For rollback to the legacy bundles, the installer drains both hosts and archives the v2 evidence under the installation lock. Before returning control to either old reader, it moves the entire legacy handoff directory, including pending prompts and previously imported grants, out of the old reader’s lookup path with a same-filesystem atomic rename. Keep the historical ticket entries. Verify the old lookup is empty before publishing the legacy cutover. An interrupted rollback keeps old readers stopped and resumes the same cleanup. Fresh legacy signoff is required. On both hosts prove that an imported grant withdrawn under v2 remains unusable after rollback, including interruption immediately before and after the rename.

### Measurement applicability

Measurement applicability: skip: The product promises observable approval behavior and supplies no population or performance target.

## Design alignment

### Architecture applicability

The [scenario consent decision](../../architecture/scenario-consent-in-local-host-conversations.md) records the state owner, generation, activation boundary and reversal condition. The shared pre-tool phase gate explicitly skips ScenarioAcceptanceCheck for Cursor and OpenCode. Their shipped phase exits use the existing review evidence independently of the Codex/Claude scenario store. See the runtime exclusion in packages/cli/templates/hooks/pre-tool-quality.ts and its two host controls in packages/cli/tests/review/scenario-handoff.test.ts. Neither exit imports or writes a scenario grant. Their ordinary presence therefore permits activation; migration, withdrawal and rollback touch only the participant store, leaving those review-based exits intact. An independently configured legacy writer that actually uses that store still prevents activation until drained.

Architecture applicability: Local host adapters share the scenario coordinator's ownership and persistence contract. The [planning-ledger decision](../../architecture/digest-bound-planning-decisions-in-the-shared-review-ledger.md) governs human approval of implementation plans. Adopt its digest binding and fail-closed compatibility rule while retaining the distinct scenario store already used before planning. Scenario approval opens planning only. The planning ledger remains the sole authority for approval of the resulting plan.

**Rollout and recovery.** The Safeword CLI installer is an affected implementation surface. The [delivery ticket](../YCFFNC-migrate-planning-guidance-without-disrupting-features/ticket.md) owns cross-host deployment compatibility for the planning contracts. At main commit `2552e9bf4` it is still in Implementation Planning. The [existing restart check](../../architecture/restart-bound-codex-plugin-activation.md) covers Codex app-server identity only. A common two-host switch is proposed, not an available prerequisite.

This scenario ticket owns implementing the scenario cutover in the existing installer/reconciler: reuse its Codex process identity check, extend its inventory to standalone Codex, Claude Code and in-flight hook children, and implement the versioned publication, per-ticket import and atomic legacy-directory cleanup described above. This ticket also owns real-host qualification for scenario consent; YCFFNC has no new deliverable. Until the installer proves both hosts are capable and drained, keep legacy active across the checkout. A configured Desktop without verifiable lifecycle delivery also prevents activation. Report the failed host check and keep the existing signoff usable while the installation is repaired.

For upgrade and rollback, the reconciler records the old Codex app-server, standalone CLI, Claude Code and hook process identities before replacing bundles. It verifies their exit by PID and start time, fresh SessionStart evidence for the selected bundle on each host, and one final inventory check under the installation lock. A restarted or resumed host must report the selected identity. Unknown writers or unmanaged launch paths keep the switch pending. Bundle files alone cannot establish activation. See the [scenario consent decision](../../architecture/scenario-consent-in-local-host-conversations.md) for these bounds. Publish the manifest atomically. Import legacy state per ticket after publication. Test a still-live old host, a resumed chat, interrupted publication, concurrent import, and withdrawal followed by rollback. A duplicate grant, displaced question or stale admission pauses deployment.

“Optimize for the NTB without constraining the TBU” means the short answer works while the original review evidence remains inspectable. Prove this with the resumed-chat demo and a work-log inspection. “Structure enforces; instructions suggest” places admission in the shared authenticated coordinator. Prove it with the intervening-question, stale-reply and failed-readback cases.

## Known deviations

skip: The change is confined to the two local hosts and scenario approval. Existing plan acceptance and review remain separate authorities.

## Doc impact

Update the scenario-signoff guidance and host-facing examples to show a direct reply, what a retry looks like, and how the builder explicitly resumes an outstanding decision elsewhere. Preserve instructions for legacy pending prompts.

## Assessment triggers

Revisit the host binding if either installed host loses the final assistant text, user role, session identity or checkout correlation after resume. Keep that case ineligible for a short reply until native proof passes. Revisit the equivalence inputs if the reviewer begins returning material qualifications outside the captured decision summary.
