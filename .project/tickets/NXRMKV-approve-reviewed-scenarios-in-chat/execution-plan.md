# Execution Plan: Approve reviewed scenarios in the existing chat

**Status:** planned
**Prepared on:** 2026-12-08

## Pull-request slicing

**Decision:** one pull request

**Rationale:** A short reply is safe only when presentation, durable recording, revocation and planning admission agree. Deliver the shared coordinator, both host adapters and compatible installation as one independently verifiable change. Build and test the pieces in the order below. Keep the legacy protocol active until the reviewed activation conditions hold.

## PR 1 — Accept the reviewed decision in the conversation that asked

- **Purpose:** A builder using local Codex or Claude Code can answer the reviewed question, recover after a failed save and invalidate an earlier decision.
- **Boundary:** Scenario approval, the shared decision writer, its two local host adapters, installation compatibility, affected guidance and tests. Preserve independent review, opt-outs, authorized skips and the other host routes. An outstanding clarification pauses the entire plan approval and advance operation.
- **Prerequisites:** None from another PR. The scenario decision is recorded and the current Implementation Plan has independent approval. The project recorded design approval as not required.
- **Proof:** Exercise both installed hosts, ticket state on disk, and actual phase admission. Matrix tests cover uncommon storage, version and review states. A parser-only pass is insufficient.
- **Completion signal:** The approved examples pass against the candidate; either capable local host records exactly one verified grant after an eligible reply, and unrelated replies or superseded grants cannot start planning. Existing install and rollback paths pass on the same revision.
- **Relies on an unmerged successor:** no

### Tasks and tests

**Fixture order.** Run step 1 against the legacy release to capture the behavioral RED before a production edit. Next, implement the public activation path in the first part of step 7 and its installer tests before running the candidate cases in steps 2–6. Finish step 7's interrupted-upgrade and rollback matrix after those cases pass. In each clean native project, the runner stages both candidate bundles, drains earlier writers, invokes the operator-facing install/reconcile command, reads its result, then launches the real CLIs against that project. Never seed the manifest or provide a test-only switch. In a fresh control project launch ordinary hooks first and assert that they cannot activate. Both the representative positive and the intervening-question negative run through public activation on every final qualification.

**Test locations and commands.** Each Proof ID below resolves to the exact argv and working directory in Proof specifications. Add the root bindings in `steps/approve-reviewed-scenarios-in-chat.steps.ts` for the existing feature. Implement the complete native matrix in `scripts/qualify-scenario-signoff.ts`; the enumerated host cases in steps 1–8 are its required inventory for each host. A missing case, expected role, count, transcript or admission result fails the command. In addition to both CLIs, qualify actual Codex Desktop in a disposable project using the candidate. Capture Desktop build, displayed question, direct reply, one durable grant after reload and planning admission. An unsolicited “go” in a second chat must leave the original request answerable. Capture the native transcript and admission result in the same qualification inventory; a missing Desktop observation leaves native-signoff incomplete. Use isolated profiles, with no dependency on Soulless or a shared modified plugin. The native runner opens a fresh nonce-named checkout at the candidate commit and waits for an operator-driven Desktop trial in a dedicated macOS login with its own candidate installation. The operator opens that checkout in the installed app, presents the reviewed retry question, opens the second chat for the unrelated reply, then resumes the first and answers. The runner verifies the live app bundle ID and build, post-launch candidate hook identity, checkout, both native session IDs and new user/assistant turns in the Desktop session logs. Correlate them with the nonce-bearing ticket, recording times, bundle digests, actual admission and exactly one acceptance read from disk. Require the transcript to match what the operator saw. Reject earlier files, standalone CLI sessions, missing user observation or mismatched identity. The operator drives only the GUI; no pasted or historical evidence can satisfy the command.

