# Shared-base integration verification

The scenario implementation and frozen experiment records are at `2928c34a2`. The integration adds the delivery records, a documentation-site dependency repair at `af41139b6`, a Harbor amendment verification fix at `6020ebd68` and an Opus fallback test-fixture correction at `a023224da`. Git ancestry checks confirmed that the reviewed branch contains main at `aa9b697d5` and the published shared base at `d27049564`. The earlier build, lint, typecheck and full-suite results predate these fixes. The [integration PR checks](https://github.com/ArcadeAI/safeword/pull/8883/checks) show results for each pushed head.

## Verify Checklist

**Test Suite:** ✓ 202/202 focused CLI tests passed locally, plus 44 Harbor scenario tests and seven spend-meter tests. The build, full Node 22 and 24 suites, acceptance lane and lint results below were observed at `2928c34a2`, before the website dependency repair. The [PR checks](https://github.com/ArcadeAI/safeword/pull/8883/checks) track the final head. [Earlier CI run](https://github.com/ArcadeAI/safeword/actions/runs/47022095732)

**Gherkin:** ✅ The Node 24 acceptance lane passed. The proof mapping for the four acceptance scenarios also passed in the focused CLI run.

**Local Opus fallback fixture:** The full local acceptance suite passed once, then reproduced the original compatibility-probe timeout on `a150b6b70` (601 of 602 scenarios passed). An isolated first probe delayed by 3.5 seconds reproduced that precise error with the former three-second fixture deadline. The same delayed probe and all five steps passed at `a023224da` with the suite’s existing 12-second attempt and 30-second overall budgets. The production timeouts and the assertion requiring a real Opus review timeout are identical in both runs.

The full pinned local BDD command at `a023224da` then passed all 602 acceptance scenarios, all 12,451 steps and all 54 proof tests.

**Review revision evidence:** Harbor's `test_general_review_must_match_saved_revision_and_ticket` rejected a review of earlier feature bytes and accepted the matching revision. The ordered-checkpoint test rejected stale evidence on recheck. Both ran in the 44-test Harbor suite. [Prior-review test](../../../experiments/harbor/scenario/test_approval_order.py) · [Checkpoint test](../../../experiments/harbor/scenario/test_verifier.py)

**Amended spec review:** At `6020ebd68`, all 44 Harbor scenario tests passed. Before the fix, the relay approved six cases in which a required review omitted the amended spec. Each now withholds signoff. The same local replay accepts complete, current approvals under general-first, specialist-first, historical two-review and specialist-only policies. In each explicit order, substituting the old spec digest on a passing checkpoint makes the verifier and scorer reject it. This replay scripts the operator, the reviewer and the native review-status response. A separate native CLI test passed after changing a context file and checking that the review became stale. [Amendment replay](../../../experiments/harbor/scenario/test_verifier.py) · [Native review status tests](../../../packages/cli/tests/review/job.test.ts)

**Build:** ✅ Both CI build steps passed.

**Lint:** ✅ CI lint, format and shell checks passed.

**Typecheck:** ✅ CI typechecking passed.

**Scenarios:** All four cases in the [integration feature](../../../packages/cli/features/preserve-scenario-review-after-acceptance.feature) have executable proof. They cover current acceptance, a later ticket edit, missing acceptance and an existing opt-out.

**Refactor:** ✅ `6c2de8ab5` shared the phase-gate test setup and `b7c751402` consolidated Harbor review-status calls.

**PR Scope:** ✅ The integration preserves both histories, resolves the shared sources and verifies the shipped handoff and its observer. The additional website dependency repair restores a required CI check. Four independent reviews covered the earlier authored patch. The [PR review dispositions](https://github.com/ArcadeAI/safeword/pull/8883) record their findings.

**Dep Drift:** The [dependency audit at c28aabd66](https://github.com/ArcadeAI/safeword/actions/runs/47347204442/job/145089901203) flagged the website's Mermaid dependency on DOMPurify 3.4.17. Main and all 24 open PR heads still selected affected versions. The existing root override now selects 3.5.0, within Mermaid's declared range. A frozen install succeeded, the unchanged high-severity audit passed across 1,159 packages and the documentation website built all nine pages. [Upstream advisory](https://github.com/advisories/GHSA-hrxw-jjj6-2g2j)

The Git-index architecture check reported healthy with no change. All five generated surfaces matched, as did 280 mirror pairs and 11 parity contracts.

**Parent Epic:** The [scenario approval epic](../4C04D5-review-scenarios-before-user-approval/ticket.md) tracks the remaining milestones. This standalone task closes the shared-base delivery.

**Reconcile:** ✅ Both installed bundles were checked against the same acceptance and resume behavior.

**Experience and surface evidence:** On `c28aabd66`, fresh Claude Code and Codex CLI installs each displayed one request, reopened while the request was pending, accepted one chat reply, and reopened again after acceptance. Neither client asked again. Both installed phase hooks allowed planning. These were real terminal clients with scripted reviews and replies. The repeat produced local capture set `safeword-8883-merged-replay-hkebpr7y`. The [positive handoff scorecard and archived terminal captures](../../../experiments/harbor/scenario/csv-handoff-scorecard.md#native-plugin-handoff-on-claude-and-codex) document the original replay.

**Evidence limits:** One of six held-review controls still displayed a free-form Codex signoff question. All six recorded zero decisions. The ordinary planning path requires current acceptance. The [M1 child evidence](../E3QJ69-withhold-premature-scenario-signoff/evidence.md#visible-terminal-outcomes) retains this open criterion.

The [PR description](https://github.com/ArcadeAI/safeword/pull/8883) discloses this case under “Risks and review focus.”
