# Test Definitions: Resolve disputed plan findings without review loops

Feature source: `features/resolve-disputed-plan-findings.feature`

OpenCode CLI/TUI/Desktop delivery and proof are excluded by the user's 2026-11-14 decision (#7491). The three OpenCode example rows were removed from the active outlines. Review added the exhausted-classification fallback example; all 27 scenario headings remain unchecked. Historical RED, failures and 33 deferred cases are unchanged.

test-definitions.md is the R/G/R ledger. The previous unchecked ledger is preserved in `historical-test-definitions.md`.

## Scenario evidence cross-reference

These receipts cover individual examples. The full-scenario checkboxes, historical RED and failure records, and 33 deferred cases remain as recorded. Cursor local and Cloud Agents follow-up is tracked in [XCJY86](../XCJY86-verify-cursor-dispute-recovery/ticket.md).

| Scenario and example | Evidence |
| --- | --- |
| A blocking label no longer blocks after independent optional classification | [Executable RED](proof/2026-11-22-offline-classification-executable-red.json), [GREEN regressions](proof/2026-11-22-offline-classifier-regressions.log) |
| Headless run and later-session recovery, local Codex | [Producer](proof/2026-11-21-task7-codex-producer-fixture-env/manifest.json), [fresh consumer](proof/2026-11-21-task7-codex-consumer/manifest.json) |
| Headless run and later-session recovery, local Claude Code | [Producer and fresh consumer](proof/2026-11-22-native-headless-recovery.json) |
| An available user resolves the pending choice, recorded decline | [Native confirmations and CLI verification](verify.md#codex-and-claude-code-interactive-scope-decline-and-correctness) |
| A correction requires a fresh passing verdict before approval, absent verdict, generic pass and explicit resolution | [Admission integration tests](../../../packages/cli/tests/integration/planning-dispute-admission.test.ts#L654), [regressions](proof/2026-11-22-offline-classifier-regressions.log) |

## Rule: plan-implementability.TBU5.26FK42.R1 — An originating reviewer cannot be the sole adjudicator of its disputed finding

### Scenario: A reviewer cannot unilaterally settle its own disputed finding

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: Exhausted classification routes cannot reuse the originating reviewer

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: Missing reviewer provenance prevents adjudication

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: A fresh adjudicator can settle optional classification

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

## Rule: plan-implementability.TBU5.26FK42.R2 — Disagreements have explicit effects on progress and user-owned scope

### Scenario: Nonblocking advice can be disputed without stopping progress

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: An unsupported dispute class is refused

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: A disputed blocking finding remains unapproved

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: A disagreement without supporting evidence is refused

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: Unrelated work continues while a blocking finding is unresolved

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: Every change to accepted product scope belongs to the user

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: Correcting an in-scope omission does not change scope

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: Provenance determines review currency

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: A currency dispute is settled by provenance rather than either party

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

## Rule: plan-implementability.TBU5.26FK42.R3 — A disputed optional classification cannot make unaccepted advice blocking

### Scenario: A disputed optional classification follows the existing nonblocking rule

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: A blocking label no longer blocks after independent optional classification

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: An adjudicator cannot make unaccepted scope required

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: A genuine in-scope defect cannot be dismissed as optional advice

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: Calling a blocking in-scope finding optional does not approve the plan

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: Accepted unfinished scope blocks the plan gate

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

## Rule: plan-implementability.TBU5.26FK42.R4 — Headless work records pending decisions without inventing approval

### Scenario: A headless run returns promptly with a pending decision

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: A later session recovers the pending decision

2026-11-16 corrected executable-RED review ca0022ad-bfd1-47d6-845e-aee54eb9721d
attests the intended missing durable pending disposition (matched literal, exit 1,
no timeout). Independent review remains blocked on reviewer authentication, with
no verdict or GREEN authority. Full result: `2026-11-16-corrected-executable-red.json`.
Earlier lock, EPERM and unreviewed run records remain historical evidence.

2026-11-16 local persistence RED observed: corrected sandbox-compatible fixture fails
on `missing durable pending disposition`. Review 7b142a46-d0a0-4b6f-9b3a-e9f8fbf5e609
remains blocked with no independent verdict; its attested run predates the fixture
correction and failed on EPERM. See `2026-11-16-persistence-red-evidence.json` and
`2026-11-16-executable-red-failure.json`. No full-scenario RED completion or GREEN
is claimed, and native recovery remains unproven.

Task 1 local process-survival proof: `packages/cli/tests/integration/planning-dispute-persistence.test.ts`.
2026-11-14 runs exited 75 while waiting for the shared package-test lock (60 seconds,
then ten minutes); neither started a test. RED is unproven and no executable-RED
review was dispatched. This proof cannot satisfy reclaimed-cloud recovery or the
Execution Plan's native-handoff checkpoint.

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: An available user resolves the pending choice

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: Headless unresolved correctness is not reported as approval

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

## Rule: plan-implementability.TBU5.26FK42.R5 — A fresh review follows material correction, not silent redispatch

### Scenario: Every supported disagreement records a disposition and recovery action

Lower-level proof enumerates every supported dispute class and its typed
disposition and recovery action, including unsupported-class refusal.

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: A correction requires a fresh passing verdict before approval

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: A review request distinguishes correction from retry

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: Later material corrections remain eligible for review

Lower-level proof must vary the number of prior materially corrected passes,
including large values, and verify no pass-count cap prevents fresh review.

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

## Local persistence evidence

This records the first local producer/consumer substep, not completion of the
multi-host recovery outline. All full-scenario checkboxes above remain unchecked.

| Step | Evidence | Limit |
| --- | --- | --- |
| RED | 3fb417805; current cross-agent Claude receipt 4000a6bb-7f86-4680-8f75-e51253c82b00 | Intended missing durable pending disposition through the real CLI; simulated reviewer process |
| GREEN | 032f5525b; 80/80 tests in the four targeted suites; typecheck and focused lint pass | Legacy no-input persistence only; explicit routing, broader key checks and admission proof remain outstanding |
| Refactoring assessment | Reused the existing atomic writer and identity owner; additional extraction skipped after lint cleanup | No full-feature refactor completion claimed |
| Native checkpoint | Missing; execution Task 3 remains required before Tasks 4–8 or the prescribed design reassessment | Main-based isolated plugin has not been overwritten with feature code; no native/cloud or NTB proof supplied |

## Local routing evidence

This records the origin-only classification increment, not all R1 routing or
the complete feature. The selected reviewed scenario block above is preserved.

| Step | Evidence | Limit |
| --- | --- | --- |
| RED | 3ec1eb7e6; current cross-agent Claude Opus receipt 10b04c7e-9e5b-4077-86c1-352966a52d01 verified before GREEN | Real CLI, simulated external reviewer; unsupported --dispute-class was the attested intended missing behavior |
| GREEN | 17b4bb2d0; 81/81 targeted tests, final 2/2 persistence/routing checks, lint and typecheck pass | Only optional-classification pending fallback; eligible classification, other classes and admission remain incomplete |
| Refactoring assessment | Input validation extracted to satisfy cognitive-complexity lint; no additional abstraction needed | Not full scenario or feature completion |
| Review limits | Preserve legacy-proof, route-use, persisted-classification, approval and single-action warnings | No full-checkpoint approval; 75f7a532 was stale and remains evidence only |

## Local blocking-dispute evidence

Incremental Task 4 proof only; admission, fresh classification, scope decisions,
native partitions and all full-scenario checkboxes remain incomplete.

| Step | Evidence | Limit |
| --- | --- | --- |
| RED | ac7f37c35; cross-agent Claude Opus receipt 0b11e6f5-5357-48fa-8792-07de91ad0568 verified current before GREEN | Both correctness/relevance rows reach intended unsupported-class failure at the real CLI |
| GREEN | 490507343; final-source regression 83/83 across five suites, typecheck and focused lint pass | Durable unresolved-blocking with no arbitration or approval; fresh admission and correction-map enforcement are later work |
| Refactoring assessment | Lint-driven extraction of pending messages and typed disposition validation; further abstraction skipped | Existing atomic writer and identity projection remain the owners; no full-feature refactor claim |
| Reviewer proof repairs | fb048a178; 3/3 routing tests pass | Fixture explicitly leaves only origin-family routing; unchanged reviewer invocation log and exactly one durable pending-classification record are asserted; no eligible-classifier success is claimed |
| Historical runs | Sandbox 51 passed/32 EPERM failures; first native 83/83 with stale-build warning preserved; final rebuilt 83/83 without warning | No failed or stale-build run was silently replaced or counted as final-source proof |

## Local advice and scope evidence

| Step | Evidence | Limit |
| --- | --- | --- |
| RED | b783e2715; native cross-agent Claude Opus receipt 589f39a0-7015-479d-a131-daec72a5f96d verified current | Only nonblocking-advice and scope failed; the three older passing tests earn no new RED credit |
| GREEN | 7a282deb1; 5/5 routing tests and 100/100 checks across seven suites; lint/typecheck/format pass | Both new rows reach all repeat assertions for the first time at GREEN: healthy/0 for advice, action_required/2 for pending scope; bytes/action identical and no duplicate record |
| Public tokens | CLI help plus customer reference/workflow use nonblocking-advice, scope, optional-classification, correctness and relevance; generated reference and documentation contract pass | No claim that fresh classification, interactive scope acceptance or full admission is implemented |
| Refactoring assessment | Reused response/writer and typed bookkeeping projection; no additional abstraction warranted after lint cleanup | Full-scenario and feature refactoring remain incomplete |
| Contention | PID5193 targeted attempt and PID17629 regression attempt exited75 with no test started; original logs retained | Neither counts as RED or GREEN; successor wrappers acquired the normal shared lock |
| Existing input controls | 1956ec955; 8/8 routing tests pass with unsupported-class, missing-evidence and blank-reason refusals | Pre-existing passing behavior, no new RED credit; the retained blank-reason authoring error was a wrong private/public error-code expectation, not a product defect |

## Local fresh-classifier evidence

| Step | Evidence | Limit |
| --- | --- | --- |
| RED | af61ada4c; current cross-agent Claude receipt 15ac70a2-292a-4f89-946b-e89e4c67cfa6 verified before production and after RED commit | Only one fresh-classifier row failed; eight passes are earlier coverage |
| GREEN | b5faa21dc; 9/9 routing tests and 248/248 targeted regression/CLI/job/packet/route/doc tests; lint/typecheck pass | Authenticated eligible classification of original warning/info only; originally blocking labels and admission remain incomplete |
| Warning controls | c9dc789de; 12/12 routing tests pass | Exact varied returned reasons, error/in-scope output not optional, unavailable Codex cannot fall back to origin Claude; no new RED credit or full R3 gate claim |
| Refactoring assessment | Lint-driven response/authentication/recovery helpers retain one atomic writer and existing job/identity owners; no further abstraction warranted | No full-feature refactor completion |
| Admission refresh | 785fb44d-bbcb-43fd-9f43-af73364ddb2d, accepted reduced Codex review after complete 72-chunk read and receipt-specific stamp | Earlier 9be44336 unread-context rejection and generic-stamp assurance failure remain preserved; no independent planning or phase advance claim |


## Local unchanged-retry evidence

Task 5 increment only. Full R5 correction/admission and every full-scenario
checkbox remain incomplete. The selected scenario block is unchanged.

| Step | Evidence | Limit |
| --- | --- | --- |
| RED | 449dbb1d9; cross-agent Claude receipt 32d14694-1d3b-484b-acd7-49bfede980e2 verified current before GREEN | Two unchanged-input rows, with and without logged disagreement; real CLI, simulated external reviewer |
| GREEN | 5237ddab3; initial 2/2, serial admission/routing/persistence 15/15, rebuilt frozen-source planning/job/packet regressions 210/210; lint/typecheck/format pass | Refuses redispatch against the same bound inputs and names finding, origin and author correction; cosmetic/unrelated changes and fresh per-finding verdict enforcement remain outstanding |
| Refactoring assessment | Reused authenticated jobs and planning identity; lint-driven reservation/history helpers; no further abstraction needed | No new store, pass counter, cap, route or qualification change |
| Historical attempts | Exact no-test-started 57e797b1 receipt retained; parallel 13/15 run, sandbox EPERM/process failures and first normal-access stale-build rejection preserved in proof/ | None counts as final GREEN or additional RED; final wrapper rebuilt with frozen source |
| Reviewer warnings | a500f0d24; exact owner/origin/author/action/finding assertions plus CLI catalog/doc contract pass 17/17 | Existing passing guards strengthened after GREEN; no new RED credit |


## Local correction-evidence attempt

Uncommitted Task5 proof only; no new RED credit or GREEN authority.

| Step | Evidence | Limit |
| --- | --- | --- |
| Intended failure | Executable attestation 5e26578c-e33e-4c46-8778-4b595664934e: exit1, matched literal, no timeout/signal; two cosmetic/unrelated failures, two existing passes | Actual reviewer processes could not authenticate; independence none and public gate blocked |
| Frozen snapshot | All15 declared proof/support/context hashes unchanged through result read | No full-checkpoint dispatch or new production change |
| Required continuation | Matching signed-in native host runs /tmp/26fk42-native-correction-evidence-red-review.sh normally and supplies current cross-agent approval | No repeated login, executable-RED escalation, consumed-review retries or route changes |


## Local correction-evidence GREEN

Task5 increment only; all full-scenario checkboxes remain unchecked.

| Step | Evidence | Limit |
| --- | --- | --- |
| RED | 1f503ee8f; current cross-agent Claude receipt2e2ea3f5-f255-4a03-9a96-eb70057fc521 verified before production | Only presentation-only and unrelated edits earn new RED; the two unchanged-input passes retain their earlier history |
| GREEN | ef1ff4a11; final focused34/34, broader230/230 after scope repair, typecheck/lint/format pass | Authenticated prior decision snapshot and exact per-finding before/after evidence qualify fresh evaluation; semantic resolution and admission remain incomplete |
| Reviewer controls | 77147b329; permanent real-correction and unrelated-context controls, plus origin assertion, pass21/21 with CLI contracts | Controls were passing verification after implementation, not new RED transitions; real correction still receives unresolved changes_requested, never approval from the record |
| Regression repair | First broader run226/230 preserved. Four undisputed Execution-discovery findings were wrongly subject to the new rule; narrowed it to recorded disputes and same suites pass230/230 without fixture changes | No scope/route/qualification change; ordinary repaired review remains available |
| Refactoring assessment | One existing job store and one identity/parser owner; small lint-driven helpers and no further abstraction | No full-feature refactor completion |
| Next proof | New author run: generic fresh pass permits approve-plan while prior blocker is unresolved, exit0 instead of2; six existing tests pass | No independent RED approval or production fix for admission yet |


## Local fresh-verdict admission attempt

No new RED credit or GREEN authority; all full-scenario checkboxes stay unchecked.

| Step | Evidence | Limit |
| --- | --- | --- |
| Intended failure | d085bdf2-de6d-4ddb-814b-37f19b162919: actual approve-plan advances with unresolved prior blocker after generic current pass; exit1, no timeout/signal, expected literal matched; one failure/six existing passes | Authenticated job and exact existing fixture stamps; only external reviewer simulated; no independent verdict |
| Gate | Current executable-RED gate blocked; Claude processes not_authenticated, other consumed routes did not produce approval | Current reduced coding authorization is not RED approval; no admission production fix or RED commit |
| Frozen snapshot | All19 proof/support/context inputs unchanged through result read | No full-checkpoint dispatch or blind retry |
| Required continuation | /tmp/26fk42-native-fresh-verdict-admission-red-review.sh through matching signed-in native host normal tooling, then verify its current cross-agent receipt | No repeated login, executable-RED escalation, policy/route/qualification change or scope change |


## Local admission binding repair — current recovery state

Historical attempts above remain unchanged. Original RED0b6d57431 and Claude339
approval are retained; mutable production context correctly made that approval
stale during GREEN. Repair e0c111c91 uses immutable historical source context.
Re-attestation052d7307 executes nine tests: one intended failure/eight passes,
exit1 without timeout/signal, matched literal; all22 frozen inputs unchanged
through result read. Reviewer authentication unavailable; current RED gate blocked.
No passing control is new RED credit. Prototype8/8 remains local verification,
not GREEN completion. Current phase-admission is RED baseline; saved GREEN source
and exact recovery command are in the latest continuation. Execution899 is
accepted/stamped reduced; coding authorization remains authorized. All full-scenario
checkboxes remain unchecked; native/human proof and historical missing RED remain.


## Local admission GREEN slice

| Step | Evidence | Limit |
| --- | --- | --- |
| RED authority | Current cross-agent Claude c4d4e89e verified before restoring prototype; all22 frozen inputs unchanged | Prior339 is stale historical approval,052/d085 failed authentication retained |
| GREEN implementation | fd4fa6228; actual nine-test admission suite9/9, typecheck/lint and normal hooks pass | Local CLI with simulated external reviewer; no native or judgment-quality proof |
| Shared admission | Existing signed job owns per-finding judgment; Implementation and Execution admission reuse one helper | Generic approval cannot clear omitted blocker; no new store/counter/route |
| Refactor assessment | Existing owner/helper extractions sufficient; no further abstraction justified | Not full-feature refactor completion |
| Regressions | First wrapper exit75, no tests started; single600000ms retry queued | Await terminal result; no GREEN claim for queued tests |
| Remaining proof | Task5 full row/count/isolation obligations, Task6 recovery controls, Task7/8 native/human/final proof | All27 full-scenario checkboxes remain unchecked |


## Shared-test monitoring result after admission GREEN

Broader regression attempts60s/600s/600s each exited75 without starting tests.
Live shared owner changed58440→78506 in intelligent-matsumoto-f06641. Full output
retained; no broad GREEN credit and no own test process remains running. New
Task6 contention/recovery control is unexecuted/uncommitted in the existing
persistence suite. Resume exact guarded serial command from latest continuation
after shared owner finishes. All27 full-scenario checkboxes remain unchecked.
