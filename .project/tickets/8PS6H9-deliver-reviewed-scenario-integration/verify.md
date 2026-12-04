# Shared-base integration verification

The delivered code and frozen experiment records are at `2928c34a2`. The integration task adds its ticket and this report. Git ancestry checks confirmed that the reviewed branch contains main at `aa9b697d5` and the published shared base at `d27049564`. The [integration PR](https://github.com/ArcadeAI/safeword/pull/8883) carries the checks for each pushed head.

## Verify Checklist

**Test Suite:** ✓ 202/202 focused CLI tests passed locally, plus 44 Harbor scenario tests and seven spend-meter tests. Both full Node test jobs passed on the delivered code. [CI run](https://github.com/ArcadeAI/safeword/actions/runs/47022095732)

**Gherkin:** ✅ The Node 24 acceptance lane passed. The proof mapping for the four acceptance scenarios also passed in the focused CLI run.

**Review revision evidence:** Harbor's `test_general_review_must_match_saved_revision_and_ticket` rejected a review of earlier feature bytes and accepted the matching revision. The ordered-checkpoint test rejected stale evidence on recheck. Both ran in the 44-test Harbor suite. [Prior-review test](../../../experiments/harbor/scenario/test_approval_order.py) · [Checkpoint test](../../../experiments/harbor/scenario/test_verifier.py)

**Build:** ✅ Both CI build steps passed.

**Lint:** ✅ CI lint, format and shell checks passed.

**Typecheck:** ✅ CI typechecking passed.

**Scenarios:** All four cases in the [integration feature](../../../packages/cli/features/preserve-scenario-review-after-acceptance.feature) have executable proof. They cover current acceptance, a later ticket edit, missing acceptance and an existing opt-out.

**Refactor:** ✅ `6c2de8ab5` shared the phase-gate test setup and `b7c751402` consolidated Harbor review-status calls.

**PR Scope:** ✅ The integration preserves both histories, resolves the shared sources and verifies the shipped handoff and its observer. The task adds only delivery records. Four independent reviews covered the authored patch. The earlier audit and review dispositions are linked from the PR.

**Dep Drift:** ✅ The CI dependency audit passed. The Git-index architecture check reported healthy with no change. All five generated surfaces matched, as did 280 mirror pairs and 11 parity contracts.

**Parent Epic:** The [scenario approval epic](../4C04D5-review-scenarios-before-user-approval/ticket.md) tracks the remaining milestones. This standalone task closes the shared-base delivery.

**Reconcile:** ✅ Both installed bundles were checked against the same acceptance and resume behavior.

**Experience and surface evidence:** Fresh Claude Code and Codex CLI installs each displayed one request for a cleared revision, reopened without a second request, recorded one acceptance and allowed planning through the installed phase hook. These were real terminal clients with scripted reviews and replies. The [positive handoff scorecard and archived terminal captures](../../../experiments/harbor/scenario/csv-handoff-scorecard.md#native-plugin-handoff-on-claude-and-codex) document the underlying replay. Both clients passed the repeat on the integrated code.

**Evidence limits:** One of six held-review controls still displayed a free-form Codex signoff question. All six recorded zero decisions. The ordinary planning path requires current acceptance. The [M1 child evidence](../E3QJ69-withhold-premature-scenario-signoff/evidence.md#visible-terminal-outcomes) retains this open criterion.

The [PR description](https://github.com/ArcadeAI/safeword/pull/8883) discloses this case under “Risks and review focus.”