| Step | Edit, run, then repeat on GREEN | Required observation |
| --- | --- | --- |
| 1–2 | Add the paired cases to native-signoff and the presentation bindings to scenario-feature; run both Proof IDs. | Legacy fails the direct-answer positive. Candidate allows the exact presented question once and refuses every altered, superseded or quoted question. |
| 3 | Add the two-session and legacy cases to native-signoff; bind the feature examples and run native-signoff and scenario-feature. | The retired owner and wrong legacy ID add zero; the new owner or matching legacy reply adds one. |
| 4 | Extend the real-file fault fixtures in scenario-store; add the matching transcript assertions in native-signoff and run both. | RED lacks distinct recoverable outcomes; GREEN verifies exactly one durable grant after retry and blocks planning while unverified. |
| 5 | Extend scenario-store and the root feature bindings for the review-state and changed-subject matrix. Add broader-scope explanation on both hosts in native-signoff. Run all three commands. | An unchanged restored subject can proceed only on current clearance; the broader subject requires a visible explanation and fresh approval. |
| 6 | Add the native post-acceptance withdrawal and restore cases to native-signoff, and the matched file-history controls in scenario-store. Run both commands. | Previous consent cannot reopen planning after any native correction; the agent-only control retains its grant. |
| 7 | Create `packages/cli/tests/integration/scenario-signoff-upgrade.test.ts` and run scenario-upgrade. Rerun native-signoff on publicly activated projects. | RED has no compatible activation; GREEN survives interrupted publication and ticket import, preserves bypasses and requires fresh consent after rollback. |
| 8 | Regenerate and install the candidate surfaces, then rerun native-signoff with the packaged guidance. | The builder sees one actionable question and accurate recovery instructions for both hosts. |

