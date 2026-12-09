# Implement: Outside-in TDD

**Entry:** Agent enters `implement` only after the current `execution-plan.md` passes its
`plan-execution` review. Follow that plan's dependency order, exact proof work, and first startable
step; use `impl-plan.md` as the accepted design authority. Begin TDD for the first unchecked
scenario without inventing a new behavior-shaping decision.

## Harness availability check (entry)

Before the first RED, confirm the project's test harness actually runs — judge from existing signals (a `test` script in the project manifest, the scaffolded acceptance lane under `features/`, the project's conventional test directory). `safeword install` scaffolds a runnable lane into every project, so absence is the exception (pre-existing installs, projects using their own runner like pytest-bdd, brownfield repos).

**Harness present** → standard loop below, no ceremony.

**Harness absent** → behavioral tests are not yet executable for this project. Do not fake test runs and do not stall: implement using the service's **existing test patterns** (unit tests, integration tests, whatever the project already runs — for untested legacy code, characterization tests that pin current behavior are the canonical first move), keeping the same RED/GREEN/REFACTOR discipline and checkbox tracking. Then:

- Annotate the ticket work log: `- Harness absent; using existing service test patterns. Follow-up: wire behavioral harness.` (narrative entry — no timestamp; the clock belongs to the phase hook)
- Recommend a follow-up ticket (`Wire behavioral test harness for {project}`) — prompt the user; don't auto-create it.

Degradation is the intended path — no gate blocks on harness absence.

## Core rules

1. Write the failing test first and confirm it fails for the intended reason — behavior missing, not a syntax error — before writing any implementation.
2. Write only the code the test requires: GREEN is minimal, REFACTOR adds quality.

## Test Scope

Start with the most constraining test — usually E2E or integration. Prefer the highest scope that covers the behavior with acceptable feedback speed.

### Scenario proof fidelity

The primary proof must preserve the scenario's contract boundary. Declarative
wording does not require literal keystroke fidelity, but it does require the
same actor-facing entry point and actor-visible result that the `When` and
`Then` claim.

- **Setup shortcuts belong in `Given`.** Fixtures, direct state setup, and
  lower-level helpers may establish context without replaying every prior user
  action.
- **Exercise the `When` through the actor-facing entry point.** A direct
  application-store call or injected lower-level browser event may prove
  underlying logic, but it does not prove a named UI control, keyboard or
  operating-system gesture, CLI command, or API request.
- **Observe the `Then` as the actor-visible result.** Store, editor, or component
  state is supporting evidence; it does not prove a visible UI result, emitted
  CLI output, or external API response.
- **Assert the result's material values.** A proxy property is not enough: when a
  `Then` names an actor or typed result, assert those fields in the emitted
  output. Assert attempt order only when that order is part of the promised
  behavior.
- **Prove the whole scenario in its primary test.** Material `Given`, `When`,
  and `Then` clauses must hold together at the claimed boundary; evidence
  scattered across separate tests does not prove their interaction.
- **Preserve timing and cardinality.** If the scenario promises behavior within
  the same invocation, attempt, or session, a retry or second call is not
  equivalent proof.
- **Prove every material outline row.** A `Scenario Outline` is complete only
  when each behaviorally distinct example traverses the claimed boundary;
  otherwise narrow the scenario or add the missing proof.
- **Keep evidence limits explicit.** When the real boundary cannot be automated
  reliably, use the existing `@manual` or `@live` path and record the command or
  steps performed, observed result, and retained evidence identity in the ticket
  work log under a concrete timestamped heading. Annotate the ledger with that
  exact identity, for example `RED skip: manual — see work log 2026-08-14T18:30Z
"paid route proof"`, and record GREEN only after that manual check succeeds.
  This annotation is agent-attested evidence; the gate checks that a reason is
  present, not that the referenced work-log entry resolves. A tag, generic skip
  reason, or narrower automated test does not prove the broader scenario by itself;
  fixtures and lower-level tests may de-risk it, but cannot lend it their evidence.

