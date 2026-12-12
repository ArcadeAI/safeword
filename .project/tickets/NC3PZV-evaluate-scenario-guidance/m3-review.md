# M3 review follow-up

An independent Claude review of the original guides approved with seven warnings (review `1171ee9b-639d-46e4-8be0-930644752211`). All seven led to edits. [Original and follow-up review receipts](guide-review-receipts.json)

| Reviewer concern | Change |
| --- | --- |
| An agent could remove an uncovered accepted Rule. | The gate requires coverage or an owner-approved scope change and review of the revised scenarios. |
| A missing rejection tag could force an extra scenario. | The tag advisory alone can pass. An accepted Rule requiring the rejection still needs proof. |
| Unrelated project findings could block this ticket. | The gate checks the ticket’s feature, Rules and inherited references. It reports unrelated findings separately. |
| Reviewers could omit required project knowledge or demand it from every legacy ticket. | The command and prose identify the three required project files for a v1 ticket and explain which existing files to pass for legacy tickets. |
| The example encouraged splitting a scenario solely because it had two assertions. | The worked finding now shows a settings page that can pass while login still uses the wrong source. It includes the full tally, offending phrase, reason and proposed proof. |
| Any uncovered Rule could escalate a missing demo. | The missing demo escalates only when its own Payoff restates an unproved accepted Rule. |
| A manual review of a closed ticket could write a phase stamp. | A standalone review reports its findings. Only the active BDD scenario gate runs the exit checks and stamps an approval. |

[Scenario gate](../../../packages/cli/templates/skills/bdd/SCENARIO_GATE.md) · [Reviewer guide](../../../packages/cli/templates/skills/review-spec/REVIEW.md) · [Drafting guide](../../../packages/cli/templates/skills/bdd/SCENARIOS.md)

