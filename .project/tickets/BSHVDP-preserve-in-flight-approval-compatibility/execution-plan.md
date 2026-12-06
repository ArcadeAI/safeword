# Execution Plan: Preserve valid approvals for in-flight features

**Status:** planned
**Prepared on:** 2026-11-23

## Pull-request slicing

**Decision:** one pull request

**Rationale:** Inventory publication, retirement, approval readers, and native write refusal enforce one authority boundary. A partial slice could recognize an older approval before all return paths retire it.

## PR 1 — Preserve and retire eligible older approvals

- **Purpose:** Keep authorized in-flight work moving until it returns to planning.
- **Boundary:** Project-local activation and retirement, public approval reads, CLI phase writes, and supported hook refusal. Live rollout belongs to YCFFNC.
- **Prerequisites:** Stack implementation on an immutable commit of G1C9PP's reviewed-context approval candidate. The preserved candidate is commit `0d41cedf98a8ef4de32f3dd16cebe612e590ec25`, stacked on #9101 at `57549891fcc2d0a40f4fc4fc2c58a2c4f28bbd04`. The RED commit alone is insufficient. Record that exact base in execution evidence and run both tickets' public regressions on the combined revision.
- **Proof:** Installed CLI checks for activation, return, and interruption. Native hook adapter tests and real Claude Code and Codex sessions prove refusal and ordinary saves.
- **Completion signal:** The inventory preserves only eligible prior authority, and no observed return or stale save can revive a retired approval.
- **Relies on an unmerged successor:** no

G1C9PP is the predecessor. Its source can land first only with freshness activation dormant so valid older approvals still work during the gap. BSHVDP cannot merge before that predecessor, and coordinated activation remains pending until both are present and YCFFNC verifies the rollout boundary. If G1C9PP cannot land inactive, keep the stack unmerged until a combined landing is authorized. Neither landing nor activation is granted by this plan.

### Tasks and tests

1. RED: Run `compat-cli` against a disposable project with authenticated pre-upgrade plan reviews, exact plan bytes, and an existing human approval. Invoke activation through the installed CLI. Compare eligible implementation and verification tickets, an omitted control, a planning ticket, missing and declined approvals, and a ticket changed before publication. Interrupt after the activation marker and assert no approval carries before inventory publication. The initial expected failure is missing activation or a valid inventoried approval staying pending. After activation, edit the inventoried plan and assert both readers report pending. The unchanged positive control keeps the Checklist design item satisfied with merge pending and Execution granting no authority. Preserve the earlier nondiscriminating RED attempt.
2. Implement authenticated candidate capture and the activation transaction with both readers still closed. Exercise inventory publication and omissions through the installed CLI in disposable projects. The positive reader assertion from Task 1 remains RED until retirement and both native write guards are enforced. Validate the positive fixture independently against its authenticated target and contract digest. Keep an unresolvable historical receipt as an omission control.
3. RED: Run `compat-cli` on an inventoried project. Use the real CLI to request all three return destinations, force a failed ledger write, and interrupt immediately after successful retirement. Restore the older ticket, retry the return, and activate again under the same and a distinct rollout identity. Check for the missing retirement record and recovery action on the baseline. Readers remain pending throughout this step. Record a setup failure separately if the return command cannot reach the transition. Verify both readers and the ledger after each stage. Force each lock acquisition order and lock contention using two CLI processes and assert the expected phase and inventory bytes.
4. RED: Run `hook-contract` with private project fixtures containing ticket, plan, and marker state. Exercise reconstructable direct returns, opaque saves, unreadable ledger with marker, readable inventory without marker, and ordinary saves outside eligibility in both adapters. Expect the baseline to allow an unsafe write or omit the CLI recovery action. Compare ticket and approval state before and after. The adapter checks are supporting evidence. Capture missing recovery guidance on the baseline without exposing an enabled legacy reader. After enforcing the guards, run `native-dispatch` against disposable projects with the matching installed Codex and Claude Code bundles. Record actual host and plugin versions, native session identifiers, before/after ticket hashes and approval status, denial evidence, and the ordinary-save control. Keep any host that cannot emit the required intercepted save payload pending.
5. GREEN: With the inventoried-project prerequisite observable, implement retirement and retry. Hold the shared lock across CLI phase reads and writes. Retire the original approval before replacing the ticket and reuse retirement on retry. Keep both approval readers closed until Task 6 confirms retirement and native write enforcement. Keep merge, completion, and closeout decisions on their existing evidence.
6. GREEN: Wire native refusal and verify ledger-first retirement and protected writes before connecting eligibility to both readers. Then exercise the full installed CLI and host matrix on the combined revision, document CLI return and recovery, and preserve the rollback-policy amendment. Run the targeted proof and existing approval suites through scripts/dev.
7. REFACTOR: Remove duplicated eligibility checks only where the shared reader already has the same authority and recovery behavior. Rerun the focused tests, full package tests, lint, generated-surface checks, and the independent implementation review.

Task 3 return assertions: a failed retirement write names a retry command, contention reports pending with the same recovery action and no writes, and an interrupted return reports retirement recorded with the phase update outstanding on recovery. An Execution Planning request under the older contract must land in Implementation Planning.

Task 1 activation-time control: change the plan bytes before activation so they differ from the authenticated receipt digest. Verify the ticket is omitted and both readers report pending. The separate post-activation edit checks read-time validation. Test publication separately with a controlled fixture whose captured ticket revision changes between capture and publication. Publication must refuse the entire stale snapshot. No active inventory or carry-forward authority is visible in either reader, and the CLI reports that activation needs a fresh capture.