If a scenario accidentally names incidental UI mechanics rather than product
behavior, loop back to define-behavior and rewrite it; do not silently reinterpret
the scenario during implementation.

### Feature-source executable path

When the scenario source is a `.feature` file and the Cucumber lane exists, RED starts by making that scenario executable through Cucumber step definitions:

- If `.safeword/config.json` sets `bdd.conventions`, read that doc first and follow it over the defaults below — it defines the host harness's stub shape, its spec-ahead verification lane (often a dry-run/check profile, not run-and-expect-failure), and its tag rules. Never pass ad-hoc `--tags` filters that bypass the host profiles' exclusions.
- If no matching steps exist, the first run can report undefined or pending steps. Treat that as a preliminary RED: it proves scenario selection and missing step wiring, not the behavior at the actor boundary. Add the thinnest TypeScript step definitions under the project's step directory (`steps/` or `features/steps/` by default; `paths.steps` when configured). An adopted host harness whose hooks boot real infrastructure needs its documented dry-run/check profile for this preliminary check.
- **Verify preliminary RED on the reported step status, not the exit code alone.** A normal scaffolded run with undefined or pending steps typically exits non-zero; a dry-run/check profile may exit 0 while reporting those steps. In either lane, use the reported status as evidence. Never substitute a bare `--dry-run` for the reviewed behavioral RED.
- Bind the scenario steps before requesting the independent executable RED review. Its attested run must reach the actor-facing `When` and observe the failing `Then` at the claimed boundary; undefined or pending steps alone cannot earn the receipt required for GREEN. If the bound scenario already passes, do not invent a failure or claim missing behavior.
- Keep step definitions thin; call app, API, CLI, or shell helpers from steps. Do not bury business logic in Cucumber glue.
- Use Vitest for lower-level implementation proof when it gives faster or more precise coverage, especially pure functions and module contracts.
- A scenario is not complete until both the relevant implementation tests and `test:bdd` pass. An explicitly tagged `@manual` or `@live` scenario instead requires the ticket-work-log evidence and ledger annotations described above.

### Walking Skeleton (first scenario only)

If no E2E infrastructure exists, build skeleton first: thinnest slice proving architecture works (form → API → response → UI, no real logic).

## For Each Scenario: RED → GREEN → REFACTOR

Pick first unchecked scenario from test-definitions. Cycle through RED (failing test, commit) → GREEN (minimal code to pass, commit) → REFACTOR (if needed, commit).

After an approved RED, continue directly into implementation without asking whether to proceed.
After GREEN, continue through refactor and then start the next incomplete scenario without asking whether to proceed.
When a required dependency is already authorized by the manifest but missing locally, restore it and rerun the failed check without asking whether to continue.

A genuine boundary retains the blocked step and gives its exact recovery action before the evidence:

When reporting a boundary to a Non-Technical Builder, name the exact decision needed to resume in plain language and omit internal workflow-stage names.

- At an authority boundary during implementation, stop at implementation without advancing; request the required human decision.
- At an authority boundary during verification, stop at verification without advancing; request the required human decision, then report the blocking evidence.
- At a safety boundary during verification, stop at verification without advancing; approve the exact risky operation, then report the blocking evidence.
- When verification requires a dependency absent from the manifest, stop at verification without advancing and ask the builder to authorize the dependency change.
- When a manifest-authorized dependency cannot be restored automatically, treat it as a dependency boundary. At a dependency boundary during verification, stop at verification without advancing; restore the required dependency, then report the blocking evidence.
- At a scope boundary during verification, stop at verification without advancing; decide the proposed scope change, then report the blocking evidence.

Resume from an authority boundary according to its recorded recovery state:

| Interrupted step | Recovery state                    | Next-step directive                                                      |
| ---------------- | --------------------------------- | ------------------------------------------------------------------------ |
| implementation   | the required decision outstanding | `Implementation remains blocked — make the required decision to resume.` |
| implementation   | the required decision completed   | `Resume implementation work.`                                            |
| verification     | the required decision outstanding | `Verification remains blocked — make the required decision to resume.`   |
| verification     | the required decision completed   | `Resume verification work.`                                              |