1. Establish RED on isolated fixtures for the two real hosts first. Build the candidate bundles, prepare a genuinely reviewed disposable ticket, and run the native CLI conversations with all normal hooks enabled. Start with “Only the prepared question can receive a decision” paired with “Approve the corrected behavior in the same chat”. The current release should fail to accept a direct “yes” to the exact question. Confirm the unaltered positive and intervening-question negative differ in persisted count and actual planning admission. Capture which hook supplied the displayed text, the submitter's role, host version and checkout. Reuse the prior trial's conversation cases and the repository's scenario-handoff fixtures. Build the planned native runner named below as the reusable entry point for both packaged hosts. It must fail on missing coverage, unsupported versions or unavailable hosts rather than report a pass.
2. Complete R1 presentation and ownership. In the shared coordinator prepare one bounded summary of behavior, limitations and planning consequence, sign it with ticket, session, generation and reviewed subject, then arm only on verified display. Wire the existing Stop and UserPromptSubmit adapters and defer formatting/retro output on the owned turn. RED controls cover edited and quoted presentations, a second question, conditional or interrogative answers, assistant quotations, another ticket/chat and absent final text. GREEN accepts direct, unqualified affirmatives, including “approved” and “do it”, from the owning host’s user-input channel. Check one acceptance for duplicate delivery and zero for a conditional reply. Run all three prepared phrasings after resume. Assert exactly one question after review and one confirmation naming the saved behavior. Missing display evidence must explain why planning waits. For “Open the report?” followed by “go”, verify the report opens, approval stays pending, and the next planning request displays one fresh question. After an edited approval prompt, displace its single recovery attempt too: expect a recovery notice, zero acceptances and no further automatic prompt.
3. Exercise on-demand replacement in two native sessions. An idle second chat leaves ownership unchanged. On its verified presentation, transfer ownership under the ticket lock and reject the old generation’s late reply. Assert one actual entry after the new chat answers, including duplicate delivery. For legacy pending prompts, create them with the prior installed writer before upgrading; replay matching and nonmatching full phrases from the original session on both hosts. Only the matching case can add one entry. A short reply to an unowned legacy prompt grants nothing.
4. Drive RED for failed save and failed readback separately against a real temporary store. Restart between intent, ticket write and verification, inspect the signed record and work log independently, then attempt planning. Extend the existing recovery code so the exact retry notice preserves the unanswered generation, and a different question displaces it. Prove retry after both faults succeeds once, including the already-written entry case. If the ticket projection disagrees with the authenticated intent, hold admission. Both host transcripts must distinguish saving from verification failure and confirm the behavior only after successful readback.
5. Cover R2 equivalence and review currency through the real coordinator and phase gate. Vary scenario path/bytes, scope, exclusions, and shown qualifications one at a time. Re-review identical restored inputs under a fresh ID and reuse the original grant. Test a missing or unverifiable prior record, changed retry example, offline limitation, removed exclusion and broader hosted scope. A stale reply records zero. Show the concrete change or uncertainty before asking again on each host. A pending review blocks without a question; a rejection shows its actual finding. Preserve original review references and keep decision text bounded to this subject.
6. Drive the R2 cases through both native host adapters and the real planning boundaries. Start from an approved one-retry ticket already in planning, with a saved draft and an independent review in flight. “One retry is fine” leaves planning open. “Maybe two retries?” preserves the original acceptance, pauses draft writes and approve-plan, and asks “Keep one retry or change to two?” once across resume. Verify the independent review can finish, and inspect the plan approval ledger and ticket phase after an attempted approval: neither changes. Race clarification against approval at commit and require the winning order to explain both records. “Keep one” resumes the draft without another scenario decision or replay of the blocked plan approval. “Make it two” or explicit withdrawal from a ticket-bound chat retires consent; restoring the files and restarting still require current review and fresh signoff. Compare with an agent-only restoration and an unrelated status request. Bind all three new scenario definitions, including both resolution rows, in scenario-feature. Exercise draft writes and forward transitions in both planning phases and stop watching on entry to implementation.
7. Implement and prove the installation boundary before enabling the feature. Exercise the operator-initiated reconciler in disposable checkouts with old/new bundle pairs, unknown capability or active older writers. Verify legacy remains available until both writers are drained and capable; ordinary hooks cannot activate. Interrupt immediately before/after atomic manifest publication under the installation lock. Reopen and import a still-current legacy request or verifiable grant once under concurrent first use of the same ticket. Attempt downgrade with one held ticket in Implementation Planning and another with withdrawn consent in Execution Planning. The installer lists both and keeps v2 active. Clear only one and retry after interruption: the other still blocks. Verify each blocked operation on disk. After both tickets clear or return to scenario definition, drain again, archive v2, clear legacy answerability and require fresh consent. Inspect all configured writers including hook children; a surviving identity or missing lifecycle proof keeps legacy active at upgrade. Check Cursor, OpenCode, project opt-out and explicit skip using their existing phase-exit controls on that checkout. Pause on a duplicate, displaced question or stale admission. Keep isolated sessions and test records out of user projects.
8. Update the scenario signoff guidance and examples for both hosts: short direct answer, failed-save retry, explicit replacement and the old full phrase for a legacy prompt. Exercise the published instructions in the native conversations. Regenerate catalogue before both bundled runtimes and lifecycle fixtures last using `scripts/dev bun packages/cli/scripts/check-generated-surfaces.ts --fix`. Sync and check the installed mirrors. Refactor only after the corresponding behavioral slice is green. Retain the existing lock, writer and adapter helpers wherever their behavior suffices. Record RED/GREEN/REFACTOR evidence beside each named scenario.
9. Run the proof specifications below from a clean candidate revision. Run the repository suite (`scripts/dev bun run test`), configured root acceptance (`scripts/dev bun run test:bdd:acceptance`), lint and generated-surface checks. Report failing or unfinished cases explicitly. Native qualification records the exact bundle/CLI versions, transcript, actual ticket count and planning outcome for each case; a missing host is an outstanding obligation. Complete Safeword verification and audit before proposing merge.

## Obligation ownership