Task 4 native matrix: in each of Claude Code and Codex, run both a direct return and an opaque save with readable inventory, then repeat both with the activation marker present and the ledger unreadable. Baseline evidence may show the approval-specific CLI recovery action is absent. Record the exact observed failure. After the fix each attempt must be denied before the ticket bytes change, preserve the approval state, and name the CLI action. In both host tests, allow a reconstructable ordinary save that preserves phase on an eligible ticket. Repeat with the marker present and ledger unreadable. Verify the intended edit and unchanged phase, inventory and retirement state; neither save grants authority. Exercise these same controls through the hook adapters and native dispatch. In each host, use a project with neither a compatibility marker nor an activation inventory. Intercept an ordinary save whose hook payload provides no proposed content. Require the host to allow the save and verify the ticket bytes contain the intended edit.

Task 4 marker protection evidence: keep the original native marker-mutation RED obligation open unless an independently reviewed historical receipt proves it. A missing receipt, blocked setup or refusal on the protected build earns no baseline RED credit. For Task 6 use the protected build to verify native denial, unchanged marker and ledger bytes, and continued refusal while the ledger is unreadable. Retain each host’s ordinary-save control. Missing native evidence remains visible in the security-privacy and completion checklist. Any decision to waive the original baseline obligation requires separate authorization.

## Obligation ownership

| Accepted obligation | Owning PRs |
| --- | --- |
| R1 activation, inventory eligibility, and both readers | PR 1 |
| R2 ledger-first retirement, phase transitions, stale save, and retry | PR 1 |
| Claude Code and Codex write refusal and ordinary-save controls | PR 1 |
| Compatibility evidence, documentation, and operational recovery | PR 1 |

## Deferred scope ownership

- YCFFNC owns coordinated host activation, pausing native writers, and broader migration delivery.
- Unobserved manual phase edits remain outside the supported return flow.

## Decision accounting

- Inventory eligibility and immutable activation snapshot: unchanged
- Ledger-first retirement and serialized CLI phase writes: unchanged
- Native hook refusal and approval authority boundaries: unchanged
- Rollout and rollback ownership: unchanged

## Proof specifications

| Proof ID | Method | Scope | Boundary exercised | Qualifies as | Currency | Invocation |
| --- | --- | --- | --- | --- | --- | --- |
| compat-cli | command | integration | Installed CLI activation, return, and both approval readers | real_boundary | current_required | {"type":"command","cwd":"packages/cli","argv":["../../scripts/dev","bun","run","test","tests/integration/approval-compatibility.test.ts"]} |
| hook-contract | command | integration | Fixture hook adapter dispatch and ticket write refusal | partial_or_structural | current_required | {"type":"command","cwd":"packages/cli","argv":["../../scripts/dev","bun","run","test","tests/hooks/approval-compatibility.test.ts"]} |
| native-dispatch | command | integration | Actual Claude Code and Codex tool dispatch with installed hooks in disposable projects | real_boundary | current_required | {"type":"command","cwd":"packages/cli","argv":["../../scripts/dev","bun","scripts/prove-approval-compatibility-native.ts"]} |
| regressions | command | integration | Public plan approval, execution prerequisite, and checklist regressions | real_boundary | current_required | {"type":"command","cwd":"packages/cli","argv":["../../scripts/dev","bun","run","test","tests/integration/plan-design-approval.test.ts","tests/integration/delivery-execution-prerequisite.test.ts","tests/integration/delivery-checklist-cli.test.ts","tests/integration/delivery-checklist-boundary.test.ts","tests/integration/planning-dispute-admission.test.ts"]} |
| docs-review | review_receipt | integration | Independent approval lifecycle and recovery documentation review | real_boundary | current_required | {"type":"review_receipt","kind":"quality-review","targets":[".project/architecture/retire-carried-forward-approvals-in-the-ledger.md","packages/website/src/content/docs/reference/cli.mdx"]} |

## Delivery checklist

<!-- safeword:delivery-checklist:v1 -->

| ID | Category | Obligation | Owner | Required proof | Disposition | Evidence class | Revision | Evidence, reason, or dependency |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| outcome-scope | outcome and scope | Eligible in-flight work continues and returned work needs current approval | contributor | compat-cli | open | missing |  |  |
| resolved-decisions | resolved decisions | Prove both lock orders, ledger-first retirement, and lost-evidence recovery | contributor | compat-cli | open | missing |  |  |
| pr-decomposition | dependency and pull-request decomposition | Prove the combined authority boundary without downstream changes | contributor | compat-cli | open | missing |  |  |
| testing | testing | Preserve existing public approval and checklist behavior | contributor | regressions | open | missing |  |  |
| data-compatibility | data and compatibility | Prove history, interrupted writes, and irreversible retirement across activations | contributor | compat-cli | open | missing |  |  |
| monitoring | monitoring and failure signals | Report pending activation, lock retry, and the outstanding phase update | contributor | compat-cli | open | missing |  |  |
| security-privacy | security and privacy | Block unsafe saves and preserve unrelated saves without adding approval authority | contributor | native-dispatch | open | missing |  |  |
| rollout-rollback | rollout and rollback | Confirm coordinated host quiescence and rollback floor | human |  | pending_human | missing |  | YCFFNC rollout owner |
| documentation | documentation | Document public return and recovery plus the migration amendment | contributor | docs-review | open | missing |  |  |
| ownership-dependencies | ownership and human dependencies | Verify admission retains separate human merge authority | contributor | compat-cli | open | missing |  |  |
| completion-evidence | completion evidence | Retain real native Claude Code and Codex dispatch results on the reviewed revision | human |  | pending_human | missing |  | Host operator supplies native transcripts |