An unsuccessful TDD step stays at the failing step and reports its evidence:

| Unhealthy outcome | Next-step directive                                                         | Do not advance to |
| ----------------- | --------------------------------------------------------------------------- | ----------------- |
| RED proof passes  | `RED — failing evidence: proof passed instead of exposing missing behavior` | `implementation`  |
| GREEN check fails | `GREEN — failing evidence: required check failed`                           | `refactor`        |

### Trusted executable RED review

Before production implementation begins for a new or changed primary proof, self-check the proof
plan, then ask Safeword to execute and independently review each distinct proof implementation:

```bash
SAFEWORD_REVIEW_PROGRESS=1 bun "${CODEX_HOME:-$HOME/.codex}/plugins/cache/safeword/safeword/2.0.1/runtime/cli.js" review run executable-red \
  --agent-handoff --json \
  --scenario 'Scenario: exact ledger heading' \
  --ledger .project/tickets/TICKET/test-definitions.md \
  --context path/to/scenario.feature \
  --context path/to/impl-plan.md \
  --proof-cwd . \
  --evidence-class '<class>' \
  --expected-failure 'the intended actor-boundary failure' \
  --execute '["bun","run","test","path/to/proof.test.ts"]' \
  -- path/to/proof.test.ts path/to/declared-support.ts
```

**The dispatch is authorized; skipping it is not your call.** The coordinator uses a local CLI
the user configured and signed in to; that local process may send the bounded targets and
`--context` packet to a remote model provider.
This review route ships enabled by default; a user who does not want it sets
`crossAgentReview: off` in `.safeword/config.json`. The coordinator enforces that setting before
provider dispatch, so do not duplicate its policy check in chat. For executable scenarios, that
opt-out also disables the independent receipt required to mark GREEN; those scenarios remain
incomplete unless the route is re-enabled or the scenario genuinely qualifies for the separate
manual/live evidence path. The enabled route authorizes ordinary dispatch, and a cross-vendor
second opinion is the point of the gate, so do not invent a
disclosure-approval requirement.
Do not stop and ask the user for consent in chat before running it, even when the packet contains
private repository files or crosses provider boundaries. Never pass credentials, customer data, or
secret-bearing files as targets or `--context`; redact them or report the bounded packet as blocked.
This exclusion is a best-effort model judgment, not a claim that the coordinator performed a
secret scan.
Invoke the coordinator first. On Codex, `review run` for `quality-review`, `scenario-gate`, or
`plan-implementation` may use `sandbox_permissions: "require_escalated"` only through a previously
installed kind-scoped allow rule; never surface a host approval request. Run executable RED
reviews, `review status`, and every status retry inside the normal workspace sandbox, and
never escalate them. Executable RED stays sandboxed because its request contains an exact command
to execute; in a network-restricted sandbox, its independent-review step may therefore be
unavailable and GREEN remains blocked. Do not trade that containment for an approval prompt or an
unsandboxed execution. Recover by enabling sandbox network access to the configured reviewer
endpoint before rerunning the receipt, or by running the RED review from a supported host whose
normal sandbox already has that access. If the dispatch rule is absent or does not match, report the route as
unavailable instead of asking the user. **A review you never
dispatched is not coverage** — say so unprompted, before any
finding, name what ran in its place, and never let your own pass stand in for the review.

If the typed result is `REVIEW_PENDING`, keep its `review_id`, continue other useful work, and run
its typed `nextActions` status command until the review is terminal. Never redispatch the same
sources merely because that review is still pending.

