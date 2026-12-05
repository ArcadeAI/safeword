# Execution Plan: Check which scenario guidance has earned its place

**Status:** planned
**Prepared on:** 2026-12-05

## Pull-request slicing

**Decision:** one pull request

**Rationale:** Deliver the evaluator-only rules, their failing controls and the scorecard they protect together. A classifier with no real inventory consumer cannot catch an omitted row. A scorecard without a tested classifier can bless its own recommendation. Use the existing M3 draft branch. The owner's isolated trial delivery can arrive independently: missing evidence must produce a useful pending result.

## PR 1 — Reconcile guidance claims with receipts and publish the gaps

- **Purpose:** Let the maintainer see which claims are supported on each host and what observation is still missing.
- **Boundary:** Harbor's offline evaluator, independent receipt controls, passage inventory/scorecard and usage documentation. Preserve the approved scenarios, review order, approval timing, owner-selected wording and older cutoffs. No production configuration, account access, schema, ignore rules, generated bundles or paid model calls in this slice.
- **Prerequisites:** Current reviewed Implementation Plan, command-recorded design decision, the frozen scenario/inventory and public archived evidence. The café outcome is an external dependency for a positive move verdict only. Café is unseen for this comparison; earlier M1 use limits broader generalization.
- **Proof:** From the public evaluator command, reconcile the real inventory plus saved, sanitized observations. Run positive and adversarial controls through the same entry. Exercise the approved feature via the repo acceptance lane with subject-specific steps calling the real evaluator. Independently graded behavioral outcomes come from existing or owner-supplied receipts.
- **Completion signal:** A false “complete” or unsupported recommendation fails; a valid but unfinished trial yields a named “test again” row with the accepted wording and its original cost. The published scorecard reproduces the checked verdict and explicitly identifies missing per-host evidence. Contributor delivery can finish with open trials. Positive promotion and whole-feature evidence wait for the actual required cells.
- **Relies on an unmerged successor:** no

### Tasks and tests

1. RED: Exercise the moved-procedure case first in `experiments/harbor/scenario/test_passage_evidence.py`. Feed the actual evaluator entry point a host cell with dispatch present and the review-phase receipt missing. The required result is “test again”, same accepted location, missing Codex destination receipt. Before the evaluator exists the subprocess reports “No module named scenario.passage_evidence”; once its interface exists the actor-facing failure must identify the missing disposition, not a broken import. Contrast with the matched receipt-present positive. Next remove an inventory row or cite only a filename. A checker returning “complete” for either must fail the assertion. Run `uv run --locked python -m unittest scenario.test_passage_evidence` from `experiments/harbor`.
2. GREEN: Implement the read-only join in `experiments/harbor/scenario/passage_evidence.py`. Inventory entries identify passage, owner baseline and intended recipient/trigger independently of trial rows. Resolve cited captures and independent outcome evidence from local sanitized artifacts; associate the exact host, recipient, run, revision, arm, feature and stage. Distinguish missing, absent from complete capture, and positively observed text. Reuse Harbor's existing guidance extraction and approval audit outputs. Check claims against computed eligibility and produce stable machine-readable and owner-readable rows. No dispatch, grading or credentials in the checker.
3. RED/GREEN: Bind cases 1–3 to real trace/packet fields, blind-graded restart choices and existing handoff evidence. Test both hosts and open/settled choices; vary only a recipient, remove the relevant capture or replace a restart with a same-process check. Keep an authored offer, premature forwarded relay reply and a current accepted revision distinct. Assert per-attempt costs, review rounds, tools, skill use and human questions survive joins, including cutoff and subsequent retry. Never aggregate a later success into the earlier attempt.
4. RED/GREEN: Cases 4–9 use row-level positive/negative pairs. Check missing vs documented-pending vs supported inventory; an unchanged keep needs contribution/removal evidence. For shorten/cut/move require identical unaffected inputs, single passage treatment, unchanged order/timing, confirmed baseline and candidate delivery and independent matching results for both hosts on original and relevant unseen features. Distinguish candidate text missing from intended removal verified absent. A poorer outcome on either host retains the owner baseline and surfaces any reversal to the owner. Hold grader outcomes constant while varying a title, feature path, wrong reviewer, destination receipt, missing ledger or removed reference. Include both baselines for the borrower regression and procedure move. Cases 8–9 require real specialist dispatch at review; stable draft quality alone cannot settle them.

   Run the same targeted unittest command after each pair. For cases 1–2, use returned-text locators in `controls/ledger-guidance-receipts.json` and archived packet roles in `controls/guidance-dispatch-receipts.json`; removing a capture yields unknown, a complete omission yields absent, and a recipient swap cannot credit the specialist. For case 3 use the shift held-fix confirmation receipt and independently labeled controls for an early forwarded reply and a repaired acceptance; the shift result is one offer, zero forwarded, zero accepted, with its cutoff retained. Case 4 starts from the phase/guide inventory; omitting an entry is incomplete, documenting its missing comparisons is pending. Case 5 uses `controls/author-rubric-comparison.tar.gz` and the independent borrower finding. Cases 6–7 use the equipment and child-outline ledgers and original expected feature titles in `controls/ledger-template-comparison.tar.gz`. Run the production `parseScenarios` in `packages/cli/src/utils/test-skeleton.ts` and `parseFeatureScenarios` in `packages/cli/src/utils/gherkin-feature.ts` through Bun against the saved inputs. Compare exact Rule/title pairs and the literal feature source declaration. Removing one outline title or changing the path must reject the edit. Cases 8–9 use the original shift `controls/gate-procedure-split.tar.gz`, paired controlled cells and a missing café input; a move cannot authorize a cut. Positive controls establish the classifier's behavior only. A synthetic pass cannot fill a live comparison cell.

   Privacy RED/GREEN: include a labeled `private-input` control in the test with sentinel answer-key, hidden probe and raw transcript content. Invoke the public evaluator for publication. Require rejection or an explicitly whitelisted projection; assert the sentinel occurs in neither the report nor diagnostic output. Verify the equivalent sanitized receipt still produces the expected host and verdict. Keep this in the `replay` test lane.
