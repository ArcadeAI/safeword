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