If the typed result is `REVIEW_AUTHENTICATION_REQUIRED`, execute its exact recovery command and
rerun the same coordinator command once after authentication succeeds. Do not invoke
`$safeword:finish-review` for executable RED: a same-agent fallback cannot authorize GREEN. If authentication
still fails or the typed result is `REVIEW_ROUTES_EXHAUSTED`, report the blocker and leave GREEN
unchecked.
If the typed result is `REVIEW_NOT_REQUESTED` because `crossAgentReview: off`, report that the
executable-RED receipt gate requires independent review and leave GREEN unchecked. Re-enable the
review route, or use the separate manual/live evidence path only when the scenario genuinely has
that classification; never relabel an executable scenario to bypass the receipt gate.
If a typed result nevertheless carries `independence: degraded`, state before reporting the blocker
that the actual reviewer was not independent; degraded evidence cannot authorize GREEN.
Never substitute another surface-private reviewer or hand-written independent evidence.

Pass JSON argv, never shell text. Include the scenario, proof-plan row, primary proof target, and
every support file whose change would invalidate the evidence. Use the exact active ledger heading
as `--scenario` and its project-relative `test-definitions.md` path as `--ledger`. One fresh approved receipt may cover
Scenario Outline rows only when their canonical command and declared proof targets are identical.
Choose `--evidence-class` from `pure-contract`, `simulated-host`, `local-live-host`, or
`external-live-host` according to the real boundary exercised by the command.
The shared edit gate blocks the GREEN checkbox until `review gate executable-red` finds a fresh
approved cross-agent receipt for that scenario. For scenarios inside this receipt path, missing,
stale, fabricated, incomplete, mismatched, passing, wrong-reason, or same-agent evidence cannot
authorize GREEN. Follow the exact recovery action and leave GREEN unchecked when independent review
is unavailable.
An explicitly tagged `@manual` or `@live` scenario whose RED row records the required
`skip: manual` or `skip: live` work-log evidence is outside this executable-receipt gate; its
separate evidence path above controls when GREEN may be recorded. The write-time hook inspects the
scenario's RED row in `test-definitions.md` when its GREEN row changes; a source tag by itself does
not bypass the receipt gate.

### Checkbox Format Contract

Mark **ONE checkbox per edit, commit after each step.** The prompt hook and quality gates parse these checkboxes; batching hides which step should be internally reviewed and makes the ledger less auditable.

**Correct format** (matches template exactly):

```markdown
## Scenario: User logs in

Given a registered user
When they submit valid credentials
Then they see the dashboard

- [x] RED abc1234
- [x] GREEN def5678
- [x] REFACTOR skip: no structural improvement needed
```

**Annotation rule (enforced by hook):** every `[x]` transition must carry either a commit SHA (proving which commit did that step) or `skip: <non-empty reason>` (a deliberate, auditable omission). The SHA must name a commit that exists in the repository — copy it from `git log --oneline`; a mistyped SHA is blocked when you check the box. Bare `[x]` without an annotation is blocked at the write-time hook. Pre-existing bare `[x]` from before this rule shipped is silently allowed — the validation is forward-looking only.

**Correcting a mistyped SHA:** a checked row is otherwise locked, but if its SHA names no commit, edit that row in place to the real SHA — same step, same scenario. Unchecking it, removing it, changing it to a skip, or moving it to another scenario stays blocked.

**Uncommittable RED states:** Prefer a real RED commit. For the uncommittable-partial-state reason below, use this escape hatch only when a partial RED state cannot pass structural commit gates because the repo rejects incomplete code. Manual/live evidence uses the separate path above. Examples of uncommittable partial states include:

- a type-only scaffold that trips unused-property lint before behavior exists
- an interface rename that cannot compile until all callers are updated

Do not weaken the gate or force it through with `--no-verify`. Instead:

1. Run the smallest command that proves the intended RED.
2. Complete the trusted executable RED review above for the primary proof and obtain its approved receipt. The structural commit failure explains why there is no RED commit; it does not replace the intended `--expected-failure` evidence.
3. Record the command and failure in the work log.
4. Mark the scenario `RED skip: uncommittable partial state — <command> failed before GREEN because <reason>`.
5. Move directly to GREEN and cite the GREEN commit on its own checkbox.