5. Bind all nine approved scenarios and every Examples row in `steps/evaluate-scenario-guidance.steps.ts`. Use independently constructed inputs and check the actual evaluator output. Remove the WIP tag when binding complete steps for the first targeted acceptance RED, so the default runner executes them. Capture a failing assertion at the claimed boundary and require a nonzero count equal to the parsed scenario/example count before crediting a green run. Keep the ticket ledger for RED/GREEN/REFACTOR evidence. REFACTOR shared joins after comparing all positive and negative cases; record a reasoned skip when no refactor is needed.
6. Connect the inventory and the existing `experiments/harbor/scenario/guidance-section-scorecard.md` to the evaluator. Keep every in-scope section and proposed PR edit, including combined edits, unobserved references, missing triggers and recovery. Inventory the handbook, commands, author/specialist/general skills, phase references, ledgers, hooks, relay, fallback and owner handoff using the phase/guide maps. Assign the actual recipients and absent-trigger controls. Independently check the saved feature/ledger or existing grader receipt before publishing. Keep author-accepted changes in delivered wording while testing their attribution. Evidence for a combined edit supports the group only. No unsupported author-facing edits.
7. Use the existing shift, ledger-child and equipment trials for the exact treatments they measured. The **owner** prepares and runs both café bundles, performs blind grading, and owns the new artifacts; we only import sanitized references after delivery. Required evidence per cell includes run and input identities, packaged passage/location, author reads, first/final artifacts and quality, review-phase receipt, real dispatch/verdict, review order, questions, acceptance and cutoff/spend. Any other proposed paid comparison remains pending separately authorized delivery. No second run to replace a cutoff. Keep “test again” and the missing comparison in the scorecard through owner delay, invalid input or a missing cell.
8. Run the targeted and full offline Harbor checks and the feature acceptance proof. Read the rendered scorecard and compare to independently labeled examples. Validate the owner baseline against source and available delivered copies read-only. The owner handles generated packaging/pre-push. Any later promotion waits on verified distribution parity (including Cursor/OpenCode compatibility) and reverses an accepted change only on owner disposition. Record gaps before requesting any release change. Separate inherited dependency-audit failure (PR 8857) from M3 regressions.

## Obligation ownership

| Accepted obligation | Owning PRs |
| --- | --- |
| R1, cases 1–3: per-host/recipient exposure, trigger and independent result; review/offer/forwarded/accepted distinction with metering and cutoff history | PR 1 |
| R2, cases 4–7: inventory and all PR edits, two-host/feature joins, owner baseline, regression and missing evidence, exact ledger titles and path | PR 1 |
| R2, cases 8–9: intact procedure vs full removal, fresh café and original transfer evidence, destination read and dispatch, uncertain/negative dispositions | PR 1 |
| Scorecard, documentation, governance, sanitized handoff, host-compatibility/rollback limits and verification | PR 1 |

## Deferred scope ownership

- Review ordering and the premature approval question belong to M2 and M1 respectively. The owner handles pre-push, schema, ignore rules and generated bundles. The native café evidence is an external input to PR 1; case 8 remains locally owned for reconciliation.

## Decision accounting

- Evidence for moving the gate procedure: unchanged. Preserve separate per-host evidence of the draft, destination receipt and actual dispatch.
- Fixture and classification choices: unchanged. Use fresh café sessions from the approved intake and deterministic evidence eligibility with independent semantic judgments. Support a pending answer until complete evidence arrives.
- Rollout, compatibility and rollback: unchanged. Preserve the accepted host copies pending the owner's disposition of a regression.
- Other transfer fixtures: unchanged. Use the equipment and child-outline pair for ledger headings, retain OAuth pending a relevant child-lineage transfer, and require a removal-only comparison for full deletion.

For cases 6–7, the published proof extracts the approved features and 20 ledgers from `controls/ledger-template-comparison.tar.gz` and pipes their JSON to `scripts/dev bun experiments/harbor/scenario/read-ledger-pairs.ts` from the repository root. It compares the production parsers' exact Rule/title pairs, recognized counts and literal feature paths to the independent archive grades. A mismatch raises an error and the published proof exits nonzero. The replay proof also checks that a changed title or path prevents a cut.