Claude approved the three revised source guides in a new coordinator run, `c5947df7-a96e-470b-96a5-120be0697a08`. It asked whether the packet includes a child’s parent ticket and whether changes to supplied dimensions invalidate the review. The coordinator adds the parent ticket and spec for a v1 child. The fingerprint loop hashes every supplied context file, including dimensions. The reviewer also suggested a coordinator-side check for secret-bearing paths. The existing guide excludes secret-bearing files. A new coordinator feature is outside M3. The reviewer saw the owner-choice wording and the three guide edits above. The separate split-rule edit was outside this review packet. [Parent resolution](../../../packages/cli/src/review/packet.ts) · [Review fingerprint](../../../packages/cli/src/review/job.ts) · [Two-host dispatch records](../2E0WFX-conditional-scenario-guidance/findings.md#explicit-entry-and-ordinary-resume)

## CI attribution

The comparison uses PR head `f1348c29c` and stack base `c17b5fae3`. GitHub lists no check runs for that base SHA.

- The dependency audit flagged cross-spawn 7.0.6. The lockfile is identical at the two commits. [Audit job](https://github.com/ArcadeAI/safeword/actions/runs/46710267114/job/142867501379)
- Prettier reported 42 paths. None appears in the base-to-head diff. [Lint job](https://github.com/ArcadeAI/safeword/actions/runs/46710267114/job/142867502183)
- Both Node jobs passed 771 of 772 CLI suites. Their sole failure was the OpenCode 1.18.23 host fixture timing out on `debug config`. Its test, helper, lockfile and CI workflow are identical at base and head. I ran the same test locally on the stack base and on the revised M3 guides. Both timed out on that exact command after 30 seconds. This reproduces the failure before M3. The underlying OpenCode startup cause remains open. [Node 22](https://github.com/ArcadeAI/safeword/actions/runs/46710267114/job/142867501825) · [Node 24](https://github.com/ArcadeAI/safeword/actions/runs/46710267114/job/142867501812)
- The separate OpenCode conformance runner received a shutdown signal. Its log contains no final test verdict. [Conformance job](https://github.com/ArcadeAI/safeword/actions/runs/46710267114/job/142867501856)

To repeat the local comparison, use a separate checkout for each revision. Run `scripts/dev bun install --frozen-lockfile` at the root, then `../../scripts/dev bun run test tests/opencode/host-contract.test.ts` from `packages/cli`. The seven M3 guide and documentation suites passed all 124 tests alongside the failing host fixture. All five generated surfaces, 281 mirror pairs and 11 contracts passed verification.

## Owner decisions

The conditional-route change shipped on this draft branch in `a7daac81d`. Both hosts saved two settled rows and waited when the owner still had to choose. Both saved four rows and advanced when the policy was already settled. [Four packaged trials](../2E0WFX-conditional-scenario-guidance/findings.md#fresh-check-of-the-packaged-wording)

The separate W0AFZM study selected a numbered split decision after saving the scenarios and ledger. Both hosts proposed the intended split and waited on the library and unseen garden fixtures. Both advanced the 16-scenario fare-card feature as one workflow. The original Codex shelf control stopped for a surface-catalog question. With the kiosk mapping explicit, all four shelf authors advanced. The experiment covers the first turn before the owner replies. Its implementation and trial archive belong to W0AFZM.

## Review after integrating the M1 approval handoff

Independent Claude review `bccdbfb2-81ea-42b2-a919-3b80d0db5905` approved the reconciled Phase 2 guides and ticket-split implementation. The source gate now carries the M1 native approval procedure. The split decision stays before review. All five generated surfaces verified. Compared with the shared base, Cursor now installs and removes both added reference files, so both lifecycle operation-result digests changed.

The review noted that children inherit the parent’s dimensions and surfaces. Their presence could lead a reviewer to ask about a sibling’s outcome. The existing split preserves authored context; per-child coverage belongs in a reviewer-behavior trial before changing that contract. In the studio control the current CLI created both M2 children and running doctor produced zero additional findings after the split. The stripped fixture had pre-existing setup findings in both runs.

Recovery retains original content in the workspace-local split journal on a competing edit. Naming the journal in the error would help manual recovery. Journal contents rely on the workspace trust boundary. The child renderer assumes the shipped template has its Contribution heading. These are limits of the current split implementation. The coordinator confirmed that the packet check prepares the files for a reviewer and does not claim a reviewer has approved them.

The [reconciled shift trial](../W0AFZM-useful-feature-splits/shift-handoff/corrected/results.md#reconciled-m1-and-m3-trial) exercised the author and two live reviews. It failed at the final approval question.

## Independent review of M3's scorecard scenarios

The installed main-branch hook requires general review to exit Define Behavior. The M3 branch enters scenario review first. These standalone specialist passes check the [draft examples](../../../features/evaluate-scenario-guidance.feature) while the ticket remains in Define Behavior.

- The first pass found that the draft could report “test again” and still ship a removal. The revised move examples check the wording delivered on both hosts. A separate example covers a proposal that drops the procedure from the workflow entirely.
- Review `869e2a39-7de2-4f80-a8d1-f5ec2879fb03` found that a shortening or move could ship on evidence from the original feature alone. Both cases now require keeping the owner's baseline until a relevant unseen feature exercises the change on both hosts.
- Review `2629c09f-d558-4124-b688-f9636747bbb5` requested three repairs. The examples now distinguish a run that ended before review from a witnessed dispatch failure, a relay accepting an early request from an owner accepting the cleared revision, and receipt of a guide from choosing the right proof. The original shift run and the hypothetical transcript controls keep separate outcomes.

- Review `507f4747-cddd-4b87-a3d3-0acdc966e1ae` found two false passes. The revised examples require evidence of receipt at the destination even when dispatch succeeds. The inventory check catches an omitted recovery instruction and names the outstanding two-host comparison.

- Review `9dca55bd-567d-46c2-9674-3b46b65a295d` found that a comparison could change the review order or approval timing, and an old “keep” could hide an untested wording edit. The revised evidence table rejects both confounded comparisons. The coverage example reconciles individual PR edits as well as inventoried sections.

- Review `37a4ea07-d85b-4db0-973b-194931b80f53` found that matching output could hide an unread candidate. The positive trials now identify the actual guidance supplied to each candidate on both features. An unread shortening leaves the full instruction in place and requires a matched trial with confirmed candidate delivery.

- Review `48db6ad5-864f-40e3-b99a-a235941b6bf6` identified a missing move outcome. When the procedure arrives at review and both dispatches succeed but Claude loses a borrower boundary on the unseen feature, the new row keeps the drafting instruction and cites the regression.

- Review `a3eabcb7-ef33-44d7-b9ad-5ea59ed73947` identified an irrelevant transfer test. A new feature with ordinary headings cannot establish that deleting guidance for outline titles is safe. The added example retains the full instruction and names the missing child-feature comparison.

The [shared-base PR](https://github.com/ArcadeAI/safeword/pull/8883) merged and this ticket entered formal scenario review using Safeword 2.0.1.

The specialist approved the first formal draft (`60d4e047-15ae-4a77-be96-0aff47c77cef`). The general reviewer found that an unchanged passage could earn “keep” from its filename alone (`17dde874-26a8-408c-95d1-4236db98fea0`). The reconciliation example now rejects this case and requires the citations and host wording to support each decision.

The next specialist review found that a scorer could label every settled proof choice as preserved (`2a2fcecd-b9b7-42dc-beef-f2cf3e1ec310`). The revised example holds host, proof state and delivered passage fixed. Replacing the agreed restart test with a same-process check must record that the settled choice was reopened unnecessarily. These repairs affect the reconciliation and proof-choice examples under the existing Rules.

The general review of the next specialist-cleared draft (`28b8704a-cd37-4fbe-a994-8228770a1428`) found that an unseen trial could be counted solely because it ran. The heading example now retains the instruction when its removal loses an outline title on Claude. Review `6804a319-f6bf-4a4d-b1d4-993b3caaec29` found that a passage in an author's trace could be credited to a reviewer. The paired specialist packets now distinguish delivery, absence and a missing capture while holding the finding fixed. The M2 decision changed the parent context. M3's two inherited Rule boundaries remain the same.

The specialist approved all nine scenarios in `0c6cdc62-e48b-4513-889f-c39aa7769af0`. The general reviewer identified one remaining false pass in `8625262a-f660-4140-9dea-c95a01289ab5`: a successful Claude comparison could authorize deleting a passage before Codex saved either ledger. The new row requires the full heading instruction and names the two missing Codex results. A second row now names the shorter text the owner had accepted and the wording retained during its comparison. These two example rows are the changes since that review. The [gate's repair procedure](../../../packages/cli/templates/skills/bdd/SCENARIO_GATE.md) defines the scope of re-review.


## Full implementation review

The coordinator accepted 27 cross-agent Claude approvals on the change from `da73d62c1` to `b43b99b1e`. Its 267 required paths comprised 266 tracked paths and one untracked runtime fence. The reviewer received 249 ordinary paths and 18 archives. The archive packets presented 1,126 member records plus one manifest record per archive. With other groups still open, the native writer refused a stamp and named the outstanding archives. After all corrections, the coverage-aware writer stamped implementation and a fresh process admitted phase exit with zero missing paths, unresolved requests or unsupported files. The installed 2.0.1 runtime predates aggregate receipts. The writer and fresh reader used the EY0H4T candidate.

Three initial requests for changes affected the evidence.

- All ten command-adoption child packets opened with the requested scenarios, but each contained a sibling’s obsolete rule in its dimensions. The public reports now distinguish delivery from review readiness. [Split results](../W0AFZM-useful-feature-splits/command-adoption/results.md) · [Product defect](https://github.com/ArcadeAI/safeword/issues/9122)
- The frozen replay runner accepts all 18 saved command configurations. A fresh run of the historical probe needs a field-name conversion. [Reproduction](replay-arguments.md)
- Crediting UTC assertions without a non-UTC terminal inflated the apparent shift coverage. The public scorecards now include the stricter reading and its effect on Claude and Codex. [Grading audit](shift-timezone-grading.md)

The two revised scorecards received their own two-file review. The four packaged features mentioned in the conditional-guidance findings also passed a separate repository Gherkin lint run using their saved bytes. Existing warnings include machine-local paths in historical receipts and the limited ability to infer a baseline diff from a packet containing complete resulting files. The guide-placement decision still rests on one observed run per task, host and placement.

| Reviewed portion | Contributing review ID |
| --- | --- |
| Ordinary files, group 1 | `aa462c51-4af8-4276-93e9-2cb1cda10113` |
| Ordinary files, group 3 | `2b241224-0def-475d-9cbc-2f72e9c1d06b` |
| Ordinary files, group 4 | `e9c4180b-9e68-4ca0-9689-e1807b54a8f8` |
| Ordinary files, group 5 | `317e6c05-b91b-4fe3-916c-6516faaee9b4` |
| Split findings, follow-up 1 | `8e457b97-9d14-4917-8477-3d4b75f519a6` |
| Split findings, follow-up 2 | `0bf87772-296b-4277-9ea1-d58b77573ed0` |
| Archive records, group 10 | `965d3177-39fc-4194-94fe-53a5b16ce774` |
| Archive records, group 6 | `f200b25e-c7ca-4755-a03e-76c8d5c6fa81` |
| Archive records, group 22 | `ef8945f7-6b2f-4892-a1cb-b58f22d3e64a` |
| Archive records, group 18 | `a279f924-7091-42f4-91ad-328e96c7c6c7` |
| Archive records, group 12 | `a1e07273-d9ba-4394-85ce-1a8a8a2408b0` |
| Archive records, group 20 | `c00e7e6f-a473-4a11-beba-14120d7795a6` |
| Archive records, group 17 | `14764ae1-01d9-4d89-831e-9c014c2ae9c1` |
| Archive records, group 9 | `6d82010c-a4bf-46e1-a8c1-5bd5fbd7d9e0` |
| Archive records, group 7 | `b1138670-a27b-4872-9365-07665cea86b3` |
| Archive records, group 14 | `bee1c4d5-4fbc-4be5-b9e9-d941c09ab8cf` |
| Archive records, group 23 | `bc4fd91c-6fc0-4c16-a5cb-81d2bc1acaad` |
| Archive records, group 19 | `7b4048b7-94e9-42ef-a2e9-8aa18efec51a` |
| Archive records, group 21 | `f5954bdd-1c55-4bde-ae29-ed6ae64de500` |
| Archive records, group 16 | `1d1f1784-c538-4aaf-91f2-138128a87e17` |
| Archive records, group 8 | `b3ad5f93-c9b7-4f03-9734-8720c52ea305` |
| Archive records, group 13 | `3c7bf595-2578-4a77-88db-3717bd077596` |
| UTC grading, follow-up 1 | `2878603a-d1f2-4ad9-bc81-58a749697e48` |
| Replay arguments, follow-up 2 | `96dc7405-958c-4766-a18b-eb47b5a64acc` |
| Replay arguments, follow-up 1 | `591898f4-1746-48a2-88df-4597982824fa` |
| UTC grading, follow-up 2 | `ded68675-066b-470d-a915-37c5712f3fbb` |
| Two revised scorecards | `2437a49d-0927-4001-a266-e1ff7179f80d` |

Aggregate identity `aac711a537960efd64d24fa9c3a5baf2fd0830e38128c3a7001b8d291b76d267`. The private review store retains the full dispositions.

## Review after merging main

The merge in `1693280a6` brought in main at `2552e9bf4`. The coordinator binds each comparison to its merge base. A fresh gate read rejected the earlier stamp. This comparison required 266 paths, including 18 archives. Main already carried the same lockfile repair. M3 regenerated the plugin outputs and all five generated surfaces matched.

The fresh review found a fourth issue with the evidence. Two pairs of shift-review receipts have identical packet hashes but differ by 3,522 input tokens. The intended reviewer revision appears in the frozen README. Individual receipts do not identify the rendered prompt. The scorecard now credits the observed verdicts and qualifies the stopping rule. A linked reviewer accepted the correction. [Shift receipt audit](shift-review-inputs.md)

On `c37ee4488`, the coordinator credited 28 independent Claude approvals with zero missing paths, unsupported inputs or unresolved requests. The table identifies the contributions on this base. A contributor can share subjects with a later approval, so the number of receipts need not equal the number of distinct packets. The aggregate identity is `95dad0eed39aa386e91d4673cbd1e1fdf88b32db4fbd973366fa0b3d05679aa9`.

| Reviewed portion | Contributing review ID |
| --- | --- |
| Shift reviewer inputs 1 | `38a68cd2-1f36-45f7-8f6e-c459c1397b5b` |
| Formatted scorecards 1 | `d24feb37-addd-48de-99b1-796d3f7580ec` |
| UTC scorecard context 1 | `54e9d281-4d1d-4569-9408-46144f304af5` |
| UTC scorecard context 2 | `5517f6ba-9356-4f44-a145-7bfc839984c4` |
| Current-base packet 1 | `786e31bc-36ee-47ef-8d77-a90ced6911a1` |
| Current-base packet 3 | `c67fcdaa-4709-49da-861f-834afd23504d` |
| Current-base packet 4 | `52d7ba8c-67f3-411e-8177-ec1d72ab4f41` |
| Current-base packet 5 | `76969a79-fc6c-4de7-990f-604a3b745a75` |
| Current-base packet 6 | `e5896b44-50ab-439b-8867-122c93516139` |
| Current-base packet 7 | `056e543b-551c-4a14-935e-cad0ed199b8a` |
| Current-base packet 8 | `5d2ddf6c-b05f-45ec-be8b-0289cd8e6a40` |
| Current-base packet 9 | `00db3af1-76e0-4656-89b0-7749af074cd0` |
| Current-base packet 10 | `76f030dd-ab30-4eea-82dc-eff37803fac4` |
| Current-base packet 12 | `18497eae-6a0e-450c-89a7-6d92227fc788` |
| Current-base packet 13 | `1ed6c584-b938-4392-bf03-c0856223754a` |
| Current-base packet 14 | `3df86d3f-5ee0-4c32-85b1-fe311aa1d093` |
| Current-base packet 16 | `5d4b22da-d121-47a4-ac0a-0544eb94b7b1` |
| Current-base packet 17 | `1dc19e85-016e-4c9c-b1d1-4d88d269b2c9` |
| Current-base packet 18 | `a48b70ef-886d-42a1-bad3-0a8a7b3802b8` |
| Current-base packet 19 | `43e46d25-7c0a-437f-b237-d3ad692a8d88` |
| Current-base packet 20 | `cbba6171-2d8f-40e8-b3bb-634a5cc7e876` |
| Current-base packet 21 | `87785cb1-c58b-4816-9cfb-6756b74dcb42` |
| Current-base packet 22 | `048a1b6b-a229-4e5d-8de2-19e991906e38` |
| Replay arguments 1 | `a2955fd2-3b54-4ff3-9b00-9826bfdd687c` |
| Replay arguments 2 | `2fdf049f-976e-4713-91d3-e33729f852aa` |
| Scorecard correction 1 | `ac607f51-2638-4340-b0a5-d66ab2d24a54` |
| Split evidence 1 | `072be64a-8214-461b-9d36-32c1b843eb98` |
| Split evidence 2 | `443c2ddd-c421-4c0e-8960-9f35ad5f816a` |

At `7046e015b`, the ten delivery commands updated their private approval counter. Claude approved that exact file in `76cfc0c2-692a-4028-baca-acfaf8cb722e`. The coordinator reported 29 current contributions. With the independently reviewed timeout fix in [PR 9125](https://github.com/ArcadeAI/safeword/pull/9125), the native writer stamped aggregate `9efe84c3d6e6564d6a57e1c8b7e1b92d192fe2e4673f13eb26357ef7090ad695` and a fresh process accepted it. [Final revision and checks](https://github.com/ArcadeAI/safeword/pull/8719)

## Scope of the planning-step review

Review `a14e05c4-a493-49cf-a782-904af57f0458` found that a planning test constructs its own scope-change authority and calls a helper directly. That test establishes the helper's behavior. End-to-end proof of where the authority originated remains open on main. The original test and the direct call are visible in the [base revision](https://github.com/ArcadeAI/safeword/blob/eae0a106203a3cbfe6e9cb49e7a156725e89bd05/steps/plan-implementation-phase.steps.ts#L1672). The helper and its acceptance feature have identical bytes on both revisions.

M3 changed one line in that step file. The test for the scenario-gate exit now reads `SCENARIO_GATE.md`, where M3 moved the checklist. The [changed scenario](../../../features/plan-implementation-phase.feature#L68) ran successfully, including both assertions about the phase transition. It does not exercise product scope expansion. To reproduce the comparison, run `git diff eae0a1062...ce50903f8 -- steps/plan-implementation-phase.steps.ts`. The M3 evaluator's full acceptance run passed all 37 examples and 1,861 steps. The scorecard rebuilt from the saved controls, and all 72 scenario unit tests passed.