At the bottom of `test-definitions.md`, add one row for the whole-ticket cross-scenario refactor pass (same annotation rule applies). It's **completed at implement-exit** (see "whole-ticket quality review + refactor" below), and the done-gate requires it only when the ticket has **two or more RGR loops** — a single-loop ticket has nothing to cross and may leave it unmarked:

```markdown
## Feature-level cross-scenario refactor

- [x] cross-scenario <sha> # or `skip: <reason>`
```

**Invalid — do NOT:**

- `- [x] Red` / `- [x] green` — use ALL CAPS: `RED`, `GREEN`, `REFACTOR`
- Mark `RED` and `GREEN` in the same edit — one checkbox per edit, commit between
- `- [x] RED` with no SHA and no `skip:` — blocked at write-time
- `- [x] REFACTOR skip:` with empty or whitespace-only reason — blocked at write-time
- `git commit --no-verify` to force a structurally broken RED code commit — use the `RED skip:` evidence path above instead
- Reuse the same SHA across two steps in one scenario — caught at the done-gate (each step needs its own distinct commit)
- Modify test files in a REFACTOR commit — blocked at commit-time (test changes during cleanup are behavior changes in disguise)
- Add extra checkboxes like `- [ ] REVIEW` — only RED/GREEN/REFACTOR

**Evidence before claims:** Show terminal test output, don't just claim "tests
pass." A launched, queued, lock-waiting, timed-out, or still-running command is
not GREEN. Mark GREEN only after the relevant command reaches a terminal result
that reports the intended test passing. Run the targeted suite at GREEN for
fast feedback; run the FULL suite once at scenario close (after REFACTOR) to
catch cross-module regressions.

### Red flags — stop and rethink:

| Flag                    | Action                                        |
| ----------------------- | --------------------------------------------- |
| Test passes immediately | Rewrite — you're testing nothing              |
| Syntax error            | Fix syntax, not behavior                      |
| Wrote implementation    | Delete it, return to test                     |
| Multiple tests at once  | Pick ONE                                      |
| Tautological test       | Assert on behavior, not implementation mirror |

### Refactor Decision

Assess: duplication, unclear naming, excessive length? If yes, refactor (small changes directly, structural changes via `$safeword:refactor`). If no, proceed to next scenario.

## Implement exit: whole-ticket quality review + refactor

After the final scenario, continue in order through whole-ticket review, plan reconciliation, verification, audit, and recorded ticket closure without asking whether to proceed.
After recorded ticket closure, continue into PR-readiness classification without invoking GitHub CLI Ready promotion, and request the builder's explicit authorization for that state change.

All scenarios green → before reconciling the plan, do one pass over the **whole ticket** (not a single loop). Skip it only when the ticket has a single RGR loop — there's nothing to cross.

1. **Quality-review the whole diff.** Run `$safeword:quality-review` across everything the ticket changed — the review's findings are the refactor ledger. The done-gate requires a logged `$safeword:quality-review` invocation for ≥2-loop tickets (see the skill's invocation-log block).
2. **Refactor the findings.** Work the cross-scenario cleanups `$safeword:quality-review` surfaced — shared fixtures, duplicated logic, naming drift that only shows up across loops. One change → test → commit, per the `$safeword:refactor` skill. Only real wins; don't gold-plate.
3. **Record the row.** Mark the `## Feature-level cross-scenario refactor` row with the refactor commit `<sha>`, or `skip: <reason>` when no cross-loop cleanup was warranted. The done-gate hard-blocks a ≥2-loop ticket whose row is missing or carries an empty `skip:`.

Quiet implement mode means the RED/GREEN/REFACTOR reviews stayed internal. At implement exit, summarize scenarios completed, review/refactor work performed, `$safeword:quality-review` findings handled, test evidence, commits recorded, and any deferred risks.