The behavior proof uses the [offline controls](../../../experiments/harbor/scenario/acceptance_controls.py) for the seven reviewed placement examples and the borrower and ledger comparisons.

## Proof specifications

| Proof ID | Method | Scope | Boundary exercised | Qualifies as | Currency | Invocation |
| --- | --- | --- | --- | --- | --- | --- |
| replay | command | integration | Exercise the scenario evaluator on labeled controls, cutoff accounting and malformed or missing inputs | real_boundary | current_required | {"type":"command","cwd":"experiments/harbor","argv":["uv","run","--locked","python","-m","unittest","discover","-s","scenario","-p","test_*.py"]} |
| published | command | integration | Read the checked-in inventory, receipts and scorecard through the evaluator; detect unsupported decisions and stale publication | real_boundary | current_required | {"type":"command","cwd":"experiments/harbor","argv":["uv","run","--locked","python","-m","scenario.passage_evidence","--check"]} |
| behavior | command | integration | Nine reviewed examples through the real evaluator with explicit expected outputs | real_boundary | current_required | {"type":"command","cwd":".","argv":["scripts/dev","node","--import","tsx","node_modules/.bin/cucumber-js","features/evaluate-scenario-guidance.feature"]} |
| harbor | command | integration | Harbor offline suites and local nop/oracle controls | real_boundary | current_required | {"type":"command","cwd":".","argv":["sh","experiments/harbor/check.sh"]} |

## Delivery checklist

<!-- safeword:delivery-checklist:v1 -->

| ID | Category | Obligation | Owner | Required proof | Disposition | Evidence class | Revision | Evidence, reason, or dependency |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| outcome-scope | outcome and scope | Reconcile both Rules through nine approved examples | contributor | behavior | complete | current_revision_real_boundary | 5a3bba432b616d1a5794f5cc02cc83368a7dcf51 | receipt:4bc5bda1-df4c-4bf2-ba3f-7ba9d4f16ba0 |
| resolved-decisions | resolved decisions | Enforce owner baseline and evidence dispositions | contributor | replay | complete | current_revision_real_boundary | 5a3bba432b616d1a5794f5cc02cc83368a7dcf51 | receipt:7384e4b4-48e1-4876-a730-ccaaf5fea049 |
| pr-decomposition | dependency and pull-request decomposition | Ship evaluator and consumer together even with pending external trials | contributor | published | complete | current_revision_real_boundary | 5a3bba432b616d1a5794f5cc02cc83368a7dcf51 | receipt:d545bbcb-41e2-4a1a-bd85-ce31eb32f1f1 |
| testing | testing | Positive and deliberately defective controls plus Harbor regression suite | contributor | harbor | complete | current_revision_real_boundary | 5a3bba432b616d1a5794f5cc02cc83368a7dcf51 | receipt:8a93b6fb-22aa-4583-b7c3-677620091765 |
| data-compatibility | data and compatibility | Read archived native records and retain incomplete trial history | contributor | replay | complete | current_revision_real_boundary | 5a3bba432b616d1a5794f5cc02cc83368a7dcf51 | receipt:a1459e3d-8fea-4b3e-bd2b-834b967b37a8 |
| monitoring | monitoring and failure signals | Expose missing or misleading evidence, costs and cutoff stage | contributor | replay | complete | current_revision_real_boundary | 5a3bba432b616d1a5794f5cc02cc83368a7dcf51 | receipt:91143a73-bb81-4ddf-bb11-4666874fff97 |
| security-privacy | security and privacy | Consume sanitized public evidence only; do not leak grader-only data to authors | contributor | replay | complete | current_revision_real_boundary | 5a3bba432b616d1a5794f5cc02cc83368a7dcf51 | receipt:2d907013-3435-4913-bc3e-ac4aad9e3711 |
| rollout-rollback | rollout and rollback | Publish supported dispositions, preserve baseline, report pending promotions | contributor | published | complete | current_revision_real_boundary | 5a3bba432b616d1a5794f5cc02cc83368a7dcf51 | receipt:b06774dd-f778-4ef5-957a-b4594e4bb546 |
| documentation | documentation | Keep operator scorecard in sync with computed outcomes | contributor | published | complete | current_revision_real_boundary | 5a3bba432b616d1a5794f5cc02cc83368a7dcf51 | receipt:9da8548b-52af-41d4-86a7-229771b3b42c |
| completion-evidence | completion evidence | Retain exact revision, results and confidence limits in report | contributor | published | complete | current_revision_real_boundary | 5a3bba432b616d1a5794f5cc02cc83368a7dcf51 | receipt:88fe2dcf-fad0-4d56-9e7c-f00e221506f3 |
| ownership-dependencies | ownership and human dependencies | Decide whether to reverse the accepted guide placement | human | | pending_human | missing | | The owner delivered the café and shift evidence. The accepted placement remains in effect pending the owner's disposition. |