| Accepted obligation | Owning PRs |
| --- | --- |
| R1 direct reply to one displayed question; resume, intervening question, conditional or agent reply, legacy phrase, replacement, save failure and retry | PR 1 |
| R2 exact subject reuse, review currency, broader or changed scope, missing evidence and human supersession | PR 1 |
| Authenticated local records, privacy, atomicity and readable failure/confirmation | PR 1 |
| Compatible activation, coexistence, migration, rollback, existing bypasses and preserved independent review | PR 1 |
| Real Codex and Claude Code entry points, root feature steps, documentation, regenerated bundles and current verification | PR 1 |

## Deferred scope ownership

- skip: none of the accepted obligations are deferred. Cursor and OpenCode's own in-chat feature development, cloud support and release of PR 9101 are outside this ticket.

## Decision accounting

- Bind consent to the question the host presented.: unchanged
- Decision authority: unchanged
- Equivalent behavior: unchanged
- Replacement chat: unchanged
- Record compatibility: unchanged

The root feature runs with its root step definitions. The native runner and lifecycle cases below are deliverables of PR 1. Keep host simulations separate from the installed-host evidence. Missing local prerequisites fail qualification.

## Proof specifications

| Proof ID | Method | Scope | Boundary exercised | Qualifies as | Currency | Invocation |
| --- | --- | --- | --- | --- | --- | --- |
| scenario-feature | command | integration | Approved root feature with actual ticket records and planning admission | real_boundary | current_required | {"type":"command","cwd":".","argv":["scripts/dev","node","--import","tsx","node_modules/.bin/cucumber-js","features/approve-reviewed-scenarios-in-chat.feature"]} |
| scenario-store | command | integration | Real ticket store, restart, fault recovery, signed state and phase admission | real_boundary | current_required | {"type":"command","cwd":"packages/cli","argv":["../../scripts/dev","bun","run","test","tests/review/scenario-handoff.test.ts"]} |
| native-signoff | command | E2E | Installed Codex and Claude Code with real turns, resumptions, production hooks, ticket records and admission | real_boundary | current_required | {"type":"command","cwd":".","argv":["scripts/dev","bun","scripts/qualify-scenario-signoff.ts"]} |
| scenario-upgrade | command | integration | Public installer, live bundle capability decision, atomic activation and rollback in disposable projects | real_boundary | current_required | {"type":"command","cwd":"packages/cli","argv":["../../scripts/dev","bun","run","test","tests/integration/scenario-signoff-upgrade.test.ts"]} |

## Delivery checklist

<!-- safeword:delivery-checklist:v1 -->

| ID | Category | Obligation | Owner | Required proof | Disposition | Evidence class | Revision | Evidence, reason, or dependency |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| outcome-scope | outcome and scope | All approved scenarios and example rows exercise their planning outcome | contributor | scenario-feature | open | missing | | |
| resolved-decisions | resolved decisions | Exact subject reuse, suspension, verified storage and supersession | contributor | scenario-store | open | missing | | |
| pr-decomposition | dependency and pull-request decomposition | One candidate bundle pair independently supports the full workflow | contributor | native-signoff | open | missing | | |
| testing | testing | Actual host sessions, visible behavior and real admissions on both hosts | contributor | native-signoff | open | missing | | |
| data-compatibility | data and compatibility | Import and retire eligible legacy state once | contributor | scenario-upgrade | open | missing | | |
| monitoring | monitoring and failure signals | Distinct write/readback failures and verified confirmation in chat | contributor | native-signoff | open | missing | | |
| security-privacy | security and privacy | Enforce native owner, generation and retirement; inspect bounded stored decision fields | contributor | scenario-store | open | missing | | |
| rollout-rollback | rollout and rollback | Quiescence, atomic activation, safe reversal and existing bypass controls | contributor | scenario-upgrade | open | missing | | |
| documentation | documentation | Follow the packaged prompt, recovery and legacy instructions in each host | contributor | native-signoff | open | missing | | |
| ownership-dependencies | ownership and human dependencies | Replacement session takes over only on demand under real host ownership | contributor | native-signoff | open | missing | | |
| completion-evidence | completion evidence | Record candidate versions, actual grant counts, admission results and host transcripts | contributor | native-signoff | open | missing | | |