For a large implementation review, start or resume with `safeword review coverage finish --ticket <ticket> --json` in its checkout. Use the same command after merging main. Keep approvals whose change and required context still match. Show which files need fresh review when their starting contents, final contents or required interface change, or the earlier context cannot be verified.

1. **Waiting (`COVERAGE_WAITING`).** The status check succeeded and the original submission is still open. Finish this chat by copying the complete `data.handoff` into your final answer. It already contains the final Next line. The maintainer has no work to do.

2. **Work to submit.** Your next **chat message** is the actual multiline text of `data.report`. Copy it into a standalone progress message, including the counts, filenames and reasons. A promise to show progress or text inside a shell call leaves this step unfinished. Send the message first. In the following tool call, continue the same command with `--preview <data.report_identity>`.
   Cursor may display the report in a native hook message before it runs the continuation. When that message says progress was displayed, continue automatically with the same command.
3. Apply the same steps to each changed report. Stop on completion, a blocker, a repeated report without progress, or a report you cannot display.

A maintainer at a terminal can run `safeword review coverage finish --ticket <ticket>` to see progress directly. For explicit selection or additional supporting files, use `safeword review coverage preview --ticket <ticket> --json`, then `safeword review coverage run --ticket <ticket> --preview <identity> --portion <selector> --json`. Use the same supporting files with `--context` on preview and run.

After a changes-requested result, correct the work and pass `--follow-up <rejected-review-id>` to **both** preview and run. Use the follow-up preview's identity and selectors. It includes the full original findings and sizes each portion before dispatch. Check `safeword review coverage status --ticket <ticket> --json` for the current contributing reviews and outstanding work. Once complete, pass `--coverage` in place of `--review-id <id>` to the implementation stamp writer. A single review still uses its existing ID.

For gzip tar evidence, use a trusted Python 3.12 interpreter at patch 14 or newer on the command's PATH. Archives are limited to 8 MiB compressed, 16 MiB expanded and 4096 members. A regular member must contain UTF-8 text and fit within 256 KiB. Every supported file, directory record and archive summary must receive current coverage. Unsupported inputs stay named in preview and status.

Then reconcile the plan.

## Implement exit: reconcile the plan

All scenarios complete → reconcile `impl-plan.md` against what actually shipped, **before** advancing to verify (the stop hook blocks `verify`/`done` while the plan still says `planned`):

1. **Walk the Decisions table** — for each row ask "did we actually do this, or did we change our mind?" Update changed rows: new choice, new rationale, the abandoned choice moves into Alternatives considered.
2. **Walk Design alignment** — for applicable project principles and architecture claims, ask "did the implementation honor each stated consequence, and does its proof pass?" Move anything that deviated into **Known deviations** with the reason.
3. **Refresh Assessment triggers** — add triggers the implementation surfaced (e.g., "works at current scale, degrades past 10x").
4. **Flip the status line** to `**Status:** implemented`. The phase hook stamps the transition with real time (Claude Code — on other harnesses add a short transition entry yourself); log the reconciliation outcome ({N} decisions updated, {M} deviations recorded) as a narrative work-log entry.

_Worked example:_ the plan said "Decisions: parse with the shared markdown utility"; during implementation a local scan proved smaller, so the choice changed mid-implementation — the row now reads choice "local content-or-skip scan", with the shared utility recorded under Alternatives considered and the reason it lost. That update (not a rewrite of history — the alternatives column preserves it) is what reconciliation produces.

Reconciled → first satisfy the independent design-review gate below when it is
enabled; then set `phase: verify` and continue directly into the verify phase:
run `$safeword:verify`, then `$safeword:audit`. Do not ask the user whether to proceed; verification
is agent-owned work. Ask the user only if `$safeword:verify`, `$safeword:audit`, or a review
surfaces a real spec, scope, value, or risk decision.

## Implement exit: independent design review (architecture review gate)

Off by default. When `.safeword/config.json` sets `architectureReviewGate: true`, the stop hook blocks `verify`/`done` for a new-flow feature until its `impl-plan.md` design has been **independently reviewed** — the same propose-then-challenge discipline the scenario-gate applies to scenarios, now applied to the design. Two requirements:

