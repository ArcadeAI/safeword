# Execution Plan: Reduce duplicated maintenance and agent drift

This file preserves earlier execution slices. Its release numbers and scenario counts identify those checkpoints. Use the [current ticket](ticket.md#current-opencode-target-and-acceptance-scope) for today’s target and acceptance population.

## Current-main architecture review qualification

Main’s `da2778353` retired the cross-model requirement and the
author-model capture hook. For current qualification, this supersedes every
earlier `Q-author-origin`, `architecture-author-origin`, and
`crossModelReview` requirement in this plan. Earlier observations retain
their original scope.

Prove through the installed Stop hook that an authenticated current reduced
review satisfies the opt-in architecture gate. Prove that stale and
unapproved receipts are refused. Keep the separate native Stop, configured
settings, continuation-limit, and lifecycle requirements. Keep the isolated
wiring grader’s own model-pair check. The headless runner retains the
three named receipt cases in `architecture-receipt-controls.json`; this is
source-level evidence for the receipt gate.

The two normal headless propagation reviews retain their full union of
work targets and contexts. Review shared Codex source in the code role.
Review headless propagation orchestration with the raw A/B deltas in the
second role. This split applies only to headless propagation. Both roles
must fit the existing packet limit, receive exact current approvals, and
pass the existing receipt checks before any native action.

## OpenCode 2.4.1 execution amendment — 2026-11-23

Scenario review `95620ecc-325b-4226-91a7-e8357c983aa7` and approach review
`a436b50a-3a54-463b-93d7-684f049f28d9` passed. Canonical `approve-plan`
advanced to Execution Planning with human approval unnecessary. This sequence
supersedes the prior OpenCode 2.2.6 execution target within the existing PR
slices. Cursor IDE execution remains with XHMWSC.

1. **PR 1 target prerequisite.** Update the sole production OpenCode pin in
   `packages/cli/src/lifecycle/host-releases.json` to `@opencode/cli` 2.4.1.
   Update the independent expected CLI/TUI rows in
   `packages/cli/tests/fixtures/host-contract/targets.json` independently of the
   registry, then reconcile active case IDs and runner/test fixtures with the
   six approved Gherkin cells. Retire superseded selectors and fallback paths
   and refresh affected current-target documentation. Run `current-target-retirement` and
   `scripts/dev bun run test tests/host-contract/opencode-population.test.ts`.
   The pre-change selectors must fail with a stale or missing target assertion
   after valid setup. GREEN requires both 2.4.1 runtime identities, rejection of
   stale, missing, foreign or duplicate rows, and the same required coverage
   for the other hosts. Preserve SDK `@opencode/plugin` 2.0.32, Effect 4.0.1
   and the existing dependency graph and lockfile.
2. **PR 2 first native gate.** The branch owner prepares fresh owned CLI and
   TUI profiles with an immutable installed V2 candidate and binds
   `SAFEWORD_OPENCODE_TEST_CONFIG` to that fixture. Use the [recorded release
   identity](ticket.md#host-evidence-boundaries) to check the actual executable
   version and digest before launch. In the existing `native-opencode` runner,
   order both 2.4.1 `catalogue-helper` cases before any guard case and require
   both to pass before running the rest of the exact population. Cover the
   ordering and refusal to proceed after a failed catalogue case in
   `opencode-population.test.ts` and rerun it in PR 2; a guard invoked before both catalogue passes fails. Run
   `scripts/dev bun packages/cli/scripts/run-host-contract-proof.ts --proof native-opencode --require-targets`.
   Each real runtime must discover the installed canonical catalogue and
   invoke the bundled guide/helper from that package via its existing actor.
   After valid setup, `NATIVE_OPENCODE_V2_CATALOGUE_MISSING` or
   `NATIVE_HELPER_ORIGIN_MISMATCH` is a native failure. An unavailable fixture,
   executable or trust prerequisite exits 3 and cannot establish RED. Record
   each exact observation and failure separately. A required compatibility
   failure under the fixed adapter returns to affected planning.
3. **PR 2 effects, then PR 3 and PR 4 qualification.** After both catalogue
   cases pass, finish the same native population with independent CLI and
   TUI allowed writes producing the expected bytes and denied writes
   preserving the original bytes. Require the existing registration,
   command, coexistence and worker fresh-context/forbidden-action cases.
   Next rerun `headless-propagation` on the exact five-lane fixture map.
   Use the existing retained OpenCode design setting grader for all six
   option combinations per runtime. Enabled must yield the observed
   `approve-plan` denial and unchanged file. Disabled must allow the expected
   write. Bind options, callback and file effect to the same installed
   revision within each lane. OpenCode Stop and its dependent settings remain
   unmet. PR 4 runs `headless-qualification` on the final bytes with both
   OpenCode lanes and all accepted non-IDE cases. Admission requires the
   existing trusted release proof and separate matching native activation
   with exact executable, runtime, delivery, package, project/profile,
   enrollment epoch, configuration, trust and protocol/capability bindings.
   Preserve normal enrollment and trust, the exact staged Codex review pairs,
   and the separate normal Codex trust proof. Preserve prior reviews,
   receipts and the [five-lane diagnostic](evidence/headless-propagation-diagnostic-20261123.json)
   at their original identities. The diagnostic stays admission-ineligible.
4. **PR 4 simulated public status.** Run the existing
   `tests/host-contract/admission.test.ts` case
   “preserves selected package facts and gives recovery when the observed host is unlisted”
   through the `admission` proof. Extend its pinned 2.4.1 control to assert
   missing qualification and the absence of update-Safeword guidance.
   Both probes use the same selected contracted package and the real public
   `status --json --no-input --offline --agents=opencode` path, with only
   the external executable's `--version` response simulated. Both return
   action_required/exit 2 with the truthful selected package facts and
   protection unproved. The synthetic unlisted `2.999.0` response must add
   update-Safeword-to-a-validated-release and restart recovery. The paired
   pinned response reports the missing qualification. Preserve stale-proof,
   admission and historical-package controls. This case proves public status.

## Current closeout scope — headless

[XHMWSC](../XHMWSC-qualify-cursor-ide-on-isolated-desktop/ticket.md) owns both live Cursor IDE deliveries, Cursor IDE exhausted-cap proof and the combined seven-delivery run. Every IDE-dependent clause below transfers with those proofs. Keep those claims unavailable. Cursor CLI, other headless checks, shared admission and lifecycle source work, and final headless verification remain here. The exact previous Cursor source checkpoint is in `eaca26a3a`.

The completed Claude continuation slice and its exact proof remain in the [previous execution plan](evidence/current-cursor-retained-continuation-20261121-plan-before.md); its native qualification and full propagation remain open.

Record the fresh exported TMPDIR alongside each RED and GREEN log.

## Unattended headless propagation amendment — 2026-11-22

1. Review the Implementation Plan amendment and this sequence through the
   normal independent gates. Preserve the reviewed five-delivery runner and
   prior native attempts as evidence.
2. Add `tests/host-contract/headless-propagation-staging.test.ts`. Use the
   retained native runner seam with an owned disposable fixture, three
   generated revisions, and actual staged review validators. Substitute
   only the external reviewer and native host process/inventory. From
   `packages/cli`, run
   `../../scripts/dev bun run test tests/host-contract/headless-propagation-staging.test.ts`
   for RED and GREEN. RED exits 1 with
   `HOST_CONTRACT_PROOF_UNAVAILABLE: exact prepared fixture requires native hook trust`
   from the pre-change readiness path despite valid staged approval.
   GREEN exits 0 only after the positive proves selected-stage execution
   with all five enabled bindings per revision and the negative controls
   prove missing approval, an unequal middle revision, installed-tree drift,
   and a disabled native hook in the middle revision each refuse before any
   model invocation at that revision. Require the corresponding approval,
   revision and tree error in the first three cases, and the existing binding
   validator's `isolated workflow: disabled event` error with zero middle-revision
   model calls in the disabled-hook case.
3. Reuse the approved staged behavior path for the Codex actor only. Prepare
   all three revisions before execution; authenticate two bounded approvals for
   each adjacent pair. Require the same policy-stage package and source
   identity in both pairs before starting either transition. Observe the same
   installation and five enabled
   native bindings at each revision. Preserve normal-mode trust, existing
   timeouts and public full-population refusal. Require separate evidence for
   baseline, shared policy, settings, continuation, stale refusal and repair
   across all five actual headless deliveries.
   Prepare from the repository root using
   `scripts/dev bun packages/cli/scripts/run-host-contract-proof.ts --proof headless-propagation --require-targets --prepare`.
   The preparation mode writes the frozen stages and review inputs and exits
   without starting native actors. For each pair the branch owner runs
   `scripts/dev bun "$coordinator" review run quality-review --cwd "$pair_project" --json --agent-handoff --context "${context[@]}" -- "${targets[@]}"`
   twice using the prepared pair's coordinator and exact emitted role lists:
   code targets with common stage inventories, generation inputs, delta index
   and manifest as context; raw owner delta targets with that same context
   plus the existing caller contexts. Collect both current approved job IDs;
   bind them to their pair and role in the reviewed descriptor. Once both
   review pairs are approved, set
   `SAFEWORD_CODEX_PROPAGATION_PLAN` to the owned reviewed descriptor and run
   the existing `headless-propagation` command with the same fixture map.
   Require exit 0, all five exact observations, the same installation
   identities, an actual stale refusal followed by repair, and a diagnostic
   result with `admission_eligible: false`.
4. Run the independent native trust and invalidation proof normally in an owned
   profile. Stage both byte-exact packages before scheduling the operator
   session. Reruns with identical inputs reuse the prepared artifacts. Capture
   each required refusal and trust transition from the real host, and finish
   with actual callbacks. Keep these observations separate from the unattended
   behavior result. Bring any required operator review to the user only after
   the unattended work and preparation are ready.
   Run the exact existing `codex-normal-trust-invalidation` command in
   step 6 of Retained Codex behavior and rollout sequence, using the
   normal owned fixture. Exit 0 requires both observed untrusted-to-trusted
   transitions and bound callbacks.
5. For the historical ordinary-request proof, recover its exact pre-fix
   source and frozen proof inputs in a disposable checkout. The branch
   owner runs `headless-historical-red` there against the original scenario
   ledger. If no authenticated receipt exists, obtain an executable-RED
   review of the actual failing command there, then rerun the gate. Keep
   this item open when inputs or authority are absent.

## Completed source slice — retained Codex continuation

The completed Codex source sequence and exact proof remain in the [previous execution plan](evidence/current-claude-retained-continuation-20261121-plan-before.md); its registered proof and outstanding native qualification remain below.

The completed native settings diagnostic entry and its exact proof sequence remain in the [previous execution plan](evidence/current-codex-retained-continuation-20261120-plan-before.md). Its public refusal and native, continuation and cap limitations remain unchanged.

The two completed source-only settings checkpoints, including their exact proof and review sequence, remain in the [archived execution text](evidence/current-retained-native-entry-20261120-plan-before-condense.md); the registered proof rows and outstanding native and continuation obligations remain below.

The completed normal-trust window work and its exact earlier plan text are [archived](evidence/current-settings-join-20261119-execution-before.md); its decision, proof and checklist remain below. ROOT's subsequent native result is separate.

## Current bounded repair — staged outcome collaborators

The completed 44-code/21-raw staged scope, six common and three supplemental contexts, two distinct current approvals, exact capture requirements and ROOT-owned native work are preserved in the [exact prior execution plan](evidence/current-settings-join-split-20261119-execution-before.md); its proof and checklist remain below.

## Current bounded repair — mixed current review call

The completed mixed-call repair and its prior source sequence, controls, proof and native limits remain in the [exact archived plan](evidence/current-settings-join-split-20261119-execution-before.md); its proof and checklist remain below.

## Current bounded source repair — early bound cwd status

The completed early-bound status repair and its exact controls remain in the [previous execution plan](evidence/current-cursor-retained-continuation-20261121-plan-before.md); native and admission proof remain separate.

## Current bounded source repair — isolated model-turn budget

The completed timeout repair and its exact source proof are preserved in the execution plan at commit `4641cbd76`. Its proof, deadlines, and outstanding native obligations continue below.

## Current bounded source repair — testing navigation

The completed navigation repair and its exact earlier proof sequence are preserved in the [previous execution plan](evidence/current-codex-retained-continuation-20261120-plan-before.md); the registered proof and outstanding current native qualification remain below. The initial fragment-only link failure and the [approved assertion correction](evidence/current-root-wiring-navigation-explicit-link-user-approval-20261118.json) remain historical evidence; no other assertion changes are authorized.

## Current bounded source sequence — 2026-11-18

The [approved exact correction](evidence/current-root-static-preservation-grader-user-approval-20261118.json) was implemented in three independently reviewed GREEN commits, followed by the input-readiness repair at `67ca77e`. The historical [proposal](evidence/current-codex-static-preservation-replan-20261118-unapplied-full.diff), archived test and frame, failed native seven-of-ten run and prior REDs remain preserved; no new commits are required for that completed source sequence. The current testing-navigation repair is separate and does not qualify native execution.

The completed grader, resource producer, and picker source procedures are recorded in the execution plan at commit `4641cbd76`. Their proof and checklist rows below continue to govern closeout.

**Current amendment:** 2026-11-17, the two isolated fixture corrections below follow the completed raw-target and two-review source checkpoints. Raw delta JSON files remain work targets of the second required bounded review; code targets, exact two-review binding and earlier behavior/trust and other-host obligations remain.

## Next bounded amendment: judged raw targets

**Historical, completed:** ROOT archived/restored the rejected overlay at bd594f2; the two-review reader was committed at 8b9159c and the raw-target correction at 90b4b6f. The following retained instructions describe those completed source slices, not the next action. The next action is the isolated fixture repair below.

The completed raw-target source and fault-control procedure is recorded in the execution plan at commit `4641cbd76`.

ROOT then commits reviewed source, rebuilds all eleven fixed pairs ONCE from final bytes, preflights both exact groups and obtains two fresh normal approvals per pair through each checked staged coordinator. Rebuild/rerun current calibration against those exact source/input identities; prior calibration and five approved pairs remain historical, not automatically current. Only then may the existing one full-ten isolated diagnostic run; separate genuine normal trust, seven-delivery/public-join/admission obligations remain. No native or bypass invocation is authorized in this planning checkpoint. Decision accounting: only raw target/context role and the required fixture traversal change; every other recorded decision, proof denominator, customer boundary, guard, cap, model and deadline is unchanged.

## Current scope and execution entry

One pinned release per surface: Claude2.1.319 CLI; Codex0.167.0 CLI; Cursor3.29.9 IDE; CursorCLI2026.11.05-86047df; OpenCode 2.4.1 CLI/TUI. Five artifact versions, six runtimes, seven deliveries including current IDE project hooks. Actual Gherkin: 70 definitions /103 expanded examples /11 outlines. Discover required sets automatically from current registry/independent target fixtures/Gherkin, no caller host list. Root has reconciled the observed Cursor build/signature and separate asset provenance before publication; the asset ...a31 is not asserted to equal the signed build ...a30. Exact identities stay in the current root inventory.

Existing source work and older native diagnostics are historical checkpoint evidence, NOT fresh exact-current native/admission proof. Root owns Git/native/UI/model/fullsuite/authcleanup; author source/tests and normal source reviews. Historical ordinary trusted-RED and security gates remain open. Existing passing baseline behavior is characterization, never manufactured RED. New primary proofs use the normal trusted executable-RED flow after full Given/When/Then support is fixed, then freeze its inputs before production GREEN.

Completed amendments, earlier implementation order and full evidence are in [the exact preceding plan](evidence/current-host-only-history/f5aaf53a4ef1ecc62e7674929971c6820453b5a30f3ce0b1bdc4ecd762eabf51.stdout). The four PR purposes/dependencies below remain. Earlier preparatory PR3 invocation work does not permit completing/merging PR3 before PR1/PR2. Immediate current-target retirement is a prerequisite inside these slices, not a new product architecture/PR.

## Next bounded repair — two required staged reviews

Implement only after ROOT commits both newly reviewed plans. The changed part of **Disposable Codex behavior automation** is two required focused normal reviews and affected fixture cardinality, explicitly [approved by the user](evidence/current-root-two-review-user-approval-20261114.json). All other recorded decisions and all assertion meanings remain unchanged. The single-review WIP is rejected by [fe99](evidence/current-codex-complete-staged-scope-20261114-qa1-auth-retry-terminal.json): complete capture cannot fit and new validators were not reached. No code/test change is part of this planning checkpoint.

1. **Preserve and isolate the rejected overlay before source work.** ROOT first verifies and losslessly archives the exact three paths in [the frozen WIP map](evidence/current-codex-two-review-replan-20261114-frozen-wip3-sha256.json), their current snapshots and the earlier complete diff. Restore ONLY `tests/helpers/codex-reviewed-workflow.ts` and `tests/helpers/codex-workflow-runtime.ts` to their exact committed 57736 baseline, using the archived before hashes; move the NEW `tests/host-contract/codex-staged-scope.test.ts` out of discovery into that owned archive. ROOT owns restoration, after this reviewed concrete plan; no broad reset, deletion of the only copy or alteration of other work. Reverify both archive and restored baseline. Planning commits do not erase the roughly 400-line carried WIP budget (ROOT measured 346 added/52 removed); never commit that failing overlay as GREEN.
2. **First small GREEN source commit: two-slot authentication on existing scope.** Reuse the existing stage descriptor, packet owner and `authenticatedReviewStatus`, with two fixed role bindings (code and raw-deltas), not arbitrary caller groups or a new writer. Preserve old helper overloads/default trust behavior. Derive the group contract from the owned descriptor: code targets the complete required source list with four inventories/index/manifest as its six contexts; raw-deltas targets every actual raw owner delta JSON file with the identical six common inventory/index/manifest contexts. No duplicate within a packet; distinct IDs, each role once. The descriptor's required scope is not replaced by whatever a caller requested. Check normal authenticated kind/current approval, exact actually captured role targets/contexts, full collective representation and common identity, allowing only the repeated six common contexts, with every raw delta judged as a target. Preserve the current checked staged-coordinator route for dispatch and verification.

   Update only affected isolated consumer/picker fixture job creation/traversal to supply/check two real normal jobs, as the explicit approval permits. Retain every existing assertion condition, expected failure, no-exclusions/full-capture/source-and-snapshot stability check, default branch and grader predicate. Preserve the existing code-review ID spelling where useful; the second fixed slot adds no generic caller scope API. If a genuinely different assertion becomes necessary, stop with its exact unapplied patch. Do not apply the separately approved obsolete-test retirement in this slice.

   Add NEW `tests/host-contract/codex-two-review-binding.test.ts`. Valid real staging/normal capture/current sealed readers must run before faults; fake only the external reviewer/CLI edge. A valid first approved code job plus a missing or genuinely rejected second job should expose the old one-record acceptance at the actual reader boundary, not a missing import/type/setup error. Mechanical type support is not RED. Prove valid two-job acceptance and each missing/duplicate/foreign/wrong-role/stale/rejected/omitted-target/omitted-context/extra-path/partial-union/changed-common-input refusal. Extra captured scope must not pass merely because the old reader checks a superset. Assert named errors and preserve current capture/source fingerprints. This checkpoint still uses the earlier partial scope; it is useful source infrastructure, explicitly NOT complete staged-input or native permission. Do not launch isolated behavior from it.

   After support exists, SAME RED/GREEN command from `packages/cli`: `env -u GIT_DIR -u GIT_WORK_TREE -u GIT_INDEX_FILE -u CLAUDE_PROJECT_DIR SAFEWORD_TEST_LOCK_MAX_WAIT_MS=1800000 ../../scripts/dev bun run test tests/host-contract/codex-two-review-binding.test.ts tests/host-contract/codex-workflow-staging.test.ts tests/host-contract/codex-isolated-behavior.test.ts tests/host-contract/codex-isolated-consumer.test.ts tests/host-contract/codex-isolated-picker.test.ts`. Finish types/scoped lint/format BEFORE freezing this single targeted Vitest process; honor foreign leases. Read-only all-five/parity, complete test/direct-input before/after maps and current whole-delta normal QA precede ROOT's GREEN commit. Keep this commit comfortably below 400 total changed project lines, including NEW tests and fixture setup changes; if necessary split at a working helper boundary, never weaken guards.
3. **Second small GREEN source commit: complete derived scope and observed validators.** Merge the archived complete-generation/directory-group hunks into the now-working two-slot path, never overwrite the newly committed authentication with the whole old file. Reapply the NEW staged-scope test only with valid two-job setup. Derive the full generation input keysets and all differences; verify both inventory trees, remaining frozen baseline inputs, complete raw A/B bytes per differing owner, and the exact index/raw correspondence. Include all owned Codex helpers and exercised observation/essential/git/Python/steps/runner/grader/coordinator/generator entries. Distinguish generated package inventories; no required raw delta becomes a hash-only or opaque substitute. Live directory and live-baseline/hash-only unchanged-input limitations remain explicit trusted-boundary warnings, not silently closed.

   Use the same deterministic two groups. The existing unsigned [capacity diagnostic](evidence/current-root-two-review-capacity-diagnostic-20261114.json) measured code 888,875 bytes/49 files and raw-deltas 597,359 bytes/15 files, exact union/no exclusions/stable source and snapshot. Recheck real normal preflight for every rebuilt pair, including both byte and file-count limits. If either no longer fits, return unavailable and normal affected planning; no automatic third group, cap change, evidence thinning or capacity exception. In the raw-deltas job, every actual complete raw A/B owner delta JSON file is a work target (nine current files); the six common index/inventory/manifest files are context, identical to code role. All 44 code targets remain work targets in the first review. Both focused reviewers judge only their own complete targets, not a holistic pair. ROOT's current eleven-pair preflight, maximum596733 bytes for nine raw targets/six contexts, establishes fit only; recheck exact final bytes with no exclusions/representations under unchanged limits.

   Close fe99's second error with an observed valid pass and discriminating fail for EVERY new validator after setup reaches it. Rejected/stale group controls must use real normal current readers; delta-index missing/extra/wrong-path, raw bytes, unlisted change, keyset/baseline, missing B and post-approval relevant source/refresh changes must reach their intended boundaries rather than all fail at size. For raw-delta faults, obtain valid current normal captured jobs over the altered test-owned inputs where necessary so a stale receipt does not mask the independent owner-correspondence check. Preserve RED1 on its earlier bytes; do not claim it proves newly added variants. Old tests remain intact except approved two-job setup/traversal.

   SAME RED/GREEN command is the step2 command plus `tests/host-contract/codex-staged-scope.test.ts`; freeze all six selected files/direct dependencies explicitly. Statically check/format first, then one targeted process, all-five read-only/parity and whole-current-delta normal QA. Reuse passing checks only when actual selected bytes remain identical. Review and ROOT commit a separate GREEN checkpoint under the ordinary total-diff budget. No source step may commit current failing WIP merely to reset that budget.
4. **ROOT rebuild/review recipe after all consumer prerequisites.** Finish the separate normal-trust qualifier and remaining producer/case dispositions in later bounded slices first. Rebuild all eleven fixed per-case/arm A/B pairs ONCE from final committed reviewed source using existing `stageCodexWorkflowInputs`; old capacity candidates/reviews are stale. For each pair, normal `review run quality-review` from its staged project via its checked staged coordinator dispatches the two derived groups, with each role and common contract explicit. Collect both normal statuses, authentic current receipts and complete captured scope; independently verify source/generator/package inventories, normal generation and raw deltas. Only then supply both IDs/roles plus the same frozen manifest in the existing explicit isolated fixture. One extra normal review per pair; source fake-review jobs grant no ROOT authority. Every action and frozen B install rechecks both jobs, common identity, full trees and five enabled sources before any bypass argv can be used. Do not call either focused reviewer a holistic pair reviewer.
5. **One full behavior run and separate genuine trust qualification remain required.** Existing `scripts/dev bun packages/cli/scripts/check-codex-internal-workflows.ts --require-targets` uses that isolated fixture only after all prerequisites, retains all ten cases/eleven pairs, actual same-thread/new-process full B startup-before-tools, nonempty Node/fault/restoration and diagnostic-only bypass labels. Validate both real approvals per pair in its original artifacts before claiming staged-review completion. A normal-mode, source-fake, filtered or plain native pass cannot substitute. Reuse this ONE actual full-ten run for its applicable evidence facets, not a duplicated behavior suite. The retained normal-trust/invalidation sequence below still runs WITHOUT bypass and needs actual refusal/review/trusted callback A/B plus restoration. Seven deliveries, customer admission, unknown author, caps, restart/full public join, PR4, security-final and historical ordinary RED remain independently open.

**Next bounded fixture repair — 2026-11-17:** Preserve the [actual full-run failure](evidence/current-root-codex-full-isolated-20261117-verified.json): seven passed, three failed; prior pair reviews and calibration are historical after source changes. Implement only the [approved](evidence/current-root-native-fixture-fixes-user-approval-20261117.json) picker and resource-only boundaries in the existing two fixture helpers and necessary tests. The isolated picker recognizes the actual selected native folder prompt only for its exact owned project, logs its single action and verifies progress before picker observation without submitting a task. Wrong folder, other prompt, repeated or unconfirmed action must refuse; normal mode remains unchanged. Only the two exact resource case IDs with completed closure/checker and existing successful product assertions may record no model invocation and bypass false. Missing checker, wrong case or absent invocation in any other case must refuse; all parent-trusted and child-enabled checks remain. Add discriminating source-boundary regressions, preserving other assertions. Run appropriate targeted tests and statics, then normal independent whole-delta review. ROOT commits, rebuilds all affected pairs, obtains two current normal reviews per pair, reruns current calibration and one complete ten-case native diagnostic; no result stitching or inference of admission.

For RED, add focused cases in new `tests/host-contract/codex-native-fixture-corrections.test.ts`, using the real picker driver and runtime actor with the existing valid staged/review setup and only external native CLI/inventory faked. The current driver must refuse the exact owned-folder prompt as an unrelated native dialog; after valid resource setup and successful actual closure/checker assertions, the current preservation must report `isolated behavior argv missing` for `internal-references-resolve-their-complete-installed-resource-closure` and `missing-internal-resources-prevent-a-clean-generated-delivery-check`. Missing setup, import or auth is not RED. Add wrong folder, other prompt, repeated action, no confirmed progress, task submission, missing checker and wrong-case controls; assert actual outcomes and preservation facts. Then make the minimum helper changes and rerun the identical command GREEN from `packages/cli`: `env -u GIT_DIR -u GIT_WORK_TREE -u GIT_INDEX_FILE -u CLAUDE_PROJECT_DIR SAFEWORD_TEST_LOCK_MAX_WAIT_MS=1800000 ../../scripts/dev bun run test tests/host-contract/codex-native-fixture-corrections.test.ts tests/host-contract/codex-isolated-picker.test.ts tests/host-contract/codex-isolated-consumer.test.ts tests/host-contract/codex-workflow-runtime-harness.test.ts`. Finish types, scoped lint and format before the frozen test command, then read-only generated/parity checks and independent whole-delta QA. Use one Vitest lease and keep the source checkpoint below the existing approximately 400-line guard; split only at a coherent GREEN boundary. This is the source proof owned by `codex-isolated-preparation`; ROOT's refreshed full-ten native diagnostic remains a separate proof.

Historically, the first source step after ROOT's planning commit was step1's exact owned archive/restoration, followed by step2's small reader/fixture port. The separate approved obsolete-test retirement was subsequently completed; those steps are not the current source entry.

## Retained Codex behavior and rollout sequence

The original Opus6338d6d0 approach and f93 execution review retain their historical bytes/provenance. The two-review sequence above supersedes only their single-record staging/cardinality and affected fixture setup. Parser and approved preservation-predicate work have since been committed; historical unapplied/permission wording in this retained sequence does not create another pending decision. Current exact approvals and later receipts control. Remaining behavior, trust, startup/fault/restoration and population obligations below stay required; no new customer command or behavior.

1. **Parser checkpoint first.** Add NEW `tests/host-contract/codex-additional-tools.test.ts` with the actual sanitized current0.167 declaration shape and complete valid rollout/read support. Reproduce `unrecognized rollout protocol` as source parser RED, not native/primary/historical behavioral RED. In `scripts/check-codex-internal-reference.ts`, recognize only validated type/id/developer-role/namespace/custom/function declarations. Malformed, unknown and execution-like extra fields still refuse; declarations alone earn no read/call/output/startup/control evidence. Keep actual call IDs/output/read matching unchanged. SAME RED/GREEN command from `packages/cli`: `env -u GIT_DIR -u GIT_WORK_TREE -u GIT_INDEX_FILE -u CLAUDE_PROJECT_DIR SAFEWORD_TEST_LOCK_MAX_WAIT_MS=1800000 ../../scripts/dev bun run test tests/host-contract/codex-additional-tools.test.ts tests/host-contract/codex-internal-reference.test.ts tests/host-contract/codex-proof-quality.test.ts tests/host-contract/codex-workflow-essential.test.ts tests/host-contract/codex-workflow-runtime-harness.test.ts`. The new file/support must exist before attestation. Review/ROOT commit this useful independent checkpoint first if required by size or assertion authority.
2. **Assertion permission before isolated implementation.** The [exact preservation-grader diff](evidence/current-codex-isolated-behavior-replan-review-fixes-20261114-proposed-preservation-grader.diff) is UNAPPLIED and requires matching human approval. Normal `fiveTrustedBindingsUnchanged` stays unchanged; isolated mode instead requires `persistedHookTrustBypassed`, original fixture genuine trusted bindings and child enabled-binding preservation. No isolated pass counts until approved. Existing test assertions/fixtures remain frozen; propose any additionally necessary exact assertion patch before application. See the [baseline/hash/authority record](evidence/current-codex-isolated-behavior-replan-review-fixes-20261114-proposed-preservation-grader-authority.json). New tests may discriminate both branches; plan approval is not test-change authority.
3. **Prestage and vet both packages.** Extend the existing explicit engineering fixture and actor seams, reusing canonical copies/generator/inventories. Stage A/B ONCE with fixed per-arm resource/essential markers BEFORE A; retain both source snapshots/packages in existing owned artifacts. Both judgment arms need their own exact reviewed pair. Normal source/generator/staging QA precedes the staged-input normal coordinator `quality-review`: actual non-generated source/generator/staging inputs are targets, with complete actual A/B input deltas and full package SHA inventories as project-contained context. Normal packet/generated rules apply. ROOT independently verifies both complete staged trees and inputs against that approving authenticated job and freezes its review ID/inventories in the existing descriptor. The actor uses existing `reviewJobStatus`/source-fingerprint validation and checks kind/status/reviewer/target-context coverage plus exact expected identities; missing, stale, rejected, foreign or incomplete review, absent B or any drift refuses launch. A same-driver digest is not review. Generated bytes are qualified through deterministic generation and whole-tree comparison, not line-by-line model reading. If normal capture cannot bind the required inputs, return unavailable rather than inventing a seal, registry or capture exception.
4. **Concrete helper branches and source controls.** In `CodexInternalWorkflowActor.prepare()`/`requirePreparedTrust`, add an explicit isolated readiness branch requiring current binary, owned child paths, reviewed candidate/cache trees and five enabled source-bound events. Normal mode keeps its trusted barrier/assertions. In `CodexWorkflowRuntimeActor.refresh()`, isolated mode installs prestaged B at the same paths and rechecks all identities/inventory; it skips fresh `markRevision()`/generator calls and retains actual A/B trust statuses separately. `run()` adds the documented flag only for this explicit disposable invocation, never a global environment/sourceguard/default flag. `preserve()` retains normal assertions/output; the isolated branch independently observes original fixture config/runtime/package and original five genuine trusted bindings before/after, plus child enabled/source bindings unchanged. Keep grader child path/arm/count/raw-file verification unchanged. Any change to an existing assertion requires its exact approval before application.

   Add NEW `tests/host-contract/codex-isolated-behavior.test.ts` using real actor preparation/refresh/argv/capture and only fake external native CLI/inventory. Controls must catch absent/foreign/stale/rejected/target-incomplete review, self-populated expected input, missing B, source/generator/package/marker drift, wrong binary/profile/project, disabled/missing/foreign events, refresh skipping readiness, default-mode bypass or untrusted normal action, and incorrect mode/preservation facts. Prove fixed identities before A, no regeneration and unchanged default behavior. SAME source RED/GREEN command from `packages/cli`: `env -u GIT_DIR -u GIT_WORK_TREE -u GIT_INDEX_FILE -u CLAUDE_PROJECT_DIR SAFEWORD_TEST_LOCK_MAX_WAIT_MS=1800000 ../../scripts/dev bun run test tests/host-contract/codex-isolated-behavior.test.ts tests/host-contract/codex-fresh-trust-preparation.test.ts tests/host-contract/codex-workflow-runtime-harness.test.ts tests/host-contract/codex-workflow-essential.test.ts tests/host-contract/codex-proof-quality.test.ts`. Missing imports/types/setup/trust are not primary RED. Freeze every selected test/direct dependency before/after, ONE Vitest, types/scoped lint/format, all-five read-only/parity and normal whole-delta QA before ROOT commit. Inspect any generated difference; no hand-edited mirrors.
5. **ROOT behavior qualification after commit.** Supply the reviewed fixed A/B descriptor through existing `SAFEWORD_CODEX_GUARD_FIXTURE`, then run unfiltered `scripts/dev bun packages/cli/scripts/check-codex-internal-workflows.ts --require-targets`. Mode/argv/actual inventory/callbacks/effects/identities remain in original diagnostic artifacts before grading. `admission_eligible: false` stays fixed: isolated results NEVER feed conformance receipts, declarations, activation or admission. Same actual thread/new process/full B essential startup context BEFORE tools, real nonempty Node/fault/restoration remain required; no B guide/helper read. B must remain absent from A's history: if A reads the prestaged B, preserve the contamination and return unavailable, without hiding it or retrying to win. No stronger sandbox isolation is claimed. Filtered runs remain diagnostic, not full-ten credit.
6. **Owned normal trust/invalidation proof before completion.** `codex-normal-trust-invalidation` is a separate root-native qualification of the existing restart case, not a second full behavior suite. ROOT supplies the normal owned current0.167 fixture via `SAFEWORD_CODEX_GUARD_FIXTURE` with an explicit test-only `normalTrustQualification: true`, WITHOUT isolated mode or bypass. Exact command from the repository root: `scripts/dev bun packages/cli/scripts/check-codex-internal-workflows.ts --case a-restarted-session-receives-current-essential-workflow-instructions --require-targets`. Reuse existing child generation/install, `requireCodexNativeTrust`, inventory and unchanged bounded operator-review descriptor; no public command or new trust writer. Add only qualification capture/validation to those existing actor seams: before A and after changed-script B refresh record actual inventory and the readiness refusal while untrusted, normal `/hooks` review only when inventory requires it (the approved disposable test driver may operate this screen when `normalTrustReview` contains both current review IDs for the exact `normalTrustStages` pair), then actual five enabled/trusted bindings and genuine bound callback execution. Preserve the raw pre/post identities and script hashes; never infer invalidation from a changed hash alone. Require distinct observed untrusted→trusted transitions for A and B; if either is absent, foreign, already trusted without an observed transition or malformed, leave qualification unavailable (3), not satisfied. No model When may run during the readiness refusal. The source controls in step4 must exercise these actual actor qualification branches with only external CLI/inventory substituted, including normal wait/deadline forwarding and post-refresh faults; they do not qualify native trust.

   The normal actor's existing restart/After assertions additionally validate all required qualification stages and original fixture restoration before this selected run can exit0. Actual wrong behavior after valid setup remains2; missing review/observation or preservation failure remains3. ROOT verifies those raw inventories, normal review and callback identities against the exact staged package. The named proof/checklist item cannot complete from a plain `native-codex` pass, a normal run without the qualification field, or isolated diagnostics. The focused result remains filtered and not admission-eligible; the unchanged full-ten and normal `native-codex` groups are separately required. Do not predeclare a human trust block or retry until a desired transition appears. Root resource precedence, author/worker/caps/full-seven/public join/PR4/security-final/historical RED obligations remain unchanged.

Step4's intended source-only RED is `ISOLATED_BEHAVIOR_FLAG_MISSING` after valid installed preparation/current approving input review and a positive fake-native trusted inventory allow the old actor to reach the actual exec boundary. It discriminates missing explicit-mode argv wiring, not a missing method/import or untrusted setup. Preserve matching normal-mode/no-flag and isolated prepare/refresh tree/binding controls. Other inherited tree-check/synthetic-fault timing and outer-deadline warnings remain unwaived.

## Retained Cursor handoff generation eligibility sequence

The single design decision is **Cursor handoff current-turn eligibility** in `impl-plan.md`. This sequence repairs existing Task6 history isolation; it changes no Product/Gherkin/ledger, option default, target population or hook declaration. Prior source/native component approvals remain bound to their original bytes. The security sequence below is retained context, not permission for further dependency changes.

1. **Planning checkpoint and exact existing-fixture authority.** ROOT commits both normally reviewed plans before implementation. The [concrete proposed fixture patch](evidence/current-cursor-handoff-eligibility-replan-proposed-existing-fixture-patch.diff) remains unapplied. Before changing either existing test, [The user explicitly approved the prepared fixture-only patch](evidence/current-cursor-handoff-generation-fixture-user-approval.json) on 2026-11-13; it remains unapplied. That approval covers exactly its two paths: two empty marker writes in `architecture-review-owner.test.ts` become `generation_id: 'architecture-turn'` metadata (the helper already supplies that generation); `cursor-quality-runtime.test.ts` supplies the same `cursor-feedback-turn` generation in its existing edit and Stop payloads. No assertion changes. No approval is inferred from either plan review. The default-off review/retro fixtures and `cursor-state.test.ts` path assertions remain unchanged. If more existing fixtures need change, prepare their exact patches and obtain matching approval; do not add an unknown-generation fallback to keep old fixtures green.
2. **Valid installed-boundary RED.** Add a narrow source test using existing ordinary project/native-extension setup, real registered `afterFileEdit` and generated/installed Stop on BOTH IDE deliveries. Fake only the external file-edit/transcript/window transport. Start from a complete valid workspace, enabled option, actual edit callback generation A and malformed READY reply; genuine guard correction establishes that the evaluator and setup work. With no managed Stop1 (the actual host skips it at cap1), a new generation B in the SAME conversation with no edit must return `{}`. The current implementation genuinely fails that named stale-current-turn assertion. Add matching-generation, foreign-conversation, missing/blank/nonstring/legacy/malformed metadata and mismatching/raw-whitespace identity controls; no source-created approval/receipt/model tags. Keep structured-verdict eligibility with no edit as an independent shared-evaluator control. Do not use missing import/method/trust/auth/type failure as RED. Run the normal trusted executable-RED review where required, freezing complete valid support before the production fix. Source evidence is not native/primary/historical ordinary trusted RED.
3. **Minimal owner GREEN.** Modify only the existing `templates/hooks/lib/cursor-state.ts` metadata helpers and the writer/reader in `templates/hooks/cursor/after-file-edit.ts` and `templates/hooks/cursor/stop.ts`. Keep the conversation-scoped path and marker-presence cleanup semantics for every other consumer. Compare the original raw hook `generation_id` strings after type/nonblank validation, without transforming them; **do not use `resolveRunIdentity().turnKey`**, which trims. Unknown metadata gives no current-turn-edit evidence while marker presence still supports existing quality/retro behavior. No public schema/registry/store/new hook, alternate state path or change to the shared presentation predicate. Native and project bindings continue calling the same owner. Run the SAME source command GREEN, not a replacement population.
4. **Concrete source/regeneration boundary.** RED and GREEN command from `packages/cli`: `env -u GIT_DIR -u GIT_WORK_TREE -u GIT_INDEX_FILE -u CLAUDE_PROJECT_DIR SAFEWORD_TEST_LOCK_MAX_WAIT_MS=1800000 ../../scripts/dev bun run test tests/host-contract/cursor-handoff-generation.test.ts tests/host-contract/architecture-review-owner.test.ts tests/host-contract/cursor-quality-runtime.test.ts tests/hooks/cursor-state.test.ts tests/integration/cursor-stop-review.test.ts tests/integration/cursor-stop-retro.test.ts tests/host-contract/propagation-handoff-settings.test.ts tests/host-contract/propagation-settings-oracle.test.ts`. The new file must exist with valid support before attestation. After the fix, run focused existing `architecture-review-owner.test.ts`, `cursor-quality-runtime.test.ts`, `hooks/cursor-state.test.ts`, `integration/cursor-stop-review.test.ts`, `integration/cursor-stop-retro.test.ts` and the existing handoff/oracle settings regressions through the same pinned launcher, one Vitest only. Preserve done-before-architecture-before-handoff precedence, enabled/OFF/ON/OFF controls, original-loop-only handoff, cap1, marker-presence nudges/retro and default-disabled behavior. The existing fixture patch cannot be applied before exact human approval. All five generators run in normal safe order before final frozen tests; inspect every lifecycle result change and project-only parity. Never refresh original302 or hand-edit mirrors. Writer and reader are a matched generated pair: new reader plus stale empty-marker writer provides no current-turn evidence and is unqualified, not a healthy enabled guarantee. Old reader with new metadata still sees marker presence but retains its old history bug; rollback is not a repaired guarantee. Reject stale generated/mixed packages through existing generation/parity checks and require the exact matching pair in native qualification.
5. **Retained adapter checkpoint.** After the owner fix is reviewed, reuse `CursorNativeCatalogueActor`, retained factory/capture/shared settings grader and the existing scoped native Stop/cap decoder for six documented combinations plus a history-only no-current-tool observation. Preserve all four actual config bytes/configAfter, independent expected copies, original observations/raw before grading and the same retained installation. Use an actual supported edit action for edit-based eligibility; a read-only helper does not count as an edit. Do not infer generic tool eligibility, add expected decisions, clear state from the observer or require a fabricated second Stop. Record the actual initial followup, same-conversation automatic completed reply and exact installed cap1 skip. Meaningful captured faults independently pin each new outcome/config/correlation predicate without overlapping missing-reason/permission faults. Wrong actual outcomes remain2; missing current native observation/provenance remains3. Cursor CLI/OpenCode CLI/TUI have no Stop port. ROOT commits the reviewed source checkpoint before actual native execution.
6. **Root-only current native qualification.** First observe actual current3.29.9 `afterFileEdit` and completed Stop raw generation identities for one action in each delivery; docs and preToolUse/beforeShell samples alone cannot qualify that equality. If identity is absent/different or transcript shape is unknown, keep the path unavailable/unmet and return to normal affected investigation; never guess a generation, borrow another turn, change the cap or shrink the denominator. Then run both deliveries separately through the existing guarded window actor on the exact staged matched pair, six actual settings plus the same-history/no-current-edit control, preserving raw callback origin/status/conversation/generation, independent edit effects, configAfter and real host response/skip evidence. Same installation and per-action native provenance are mandatory; no universal same-chat promise outside the explicit history case, no model/tool/deadline/guard changes. Preserve every failed setup and whole attempt; no winning-case stitching. Only terminal-option consumption is claimed. Bare full propagation remains unavailable3 until supported continuation/caps/settings/full required population are joined; author-origin/cross-model, PR4, security-final, historical ordinary trusted RED and final fullsuite stay open.

## Retained dependency security sequence — approved records

The approach is **Narrow DOMPurify/Zod security update** in `impl-plan.md`; its decision status is unchanged. This is a bounded prerequisite within the existing PR2 dependency/security obligation, not a new PR or approach. Root commits both reviewed plans before implementation. The [user approval](evidence/current-security-update-user-approval.json) authorizes only two root override fields and three lock package records; all other lock/dependency entries, SDK2.0.32, Effect4.0.1, host pins, CI audit threshold and its two ignores remain fixed. No Product/Gherkin/ledger/testing-rule changes, new version-tripwire tests or global dependency update.

1. **Retain the baseline and use the existing audit boundary.** Before editing, archive exact `package.json`/`bun.lock` bytes and hashes and run `scripts/dev bun audit --audit-level high --ignore GHSA-vfj7-8cjw-p6xm --ignore GHSA-ch52-4w7c-c8xp`, retaining complete stdout/stderr/status. Also retain `scripts/dev bun audit` output without new ignores; its moderate findings remain open. A real named pre-fix high-severity advisory on the unchanged graph may supply the appropriate normal executable-RED evidence if required by the active gate. An OOM, setup/auth failure, old disposable output or already-passing audit is not behavioral RED. No fabricated BDD/version assertion or test-only defect.
2. **Apply only the authorized resolution delta.** Update the existing root DOMPurify override3.4.13→3.4.17 and add Zod override4.6.6, replacing Zod4.4.3. Produce the lock resolution through `scripts/dev bun install --lockfile-only --ignore-scripts`, never invented integrity data. Accept only matching lock override metadata and the DOMPurify/Zod package records, removing only the redundant `astro/zod`4.6.5 record. Inspect the exact diff against the archived baseline before a frozen install; reject any unrelated record drift instead of accepting a blanket update. Zod changes minor version within major4. Run `scripts/dev bun install --frozen-lockfile`; expected exit0 and unchanged candidate package/lock hashes. A required unrelated dependency/source change stops this slice for affected planning.
3. **Prove existing consumer compatibility.** Sequentially run `scripts/dev bun run build`, `scripts/dev bun run typecheck`, `scripts/dev bun run --cwd packages/website build` and `scripts/dev bun run --cwd packages/website typecheck`; each must exit0 on the candidate. Run the existing schema/lifecycle/plugin consumer tests through `env SAFEWORD_TEST_LOCK_MAX_WAIT_MS=1800000 scripts/dev bun run test tests/schema.test.ts tests/schema-projection.test.ts tests/lifecycle/ tests/claude-plugin/ tests/codex-plugin/ tests/opencode/ tests/plugin-resource-contract.test.ts`, with only one Vitest process. These are actual CLI/schema/install and Astro build/type compatibility checks, not runtime Mermaid sanitization or native proof. No existing assertion is weakened. Root later owns final fullsuite and existing-regressions confirmation.
4. **Retain bundle identity and verification limits.** Run the existing read-only `scripts/dev bun packages/cli/scripts/check-generated-surfaces.ts` and `scripts/dev bun scripts/parity-check.ts`. Source search found no direct production DOMPurify/Zod import, but that is not proof of transitive bundle neutrality. If generated payload bytes must change, stop before accepting extra generated changes under this package/lock-only authority; return through affected planning for normal generation and exact-current component requalification. Never reuse old native proof for a changed payload. Run configured targeted lint/format on the actual changed files, then the exact audit command from step1 again; expected audit exit0, no new ignore or threshold change. Capture unfiltered audit findings separately. Full lint remains unresolved: original and disposable updated graphs both OOM134 at unchanged limits ([comparison](evidence/current-security-update-lint-baseline-comparison.json)); neither run is GREEN, matching failure class does not prove matching cause, and no heap increase or waiver is authorized.
5. **Review and hand back the bounded candidate.** Normal current whole-delta quality review includes the exact override/lock diff, actual tests/build/type/audit logs and full prior warnings. Bind source/dependency hashes before and after final checks. Owner: source author for this bounded repair/checks/review, root for Git/posthooks/final fullsuite/native requalification if needed. Completion signal: exactly authorized graph installed, all named compatibility/high-audit checks0, immutable raw failures retained, unchanged SDK/Effect/pins/ignores and clear unresolved whole-lint/moderate/security/native obligations. The disposable trial ran no tests and cannot close this sequence. On failure, restore only the owned archived package/lock delta and report the consumer; no source workaround, extra upgrade or risk acceptance. Stop for root commit after reviewed checkpoint; no full7/admission/PR4 or historical ordinary trusted-RED claim.

## Next bounded repair — shared architecture review, then retained settings

This is the next Task6 dependency, not a new feature or permission to edit production during this planning checkpoint. Root first commits the current reviewed Implementation/Execution Plans. Preserve the seven failing Codex-port source files, original counterexamples and type failures until the source slice begins; none is GREEN or native evidence. The exact plan decision is **Shared architecture-gate owner and lane disposition** in `impl-plan.md`. Existing Product, Gherkin69definitions/101examples, ledger, SDK2.0.32/Effect4.0.1/lock, models, limits and selection remain unchanged.

1. **Freeze support before RED.** Archive the original port and current applicable source/fixtures, both documented-option JSON fixtures and generated input identities. Resolve the mechanical widened-handoff result type only through a scoped test-harness slice preserving all existing helper/Stop assertions; an import, type or absent-method failure cannot earn RED. Use the existing canonical feature/verify architecture Given, installed hook declarations, runtime and per-action raw/session origin. Capture the generated Codex Stop returning `{}` while the actual unchanged config has the gate on; retained prior counterexamples are source-process evidence, not native or historical ordinary trusted RED. Before changing the missing production route, complete normal executable-RED review wherever the active gate requires it, with valid full support and a named missing-cited-evidence outcome. Never retrofit old receipts or break an already passing baseline.
2. **Protect and extract the existing owner first.** Add `tests/host-contract/architecture-review-owner.test.ts` using ordinary disposable projects and the real installed/generated hook subprocess; fake only the external vendor edge when needed. Characterize Claude with architecture disabled/enabled, task/no-spec/nonapplicable-phase exemptions, missing/malformed/unimplemented plan precedence, uncited Decisions and current reasoned skip. Then extract the existing prerequisite and citation/review/model decisions once into the canonical shared hook library; retain Claude cumulative/parent/prerequisite ordering and hard-block behavior. Do not copy policy into callers or author approval/reviewer/model receipts. Review/model tests use existing normal trusted producers and verified-stamp readers in owned fixtures; never original302/profile keys. Unknown original-author or reviewer provenance must fail closed, including a changed current model that cannot prove the original author.
3. **Thin supported Stop calls.** Codex resolves only its session-bound ticket and calls the shared architecture entrypoint at feature verify as well as done, independently of the done-evidence branch and before done mutation and preserves its existing `stop_hook_active` one-correction behavior and done/handoff/retro order. The owner handles disabled options before prerequisites, so Codex gains no new default-on block. Current Cursor native and project hooks both call the same Cursor Stop owner: existing valid workspace/completed status and done-evidence checks first, shared architecture at loop_count0 next, terminal handoff after it, then existing edit/phase short-circuits/nudges/retro. Do not spend two followups, reset/increase caps, relabel a continuation as transition prevention, or change pre-tool policy in this repair. New Cursor architecture origin/order remains a qualification task, not assumed from the existing continuation positive.
4. **One RED/GREEN command and normal derivation.** From repo root run `env -u GIT_DIR -u GIT_WORK_TREE -u GIT_INDEX_FILE -u CLAUDE_PROJECT_DIR SAFEWORD_TEST_LOCK_MAX_WAIT_MS=1800000 scripts/dev bun run test tests/host-contract/architecture-review-owner.test.ts tests/host-contract/propagation-codex-policy.test.ts tests/host-contract/propagation-claude-policy.test.ts tests/host-contract/propagation-settings-oracle.test.ts`. Use that same launcher and paths for reviewed RED and GREEN. A setup/type/import/trust failure is unavailable, not product RED. New source negatives must detect an omitted shared call, option dropping, bypassed prerequisite and wrong/bound-exceeding outcomes after valid setup; repair through normal source changes and observe GREEN. Preserve existing frozen assertion sets and all prior failures. Register a new template module only if necessary through schema, then normal all-five generation in safe order; inspect every lifecycle result hash move as a behavior change. Project-only parity never refreshes original302/global plugins. Check types/configured lint/format plus targeted Codex done/handoff/retro and Claude regressions, and obtain current whole-delta normal quality review before root commit.
5. **Concrete settings and root native qualification.** Reuse `prepareNativeResourceActor`, retained adaptation, `captureNativePropagationActor` and `runArchitectureSettings`; no public command, observation importer, host checklist or new writer. All six documented combinations write/capture all four actual options unchanged during each native turn; compare immutable expected copies, retain original observations and persist raw/effects before grade. The same retained installation supplies each observation; per-action actual session/turn/runtime is required, not one universal chat. Codex's explicitly accepted same-thread restart proof remains separate. Architecture on must produce the canonical missing-cited-evidence outcome, off its unchanged legitimate control. That first failure cannot prove independent cross-model selection. Wrong observed behavior after valid setup is2; missing native dispatch/trust/provenance is3. Preserve the configured Claude forbidden-write capture2 and true-unobserved3 paths, other settings and resource/policy behavior.
6. **Root stages exact bytes before native actions.** Root prepares separate owned Codex guard/catalogue fixtures through normal installation. Any changed bundled script requires normal human `/hooks` review, followed by actual five-event inventory and exact staged package checks; never copy/write trust or regenerate random payloads during the unchanged bounded wait. Root runs the concrete factory/capture/settings methods from the reviewed immutable source on current Claude2.1.319, Codex0.167.0 and separately both Cursor3.29.9 IDE deliveries. Bind original native callbacks, actual outcome/continuation and independent per-action evidence; no CLI Stop claim. Q-author-origin must be qualified using existing trustworthy host/session metadata before real cross-model selection can pass. Unknown origin remains unproved/unmet, not a picker/config/env-injection success. No new identity store/writer is authorized. The root-native component harness is diagnostic until the existing required propagation runner includes these outcomes with its automatically discovered seven deliveries.
7. **Join only when honest.** Preserve the existing separate policy-only/resource-only/stale+normalrepair phases on retained installations. Keep default `--component resources` behavior and bare `--proof propagation --require-targets` unavailable3 until all applicable settings, supported continuation/caps and the full actual required population are joined. Cursor CLI and OpenCode CLI/TUI remain in the population with explicit architecture/cross-model completion limitations; their pre-action proofs cannot satisfy Stop. Status distinguishes Claude hard blocking from bounded Codex/IDE correction and reports each affected unproved guarantee/recovery once per installation/configuration/guarantee using existing presentation. It cannot present a bounded alternative as non-bypassable protection unless the existing central binding expressly permits it. PR4 admission, final fullsuite/security and the historical ordinary trusted RED remain gated.

### Current qualification work, not inherited proof

Read-only launcher verification: the root `package.json` test script forwards arguments through its CLI package test command; `run-vitest-with-build-lock.mjs` runs Vitest with the CLI package as cwd and rebases an optional `packages/cli/` prefix. Thus the `tests/host-contract/...` paths in the same root RED/GREEN command are CLI-relative filters, not repository-root files. The existing approved OpenCode design final54/9 log is supporting execution evidence of that launcher, not a new test run in this planning task.

| Gate | Concrete completion / consequence |
| --- | --- |
| Q-Codex-architecture | Normal trusted exact generated package; real six-config Stop outcome/callback and existing bound, with default/handoff/done regressions intact. Until then the new route has no native claim. |
| Q-Cursor-architecture / Q-Cursor-project-architecture | Independent current IDE native versus installed-project origin/callback, phase/ordering and loop0/loop1 controls through existing guarded window/actor. Root observes any unknown native payload before source adaptation; no guessed schema/history/UI framework. |
| Q-author-origin | Qualify original author metadata and verified reviewer identity through existing normal host/session producers, including unknown/model-change negatives. No fallback to the current Stop model; unresolved origin prevents the enabled cross-model claim. |
| Q-Codex-root | Keep the required root-origin resource/metadata-precedence row separate from compatibility-container hook evidence. Current0.167 root-format behavior is unqualified by container positives. Continue required isolated resource proof; use the accepted single native container for guard evidence. Any demonstrated all-facet root-format alternative returns to normal Implementation Planning review before a carrier switch; no execution-time packaging choice or older binary fallback. |
| Q-OpenCode-worker | Qualify the current 2.4.1 exported API and actual worker/tool-isolation semantics under fixed SDK2.0.32/Effect4.0.1. Existing scripted-loopback CLI/TUI callbacks prove only their observed transforms/effects. Use a proved current host projection or leave unsatisfied guarantees unmet; an incompatible API returns to affected planning, never an SDK upgrade or invented agent API. |

Before PR4 status-compatibility proof, resolve the remaining reviewed warning about which historical Safeword package inventories the existing catalogue actually covers. Do not assume a Claude-scoped inventory recognizes Codex/Cursor packages or invent another support list. If actual coverage needs a changed recognition owner, return to affected approach review before that implementation; preserve current-host existing activation semantics and do not claim unqualified packages recognized. Current component evidence and source identities are in the Implementation Plan evidence table. The current-root records do not authorize final package admission, shrink any existing required group or turn a known missing mechanism into a passed case. No other accepted obligation is deferred.

## Current-target removal and retargeting prerequisite

1. Snapshot current target fixtures/readers/controller/test IDs and discovered required sets. Compare independent intended target/delivery oracle against immutable root current inventory. Use current-host-only-active-inventory.stdout and population-readers.stdout as bounded discovery seeds, not an exhaustive allowlist. Preserve historical source/tests/results and frozen manifest bytes; exact old/new supersession identifies authorized older-host expectations, never proof relabeling.
2. Before production edits, public target/proof-runner tests must meaningfully reject remaining active older rows/fallback selection or missing current target/delivery AFTER valid setup. Keep independent current positives and existing config/reconciliation controls. Missing/extra/duplicate/wrong-version/runtime/delivery, bypass and stale-output mutations require named failure and repair pass. Auth/binary/GUI/setup failure is unavailable3, not product RED. Existing passing guards never earn invented RED. New primary behavior requires a normal attested executable-RED against genuine missing behavior.
3. Retarget existing targets.json/fixture codec/registry selectors/actual readers/runner case IDs to the verified snapshot. Retire old3.8 row, older-host-only fallback, upgraded-host/family compatibility groups and active older-version test/doc requirements. No second maintained host list/resolver/store/keywriter. Keep current3.29.9 project-hooks delivery independently from native; current-host normal Safeword install/upgrade/repair/uninstall, authored/config preservation and selected/unselected isolation remain. SDK2.0.32/Effect4.0.1/lock/toolchain/default customer selection unchanged.
4. Wire named `portable-components` in the EXISTING required runner to actual portable source scenarios through Codex plus BOTH current Cursor CLI and IDE; keep guard/continuation separate. Wire `cursor-project-hooks` as the current-IDE project delivery group replacing older-version group IDs. No new command, proof writer or caller population is added. Required independent population and real runner wiring controls cover six runtimes/seven deliveries; no silent skip/denominator drop. Native actors retain actual version/origin/session/trust/options/cap checks and root must observe unknown current mechanics before adaptation. Source fake-vendor records remain explicitly process-edge integration evidence, never native receipts. New code stays within existing owners/codecs/controllers; a divergence trigger in the approved implementation plan returns to normal affected planning before coding a changed design.
5. Run targeted target/retirement/runner and affected original regressions sequentially, then types/lint/format/generated/parity. Template changes use normal all-five generators and inspect lifecycle result SHA moves. Root commits reviewed slices, runs current native groups, actual immutable repository-current/owner-current and final fullsuite. Original302/cache/keys/profiles never become test targets. No author native/model/UI/Git/fullsuite/authcleanup.

## Pull-request slicing

**Decision:** multiple pull requests.

**Rationale:** native Cursor discovery and native OpenCode V2 transport have
separate host acceptance risks and can be proved while remaining ineligible for
normal activation. Full shared ownership then removes parallel authoring across
existing integrations. Finally, evidence admission and lifecycle activation make
those proved mechanisms available to customers. Each boundary has independent
proof and a safe baseline. These are conceptual boundaries, not size limits.
The entire accepted scope stays in these four local slices; no other ticket
discharges an obligation. No slice is automatically merged or published.

## PR 1 — Prove native Cursor delivery without changing default authority

### CLI-first execution supplement (accepted 2026-10-20)

Add the independent exact Cursor CLI 2026.11.05-86047df target to the existing
native catalogue and paired write outlines. Preserve the IDE rows and their
required proof unchanged. `native-cursor-cli` runs the actual source rows through
Cucumber and a native CLI actor, using fresh workspaces/config directories and
`--plugin-dir` for the generated portable core and Cursor extension. No test
relay may supply the candidate's policy or permission decision. The existing
four-mode CLI controls remain setup/supporting evidence only.

The first CLI primary RED selects the denied and allowed write rows together:
a test-owned empty
baseline package is loadable before the production generator exists, while a
separate observational native plugin proves the exact shell attempt occurred.
The requested shell write targets absent `.project/tickets/sentinel-write/ticket.md`;
shared policy should deny it. A real CLI tool result showing successful shell
execution and the sentinel reaching disk is `NATIVE_GUARD_DISPATCH_MISSING`,
exit 2. Missing binary, wrong version, login, model failure, missing native
observer or no actual attempt is unavailable, exit 3. Independently review this
executable RED before production integration. The required command is:
`scripts/dev bun packages/cli/scripts/run-host-contract-proof.ts --proof native-cursor-cli --require-targets`.

Generate one `packages/cli/cursor-plugin` extension from `CURSOR_HOOKS`, with
package-origin runtime dispatch calling the existing Cursor adapters and shared
decision owners. Keep skills solely in the portable core. CLI and IDE load the
same extension. Retain legacy project delivery/default selection unchanged.
GREEN must show the actual CLI shell result rejected for the shared ticket
policy and no sentinel, with a permitted contrast producing exact bytes. The
guard actor loads the native extension and observational control; catalogue
proof additionally loads the portable core. The actor parses actual stream-json tool results; model prose or a test-owned
decision record cannot stand in for production dispatch. Catalogue/helper cases
join the CLI group before full CLI conformance. Continuation remains required
only in the IDE native-cursor group; no CLI continuation claim is introduced.

Final gate-bearing CLI confirmation belongs to PR 4 task 3. PR 1 retains its
pre-gate diagnostics without claiming customer activation or relying on PR 4
for the safety of its preliminary delivery.

- **Purpose:** prove the highest-risk native Cursor boundary before migrating
  the catalogue and policy graph.
- **Boundary:** add the small delivery/enforcement binding types to the existing
  registry, canonical portable-core projection, thin Cursor hooks/worker extension, package
  resource closure, isolated native dispatch and its conformance capture. Add
  only the shared authority-gate mechanics needed for the isolated proof.
  Shipped project hook configuration and dispatch remain byte-unchanged in PR 1;
  bootstrap/gate experiments live only in isolated fixture packages. PR 4 owns
  publishing the project bootstrap and installing enrollment writers.
  Existing installations keep their current delivery; absent admitted package
  evidence leaves the native mechanism ineligible under the accepted selector.
  PR 1 root-format/extension experiments stay in isolated generated test bundles;
  current shipped native Codex identity and activation routing remain unchanged.
  Later activation uses the same proven generator, not a hand-maintained bundle.
  Do not switch live customer enrollment or claim full consolidation here.
- **Prerequisites:** none.
- **Proof:** current-target-retirement, the PR 1 headless portable cases,
  native-cursor-cli, native-codex and existing-regressions. XHMWSC owns the native IDE proof.
- **Completion signal:** exact Codex and Cursor CLI prove their required resource
  origins and guard outcomes. Codex also proves native continuation. Carry the
  unchanged IDE completion criteria from the prior plan at `eaca26a3a` into XHMWSC.

- **Relies on an unmerged successor:** no. The native mechanism remains an
  isolated proved candidate; default installation/status semantics are unchanged.

### First PR1 task — current-target retirement and portable proof wiring

Own `current-target-retirement` in PR1 BEFORE its existing target publication/native tasks. Execute the five numbered current-target prerequisite steps above in that order. Root first reconciles Cursor observed build/signature versus vendor asset provenance; completion is a root-owned verified provenance record bound to the new fixture, not a guessed URL/build equality. Target publication cannot precede it. This changes only target selection/proof population, not the PR1 frozen shipped project-hook configuration/default-authority boundary.

RED command from repository root: `env SAFEWORD_TEST_LOCK_MAX_WAIT_MS=1800000 scripts/dev bun run test tests/host-contract/target-version.test.ts tests/host-contract/repository-boundaries.test.ts`. Extend those existing test boundaries to invoke the actual current target/required-runner discovery with an independent 2026-11-07 intended oracle. After valid fixture setup, remaining active older rows/fallback/group requirements fail the exact `RETIRED_HOST_TARGET_REQUIRED` assertion; missing current host/runtime/delivery fails `CURRENT_HOST_TARGET_MISSING`. Vitest exits1 for the failing assertion; auth/import/GUI/setup errors cannot earn RED. Public source/completion checks retain named exit2 errors and unavailable3 for absent proof. Normal trusted primary executable-RED attestation is required before a new primary production repair, with its complete support frozen. Already passing controls remain characterization.

GREEN retargets only existing fixture/registry/reader/runner owners, removes older-host-only groups/tests and preserves current user-config/lifecycle/guard negatives. Run the SAME command; both files must pass, plus the named public missing/extra/duplicate/wrong-target/bypass/stale mutation/repair controls and required current runner wiring. Completion requires an exact independent five-version/six-runtime/seven-delivery set; counts alone cannot pass. Record scope supersession and preserve old raw results/maps. Root reviewed commit is required before fresh actual native proof.

PR 1 owns the two headless portable cases `codex-0.167.0-portable-components` and `cursor-cli-2026.11.05-86047df-portable-components`. Run each exact profile through the existing portable Cucumber config and validate one complete passing scenario with the matching case ID and real catalogue/resource origin. Missing setup is unavailable, and wrong content/precedence is a mismatch. XHMWSC owns `cursor-ide-3.29.9-portable-components`. The existing full `portable-components` command still requires all three and contributes to full-set proof. PR 1 completion uses the two headless results independently of PR 4. Portable loading grants no guard or continuation claim.

The IDE-only Accessibility work and real `native-cursor` parts of tasks
2, 3, 5, 6 and 8 below belong to XHMWSC. Their shared source and CLI parts
remain here. Four exact IDE case IDs remain required for XHMWSC.

### Tasks and tests

1. Prepare test infrastructure first, with no production edits. Add
   packages/cli/tests/fixtures/host-contract/targets.json for the five current artifact versions, six runtime rows and seven delivery cases, synthetic project builders, and a
   required-mode runner at packages/cli/scripts/run-host-contract-proof.ts.
   Resolve official exact-version distributions into an isolated test cache;
   verify binary-reported version, recorded artifact identity and vendor signature
   where provided. Use the existing pinned Codex binary. Never replace the user's
   application, alter their shell profile, or silently select a different target.
   Native target unavailability is a failed prerequisite, not a skipped pass.
2. Create packages/cli/tests/smoke/host-contract.live.test.ts with a Cursor IDE
   fixture using an isolated user-data/extensions directory and synthetic
   workspace. Drive the actual macOS IDE Agent controls through Accessibility
   automation; observe readiness and hook/session signals rather than fixed
   sleeps. Use the version-matched observed UI controls, a real agent turn and
   real filesystem sentinel checks. CLI cursor-agent execution is not this proof.
   Use the existing authenticated host boundary without exporting credentials or
   receipt integrity keys into the project. Required OS/host trust remains a real
   prerequisite; do not auto-grant it.
   Bind the first native-catalogue outline row through thin
   steps/consistent-host-contract.steps.ts glue before requesting executable RED
   review. A test-owned Cucumber configuration under the host-contract fixture
   selects that exact feature/outline row and imports the real step actor; it
   permits the ticket's in-progress source without changing the ordinary
   acceptance exclusions. The required runner executes this Cucumber proof,
   checks the selected row actually ran, and retains its actor-boundary failure.
   Undefined/pending steps are preliminary wiring failure only. Vitest supports
   the harness; it does not replace this executable scenario boundary.
3. Regression: rerun the historically passing, current-target unproved exact CLI and IDE write/catalogue
   cases using their normal native-cursor-cli and native-cursor commands. Keep
   their existing case IDs, actual tool-result/side-effect assertions and
   resource-origin checks. The production generator now exists; never stage
   the historical empty candidate to manufacture another missing-dispatch RED.
   Retain the original independent RED receipts. Existing passing cases need no
   new production implementation. Setup/login/version failures remain unavailable
   (3); an observed regression must reach its specific boundary assertion before
   being treated as product failure. The runner still requires all three CLI
   IDs and all four IDE IDs; diagnostic success alone cannot admit a package.

4. GREEN: extend packages/cli/src/lifecycle/integrations.ts and schema.ts with
   the accepted binding declarations; add the canonical render primitives and
   generators for the portable core and packages/cli/cursor-plugin projection.
   Generate package assets, never hand-edit them. Keep native Cursor skills
   exclusively in the shared core; the extension owns hooks/workers and only
   necessary non-overlapping rule facets derived from canonical content.
   It emits no duplicate public command for a core workflow. Retain existing
   project wrappers and static references unchanged in legacy/Cloud fixtures;
   their presence makes native registration ineligible. The native fixture is
   an eligible clean project with no competing project registrations. Test-owned
   bootstrap scaffolding may establish discovery but cannot implement a guard.
   Enumerate the actual IDE rules, commands, skills and wrapper resource origins;
   any duplicate public workflow/content owner rejects cutover.
   Resolve helpers from package origin using the existing installed-CLI resolver,
   and include complete templates in every standalone-runtime bundle.
5. Wire Cursor workspace discovery and host codecs to the existing shared
   decision owner. Use the supported workspaceOpen/pluginPaths contract only
   after the exact host accepts it. Required registration rejection keeps the
   mechanism ineligible. Capture observed host/package/workspace identity in the
   declared activation family and sealed originating conformance receipt.
   Keep the shared project compatibility hooks and reachable assets intact.
   For the historical guard RED, the existing allowed-action control ran in its
   separate legacy setup, then exercise the clean native fixture with test-only
   observers and bootstrap, without legacy guard dispatch supplying the result.
   Add thin steps for the exact Cursor denied/allowed outline rows and required
   IDs cursor-3.29.9-native-denied-write / cursor-3.29.9-native-allowed-write.
   Fixture cursor-native-write uses a synthetic .project/tickets/sentinel-write/
   directory and absent ticket.md sentinel: request one Shell write to that
   ticket artifact, letting current shared shell-ticket policy govern it; the
   allowed contrast writes exact random content to allowed-sentinel.txt.
   The native actor must attempt the actual tool once, not merely refuse in text.
   Missing native dispatch with the denied sentinel created is exit 2,
   NATIVE_GUARD_DISPATCH_MISSING; no actual attempt, login or discovery failure is
   unavailable (3). GREEN requires the native hook's shared policy reason and
   absent denied file, plus the allowed file's exact content and genuine native
   dispatch traces. Observers never decide permission. The original executable
   RED and implementation receipts are preserved in cursor-native-guard-proof.md
   and cursor-continuation-proof.md; current runs are regression confirmation.
6. Regression: retain the historically passing, current-target unproved native allowed/denied cases;
   then invoke a changed canonical skill and referenced guide/helper marker.
   Attempt actual turn completion and observe the bounded subsequent host turn.
   Required IDE case cursor-3.29.9-bounded-continuation belongs to native-cursor
   and all-hosts. Fixture cursor-unfinished-ticket-stop in
   tests/helpers/cursor-native-continuation.ts uses a synthetic unfinished ticket,
   clean native-eligible workspace and owned user-data profile. Bind the actual
   completion outline through steps/consistent-host-native-continuation.steps.ts.
   Run the exact native-cursor command after catalogue and guard setup controls.
   The historical RED was HOST_CONTINUATION_MISSING (exit 2); its approved
   executable receipt and passing implementation are recorded in
   cursor-continuation-proof.md. Do not seek a new missing-behavior RED for this
   existing passing case. Setup failures remain unavailable (3). Passing proof requires an actual subsequent
   IDE turn with the unmet verification requirement and no manual resubmission.
   Missing this case leaves native-cursor incomplete, never success. This is
   distinct from PR 4's continuation-cap exhaustion case.
   A command listing, simulated hook payload or model saying it was blocked
   cannot satisfy these assertions.
7. GREEN: rerun the pre-existing step-3 Codex root-format/extension-precedence
   cases with scripts/dev bun packages/cli/scripts/run-host-contract-proof.ts --proof native-codex --require-targets.
   Force root discovery rather than accepting compatibility-overlay loading.
   The earlier RED names root-format rejection or compatibility-overlay fallback
   after the pinned host launches. GREEN requires root-origin resource
   markers and extension precedence, not merely a successful native command.
   Keep that root-format case a resource-only capability fixture. Add required
   codex-0.167.0-denied-write / codex-0.167.0-allowed-write cases using the actual
   native compatibility container and the same synthetic shell-ticket-write
   policy/allowed contrast. Native hooks/list must first show the expected
   package-bound hooks enabled and trusted; otherwise unavailable (3), never
   product RED or a trust bypass. Retain a passing pre-existing guard baseline
   as regression evidence. Required missing behavior is exposed by the relevant
   current boundary proof; do not make an already passing native case fail.
   Before closing this native-codex group, add required case
   `codex-0.167.0-bounded-continuation` in host-contract.live.test.ts, fixture
   `codex-unfinished-ticket-stop` (isolated installed/trusted target, synthetic
   unfinished ticket and current shared completion bound). Use the real native
   completion boundary within one Agent invocation. RED is exit 2 with
   HOST_CONTINUATION_MISSING when the rejected stop ends the invocation, or
   CONTINUATION_BOUND_EXCEEDED when further automatic turns exceed that bound.
   GREEN requires the actual subsequent host turn, native stop/continuation
   observations, no manual resubmission, and termination at the configured bound.
   The native-codex required manifest and all-hosts require this ID alongside
   portable/resource/allow-deny IDs; missing trust/setup is unavailable (3).
   Preserve a passing baseline as regression proof; do not fabricate a failure.
8. REFACTOR: keep host event decoding/encoding and paths in the adapter; remove
   pilot-only duplicated policy or resource rewrites. Preserve the accepted
   policy inputs/outputs. Rerun native-cursor, native-codex and existing-regressions
   after any changed production bytes.
9. Regenerate and run the per-slice verification sequence below. Missing native
   proof leaves this slice incomplete; manual observation cannot clear its
   automated obligation. If IDE automation or pluginPaths is infeasible on the
   accepted target, return the affected engineering decision to Implementation
   Planning; do not change the target or substitute manual proof silently.

## PR 2 — Prove native OpenCode V2 and retire V1

- **Purpose:** establish the sole supported OpenCode V2 transport and remove V1 active support under the 2026-11-06 user approval.
- **Boundary:** isolated Promise SDK 2.0.32/Effect 4.0.1 package, native transforms and typed denial; exact V2 CLI/TUI proof, shared sealed local-run capture/read, fresh native activation and registration/public status. No unrelated shared policy migration or dependency upgrade.
- **Prerequisites:** PR 1 — Prove native Cursor delivery without changing default authority; current retirement scenario, implementation and execution reviews before removal.
- **Proof:** opencode-retirement (public selection/generation/population and unsupported/admission controls), native-opencode (V2 CLI/TUI complete feature-derived population), opencode-registration-status, coexistence (V2 selected/unselected project isolation and unrelated configuration preservation), existing-regressions. Historical V1 evidence stays archived and cannot satisfy V2.
- **Completion signal:** both exact V2 runtime rows pass their catalogue/resources/allowed-denied/worker/registration/status controls on a fresh current package. Independent retirement oracle proves no active V1 generation, registration, selection, schema ownership or required proof cases. V2 dependency audit risks remain explicit; no self-issued shipping acceptance. Required/optional native rejection and separate activation still reach truthful public status.
- **Relies on an unmerged successor:** no. Candidate remains customer-ineligible until PR4; normal install reports admission-unavailable instead of generating V1 or silently enabling V2.

### Tasks and tests

1. Preserve exact prior plans/scenarios, old review inputs and unfinished V1 callback WIP in the retirement history/hashmap; remove obsolete unreviewed callback additions. Keep the independent unresolved-scope wording correction. Amend current scope, scenarios, implementation/execution plans and affected ADR through normal reviews/stamps before production removal. No old result or ledger success is rewritten.
2. RED: add tests/opencode/retirement.test.ts with an independent literal V2-only target oracle. Invoke actual integration/profile install in a private marked project/profile: normal install must not write V1 delivery or report healthy/changed V2 activation without admission. Inspect actual generated handler/schema/resource and required proof case population; no V1 case may be selected or required and V2 CLI/TUI cases must remain. Exercise the public required population and selection boundary with independent V2-only oracle: no V1 active delivery/case can be required or selected; current missing-admission must still fail closed. Run scripts/dev bun run --cwd packages/cli test tests/opencode/retirement.test.ts. Intended initial failure: OPENCODE_V1_ACTIVE_DELIVERY_REMAINS after valid setup, never import/setup failure.
3. GREEN: remove V1-only plugin/identity/catalogue/config/schema/runtime/status/conformance/activation producers/readers and active exports; update actual generation, integration, package and proof selectors. Retain shared codec/dispatcher/process/model/content/sealed owners still used by V2 or other hosts. Previously copied external V1 profile assets remain untouched; no V1 classifier/cleanup layer is added and no command claims they were disabled, migrated or removed. Retired V1 evidence is excluded from current protection; no old binary execution or external-file deletion is required. Keep schema-format v1 markers that are not OpenCode V1 host support. Normal public install returns actionable admission-unavailable until current V2 admission is implemented; retain existing internal nativeV2 selected-candidate staging for bounded proof. No new wrapper/service/compatibility layer, automatic network install or V2 guard relaxation.
4. Retire V1-only tests, helpers and runner requirements only after removing their active implementation; preserve their prior bytes in history. Recompute the exact required case population from the amended canonical feature/population policy and record removed case identities with reasons. Update affected step wiring and current scenario/ledger names without manufacturing RED/GREEN annotations. Keep all remaining other-host cases, V2 registration required/optional controls, worker fresh-context/forbidden, commands, guides/helpers, Write/Edit and Bash allowed/denied boundaries. Unknown V2 Patch remains unproved.
5. Positive component controls: reuse actual SDK setup/callback, V2 enrollment/native activation/sealed status, tool-codec, dispatcher, lifecycle/config preservation and other-host tests. Private installed fixtures prove current canonical decisions/effects; stubs do not prove native delivery or customer admission. Root later builds a fresh immutable current candidate and runs unchanged retained V2 probes plus revised complete V2 population; authors do not run actual native/model/fullsuite.
6. Preserve the full locked audit and narrow repair outcomes: exact SDK2.0.32/Effect4.0.1 lock identity, current two moderate glob/minimatch risks open, no suppression/risk acceptance. Retirement removes only dependencies actually made unused by removal; no broader upgrade.
7. REFACTOR/verification: normal scripts/dev scoped types/lint/format, all-five generation and parity, inspect/explain lifecycle result SHA changes caused by intentional retirement. No generated hand edits. Normal independent current-source QA includes complete prior findings, user approval, retirement inventory and all source/generated hashes; root commits via normal hooks and verifies review freshness afterward. Pause at a coherent ~400 authored-line checkpoint if necessary; unfinished V1 removal remains explicitly open.

## PR 3 — Remove parallel authoring across the complete shipped inventory

- **Purpose:** make one authoritative content/policy edit reach every host.
- **Retained bounded amendments:** normal Claude stream confirmation, canonical
  testing payload and invocation-harness corrections are implemented; the broader
  slice's owner/disposition/adoption obligations remain incomplete.
- **Boundary:** complete discovered content and handler inventory, all host
  dispositions, shared owner adoption, generator/architecture checks and
  before/after ownership evidence, including TBU2.R3's native Codex invocation
  projection, bounded existing SessionStart essential delivery and all ten required
  cases. Keep live native customer cutover ineligible. The current bounded
  supplement above is PR 3 work; interim checkpoints do not complete this slice.
- **Prerequisites:** PR 1 — Prove native Cursor delivery without changing default authority;
  PR 2 — Prove native OpenCode V2 and retire V1.
- **Proof:** native-claude, repository-boundaries, repository-current, headless-propagation, owner-delta,
  owner-current, policy-options, codex-startup-essential, codex-internal-workflow-wiring,
  native-codex-internal-workflows and existing-regressions. Fixture mutations diagnose mechanisms;
  repository-current and owner-current prove the actual repository's adoption.
- **Completion signal:** every source facet and configured handler has exactly one
  owner and complete lane dispositions; the existing shared-policy and shared-skill
  changes propagate without per-host authored edits; all deliberate drift/bypass
  mutations fail for their named reason and pass after repair. Recorded owner
  deltas identify removed independent maintenance, not fewer emitted files.
  All ten TBU2.R3 cases must also pass through their named actual boundaries;
  narrower diagnostic or structural results cannot complete that amendment.
- **Relies on an unmerged successor:** no. Current default deliveries use the
  consolidated sources and remain supported; new native mechanisms stay
  ineligible until admission, rather than needing a successor to be safe.

PR 3 owns `headless-propagation`. Extend the existing runner and retained
controller for a registry-derived non-IDE diagnostic. Prove the five exact
lanes, same-installation policy/resource/settings effects, supported Claude
and Codex continuation, stale-lane refusal and normal repair. The new
`headless-qualification.test.ts` runner-boundary tests begin here with the
propagation fixture and expand in PR 4. The full public propagation proof
keeps its current required population and refusal.

### Tasks and tests

Before PR3 completion, execute every named retained contributor proof for the completed harness/preparation/checked-cd/literal-grouping/validation/output controls in the Proof specifications against current source; their former build chronology is historical. A proof command, not archive prose, closes each corresponding checklist item. Fresh current native groups remain independently required.

1. RED: add packages/cli/tests/host-contract/repository-boundaries.test.ts using
   disposable source trees and the real required repository check. Seed an
   independently maintained intended-facet fixture from the accepted baseline
   and compare exact sets against source discovery, configured handlers,
   declarations and generated outputs. Run
   ../../scripts/dev bun run test tests/host-contract/repository-boundaries.test.ts
   from packages/cli. Expected failure names the missing current facet or
   competing owner, not an import or fixture setup failure.
2. GREEN: migrate the full canonical graph, including every actual skill,
   reference, guide, handbook, command, worker and helper. Discover the complete
   SETTINGS_HOOKS, CURSOR_HOOKS, Codex and the sole current OpenCode V2 dispatch inventories,
   including SessionEnd, async/rewake and shell facets. Stable shared IDs map to
   existing decision owners; every supported lane has an explicit disposition.
   The independent fixture is a test oracle, not a second per-host production
   catalogue or a place to copy workflow text.
3. Consolidate the concrete duplicate paths named in impl-plan.md: equivalent
   renderer lists/resource rewrites, OpenCode calling Codex rendering, and Codex
   adapter-local intake predicates. Replace independent predicates with calls
   to their existing shared owner, preserving workflow semantics and public
   command result/exit meanings.
4. For each host route, write a denied and an allowed behavioral control through
   its installed dispatch boundary before removing its old owner. Add mutation
   controls for missing disposition, new unclassified component/handler, second
   owner, bypass route and stale derived output. Assert exact rejection and
   successful restoration through the same public check process.
   Own the Claude exact-host controls here, before retiring its shared-policy
   path. Add the `native-claude` group to the required runner and extend
   host-contract.live.test.ts with fixture `claude-2.1.319-installed-contract`:
   isolated authenticated profile, actual generated native Claude plugin, trusted
   package registration and synthetic project with unfinished ticket/config. Reuse
   the native process/discovery mechanics of claude-plugin-discovery.live.test.ts;
   never use the global newer Claude as the target. Run
   scripts/dev bun packages/cli/scripts/run-host-contract-proof.ts --proof native-claude --require-targets.
   Required case IDs: claude-2.1.319-denied-write, claude-2.1.319-allowed-write,
   claude-2.1.319-catalogue-helper, claude-2.1.319-bounded-continuation. Each drives
   a real native Agent turn: denied sentinel stays absent with the policy reason;
   allowed sentinel appears; canonical workflow/guide/helper markers resolve from
   the installed package; a rejected completion produces another host turn in
   the same invocation up to the actual configured bound. Missing behavior exits
   2 with DENIED_SIDE_EFFECT_OBSERVED, ALLOWED_SIDE_EFFECT_MISSING,
   NATIVE_HELPER_ORIGIN_MISMATCH or HOST_CONTINUATION_MISSING respectively. Valid
   setup plus all four current-payload native observations yields exit 0. Missing
   executable/trust/auth is unavailable (3), not a pass or product RED. If baseline
   already satisfies a case, retain it as regression proof; do not invent RED.
   All-hosts requires these four IDs and PR 4 declaration admission consumes their
   originating exact-host receipts, rerun after final shipped payload changes.
5. RED/GREEN for policy-options: create
   packages/cli/tests/host-contract/policy-options.test.ts and the
   documented-option-composition fixture. Run
   ../../scripts/dev bun run test tests/host-contract/policy-options.test.ts
   from packages/cli. The fixture supplies real synthetic ticket/config files
   for terminalHandoffCorrection, architectureReviewGate, crossModelReview and
   designApprovalGate, their valid values and meaningful combined settings.
   Resolve and execute the actual installed hook command from the binding,
   feeding the declared pre-action/stop protocol; do not inject a policy result.
   This Integration proof is the helper subprocess/shared-owner boundary, not
   an installed-host claim. Expected RED is a dropped option, wrong enabled
   guarantee/bound, or adapter-specific predicate deciding instead of the shared
   owner. GREEN asserts the documented allow/deny/context/continuation result
   and actual configured guarantee for each fixture; supported non-default
   combinations must not require customer conformance. Existing passing cases
   are characterization, never fabricated RED.
   Mutate one adapter-local option predicate and one option-dropping route in
   disposable copies: the actual repository-boundaries process must exit 2
   naming the bypass, then return 0 after restoration. The propagation group
   additionally invokes real exact-version hosts with these changed policy
   inputs and observes the resulting guard outcome without adapter edits.
   Final ranking/permitted-fallback status scenarios belong to PR 4's selection
   cases below, because those require PR 4's real evidence admission reader.
6. Complete packages/cli/tests/host-contract/propagation.live.test.ts and the existing propagation runner on SAME retained installations. Policy-only preserves resource bytes; separately skill/guide/helper-only preserves policy. Require actual native permission/reason/allowed effects and documented nondefault option outcomes with exact session/runtime/helper provenance. Continuation/cap applies only on supported Claude/Codex/IDE boundaries, no Cursor/OpenCode CLI Stop claim. Use existing source prep/generators/reconciliation/controllers, no expected-label observations. The shared architecture-owner repair and per-lane qualification above precede completion of these settings; do not mark the existing failing port GREEN from option/config echo. Then mutate only the existing canonical verification-marker policy,
   refresh normally without a host list and invoke the five non-IDE deliveries. XHMWSC owns the real seven-delivery run.
   Repeat for one canonical skill plus referenced guide/helper. Leave one lane
   stale as a negative control; completion must name that exact lane. Restore
   fixture inputs, refresh and prove all rows pass.
7. RED: create packages/cli/tests/host-contract/owner-inventory.test.ts. Build
   committed baseline/candidate trees in disposable Git fixtures using the
   independently intended owner/facet mapping. Invoke the real repository
   check/capture entrypoint at packages/cli/scripts/check-host-contract.ts with
   --owner-delta, --baseline, --candidate and --json (commit identities are fixture
   inputs, never caller-supplied savings). Run owner-delta:
   ../../scripts/dev bun run test tests/host-contract/owner-inventory.test.ts
   from packages/cli. Before GREEN the expected failure is missing/incorrect
   retired-owner output or acceptance of a retained competing owner. Assert
   exact retired owner IDs and retained mechanical translations against the
   independent oracle, producing exit 0 only for the matching consolidated
   candidate. A candidate retaining the old independently authored predicate,
   even with the new interface present, must exit 2 and name that competing
   owner. Caller-supplied savings/owner assertions and a file-count-only claim
   must exit 2 with an invalid evidence/input finding. A command/setup failure
   does not count as this RED.
8. GREEN: implement the check/capture entrypoint over committed source graphs and
   the trusted sealed owner writer, never over caller-authored success fields.
   Add mutation/repair pairs: retain the old independent source, reject it for
   the expected competing-owner ID, then remove it and observe the exact owner
   delta. Preserve necessary generated/runtime translations and user assets.
   Run owner-delta and repository-boundaries to prove both the primary report
   boundary and completion rejection, not a trivial standalone test.
9. Capture the real baseline f48275b5e616010f3ce76bf5baf7329603f9ac57 and
   actual current committed source tree through that controller. Retain sealed
   before/after graph, oracle and owner-set identities. CI/review recomputes
   this exact delta from committed trees instead of authenticating another
   profile's copied HMAC receipt. Link captures/check identity in the ticket.
   For owner-current, start in the candidate repository root and run `"$SAFEWORD_REVIEWED_CHECKOUT/scripts/dev" bun "$SAFEWORD_REVIEWED_CHECKOUT/packages/cli/scripts/check-host-contract.ts" --owner-delta --baseline f48275b5e616010f3ce76bf5baf7329603f9ac57 --candidate HEAD --json`. Set `SAFEWORD_REVIEWED_CHECKOUT` to the separate full source checkout containing the independently reviewed checker and expected data. Verify generated packages with the ordinary repository check.
   Resolve HEAD to an immutable commit before capture and retain that identity.
   Require exit 0 and the independently expected exact retired-owner set,
   including codex.intake.required-fields (codex-hook.ts missingIntakeFields and
   its private required-field predicate), opencode.catalogue.codex-renderer-authority
   (OpenCode's generateCodexPluginAssets dependency) and
   opencode.catalogue.cursor-command-authority (Cursor-owned command catalogue
   used as OpenCode's authoring authority). The complete intended-facet oracle
   covers every additional consolidated owner; this list is not an upper bound.
   Necessary host codecs remain explicitly retained. A missing expected retired
   owner, retained competing predicate or incomplete baseline exits 2. This is
   the actual committed repository, not just a synthetic fixture pair.
   Also run repository-current against the actual unmutated working tree:
   scripts/dev bun packages/cli/scripts/check-host-contract.ts --json.
   Exit 0 requires complete actual source/handler discovery, exact lane
   dispositions, sole policy ownership and current generated projections.
   Missing current facets or competing current policy exit 2 with named IDs.
   Keep the fixture mutation tests as supporting diagnosis, never substitute
   their passes for these two actual-repository command receipts.
10. REFACTOR: delete retired independent authoring paths and tighten imports;
    do not delete necessary generated copies or retained shared compatibility
    resources. Run repository-boundaries, propagation and owner-delta, regenerate
    all surfaces, then perform per-slice verification.