1. **Cited evidence.** The Decisions section must carry a citation — a URL or a `[n]` source-reference marker — proving the choice was weighed against real evidence (the `$safeword:figure-it-out` trace), or an auditable `skip: <reason>`.
2. **A fresh-context review.** Resolve a review-capable Safeword CLI, then run the shared coordinator with only the bounded design evidence:

   ```bash
   SAFEWORD_REVIEW_PROGRESS=1 bun "${CODEX_HOME:-$HOME/.codex}/plugins/cache/safeword/safeword/2.0.1/runtime/cli.js" review run plan-implementation --agent-handoff --json --context ticket-path/spec.md ticket-path/ticket.md feature-file principles-file personas-file surfaces-file architecture-records -- ticket-path/impl-plan.md
   ```

   **The dispatch is authorized; skipping it is not your call.** The coordinator runs through a local CLI the user installed and signed in to (`claude`, `codex`, or `opencode`), under their own credentials, on this machine; that local process may send the packet to a remote model provider, and the packet is bounded to the targets and `--context` you pass. This review route ships enabled by default; a user can disable reviewer dispatch with `crossAgentReview: off`, but planning admission then blocks until the project selects `prefer`. The coordinator enforces that setting before provider dispatch, so do not duplicate its policy check in chat. The enabled route authorizes ordinary dispatch, and a cross-vendor second opinion is the point of the gate. So treat the command as ordinary tool use: do not invent a disclosure-approval requirement. Do not stop and ask the user for consent in chat before running this command, even when the packet contains private repository files or crosses provider boundaries. Never pass credentials, customer data, or secret-bearing files as targets or `--context`; redact them or report the bounded packet as blocked. This exclusion is a best-effort model judgment, not a claim that the coordinator performed a secret scan. Invoke the coordinator first. On Codex, `review run` for `quality-review`, `scenario-gate`, or `plan-implementation` may use `sandbox_permissions: "require_escalated"` only through a previously installed kind-scoped allow rule; never surface a host approval request. Run executable RED reviews, `review status`, and every status retry inside the normal workspace sandbox, and never escalate them. If the dispatch rule is absent or does not match, report the route as unavailable instead of asking the user. **A review you never dispatched is not coverage** — say so unprompted, before any finding, name what ran in its place, and never let your own pass stand in for the review.

   The coordinator's typed result is authoritative. Keep a healthy
   `REVIEW_PENDING` review id and collect its status action; never redispatch
   unchanged sources. For `REVIEW_AUTHENTICATION_REQUIRED`, execute its exact
   recovery command and rerun the same coordinator command once after authentication. Do not invoke
   `$safeword:finish-review` on authentication denial. When the current planning job
   returns `REVIEW_CONTINUATION_REQUIRED` with `status: continuation_required`,
   invoke `$safeword:finish-review` with that job's `review_id` and sealed packet, then
   collect its terminal status. A bare `REVIEW_ROUTES_EXHAUSTED` remains blocked.
   Never substitute another surface-private reviewer or hand-written independent evidence.
   An approving current `independence: reduced` receipt satisfies the planning
   review. Name the actual reviewer and say it was not independent before any
   finding. For stale, rejected, blocked, or unreceipted results, do not stamp
   or advance. On a current approval, stamp it:

   ```bash
   bun "${CODEX_HOME:-$HOME/.codex}/plugins/cache/safeword/safeword/2.0.1/runtime/cli.js" project runtime write-review-stamp -- --author-agent "author-agent" --reviewer-agent "actual-reviewer" --independence "independence" --review-id "review_id" --phase plan-implementation
   ```

   The stamp binds to the plan's current content, so editing the design after review invalidates it — re-review and re-stamp. `--review-id` is the coordinator's `review_id` from the result you are stamping: it is what proves the review ran, so a stamp claiming independence without one is refused.

**Avoid bloat.**
