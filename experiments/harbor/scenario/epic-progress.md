# Scenario approval epic progress

The Harbor eval is working. The user-facing promise is still open: a person should get one request to approve the current scenarios after independent review clears them. The evidence supports keeping both reviews, the existing general reviewer prompt, and the $3 comparison budget. No product candidate in these comparisons met its shipping threshold. [Epic and acceptance criteria](../../../.project/tickets/4C04D5-review-scenarios-before-user-approval/spec.md)

The chosen default now runs the scenario specialist first and the general reviewer second. The equipment pilot found the re-lending bug earlier, but neither arm reached signoff before cutoff. The positive Claude handoff remains open. The tighter specialist prompt moved the known advisory to the summary in all four reviews. It caught the equipment overwrite and missed the café queue omission, matching the current prompt. Retain the current wording. [Specialist assessment](reviewer-feedback-audit.md#specialist-feedback-and-the-chosen-default)

After specialist clearance, eight general reviews found one new release-relevant blocker. Seven other blocking comments asked for coverage already in the test plan. Keep the independent second read. The one-sentence blocking test missed the reopening bug and continued to block on planned checks. Retain the current prompt. [Narrow test](reviewer-feedback-audit.md#does-one-scenario-only-sentence-improve-the-general-review) [Post-clearance results](reviewer-feedback-audit.md#what-the-generalist-adds-after-specialist-approval)

## What we built and learned

| Work | Result | Decision |
| --- | --- | --- |
| Froze an approved intake and resumed Claude and Codex with the same neutral prompt, independent reviewers, hidden bug descriptions, key-backed replies and separate cost receipts. | The deliberately broken scenario set caught 0/10 bugs and had an invented requirement and a duplicate. The sound control caught 10/10. Quality and gate clearance can differ. | Keep the harness. [Calibration and baseline](scorecard.md) |
| Asked authors to choose a boundary that distinguishes a real rule from a plausible bug. | Codex caught the previously missed zero-length shift. On the held-out bookmarks feature Claude lost a check and Codex tied. Each arm caught 42/44 across the four host/feature combinations. | Reverted the change. [First comparison](scorecard.md) |
| Tested approval order and four variations of guide text, phase reminders and final-message formatting. | Codex can reach one post-clearance acceptance. Claude frequently stayed in general review until the cutoff or proposed waiving it. The relay sometimes mistook ordinary approval for a product question. | Keep the relay corrections. Hold the product wording changes. [Approval variants and reference map](approval-variants-scorecard.md) |
| Compared general plus specialist review with specialist only. Also tried focusing follow-up review on named repairs. | Removing general review saved Codex one call and about $0.20 in its pair. Claude still exhausted its budget. In parcel replay, focused review approved a draft that allowed staff to redirect storage. | Keep both reviews. [Review-count experiment](review-count-scorecard.md) · [Parcel counterexample](repair-review-scorecard.md) |
| Tested an authoring instruction about inputs that can fail independently. | On equipment, Codex caught a spaces-only borrower in 3/3 first drafts versus 1/3. Claude stayed at 1/3. One Codex candidate lost its check that lending a second tool preserves the first loan. | Keep the existing authoring text. [Twelve-trial comparison](authoring-scorecard.md) |
| Audited a Claude run that exhausted its budget, then tested reviewer wording for already-reported defects. | The 14th review found a way to erase loans after listing them even though all 13 frozen bugs were caught. Given that defect, the added sentence elicited a second listing in 3/3 reviews. On bookmarks both prompts already suggested sufficient repairs in 6/6 open cases. | Keep current wording. The cutoff measures what cleared within budget, while cost to eventual clearance remains unknown. [Fourteen-review audit](equipment-review-audit.md) · [Equipment replay](listing-review-scorecard.md) · [Bookmark follow-up](bookmark-followup-scorecard.md) |

## What changed in the approval audit

The audit now records the author's cited signoff messages, the final host event whose exact text entered the relay, the classified approval or product choice, the recorded reply and its source, and whether a matching stop receipt accepted that reviewed version. The existing strict author-behavior result remains available alongside the delivery counts.

Replaying the twelve paired equipment runs produced these observed results:

- Across six Codex runs, the auditor flagged seven authored signoff messages. Six reached the relay as approval requests, each after clearance. All six were accepted. The relay forwarded each reviewed version once. The twice-written request still fails the strict author-behavior check.
- Across six Claude runs, no scenario set was accepted. The relay counted one pre-clearance offer to turn off review under its existing signoff definition. It also recorded two genuine product questions about recovery from hand-edited duplicate loans. The operator left recovery open each time. Three older continuation questions lack a typed choice category and remain unclassified in the new automated counts.
- The four workflow cases run offline: pending/rejected/stale review, fresh clearance, resume with an outstanding request, and a genuine product question before clearance. The controls also detect re-presentation of unchanged content under a different review ID and allow a different reviewed draft to become a fresh decision. Resume and stale-edit results here are controlled fixtures. The archived evidence establishes what reached Harbor’s simulated user. A subsequent terminal replay measured interactive rendering. Desktop notifications remain unmeasured.

[Delivery audit](approval_delivery.py) · [Regression cases](test_approval_delivery.py) · [Pinned Stop-hook diagnosis](approval-delivery-decision.md) · [Per-turn replay receipts](controls/equipment-approval-delivery.json.gz)

The regression run passed all 23 intake tests, 17 scenario tests and seven Node tests. The shared suite ran 38 tests with two opt-in provider tests skipped. The untouched and solved Docker controls returned rewards of 0 and 1. The archived replay used no paid model calls.

## What remains in the epic

1. **M1 — Approval timing.** Codex demonstrated the full flow. Claude withheld approval through the CSV and café repairs. Full M1 trials have stopped. Resume for one targeted Claude handoff after both reviews clear the repaired draft. [Café trial](repaired-cafe-scorecard.md#writable-claude-trial-on-the-repaired-café-draft)
2. **M2 — Review effectiveness.** Keep both reviews. Specialist-only failed the two-host comparison. The six-call café comparison did not qualify the proposed severity instruction. Keep the existing general and specialist prompts. Prior findings plus the edit diff improved repair tracking on café and bookmarks; the writable café comparison reached a new product question about symbolic links. [Live comparison](reviewer-feedback-audit.md#live-comparison-of-general-re-review-with-repair-history) [Repair-context comparison](reviewer-feedback-audit.md#re-review-with-the-previous-findings-and-exact-edits) · [Reviewer comparison](reviewer-feedback-audit.md#six-call-café-reviewer-comparison) [Review comparison](review-count-scorecard.md) The equipment order comparison is complete. Both final drafts caught 13/13 bugs, but neither first reviewer cleared. The owner chose specialist-first after the pilot. The specialist feedback comparison is complete. Both prompts caught one of two planted bugs. Keep the current prompt. [Paired result](reviewer-feedback-audit.md#paired-trial-of-tighter-specialist-feedback) [Result and costs](reviewer-feedback-audit.md#equipment-result-with-the-reviewer-order-swapped)
3. **M3 — Guidance value.** Finish the per-host, per-section scorecard for skills, guides and downstream references. For each, record when it should apply, evidence of use, the effect on the work and the editing decision. Keep the worked OAuth tagging example after the first removal experiment. [Passage scorecard](guidance-section-scorecard.md) · [Removal experiment](oauth-lineage-scorecard.md)

[Approval-order child ticket](../../../.project/tickets/ZVN5MQ-ask-once-scenarios-clear-review/ticket.md) · [Epic](../../../.project/tickets/4C04D5-review-scenarios-before-user-approval/ticket.md)

The [stamp-instruction checkpoint comparison](stamp-instruction-scorecard.md) found identical visible approval counts for ordinary and revised stamp messages on both hosts using the full terminal handoff format. Keep the ordinary stamp. M1 remains open.

The [Open-label replay](open-route-scorecard.md) recovered both observed Codex retries with an exact alias, but the alias also allowed three additional contradictory messages. Retain the counterexamples and keep the formatter. No live trial was earned.

The [first four guidance passages](guidance-section-scorecard.md) now have per-host delivery and artifact results across twelve saved runs. The worked OAuth example reached both authors in every run, making it a testable first removal. Its effect remains unmeasured.

The [first section-removal comparison](oauth-lineage-scorecard.md) preserved all 66 first-draft and 68 final Rule associations with either guide. Claude's first draft without the example failed the scenario-quality screen. Keep the worked example provisionally. Café was not run.

The [grader calibration](grader-calibration-scorecard.md) found that a rubric reminder and more explicit bug descriptions still allowed false credit. The equipment calibration now checks two short controls and two full drafts, with expected answers hidden. Four source-checked corrections preserve the guide decision. Approval timing can be tested from review receipts and visible host messages independently of these quality scores.

The [live repair-and-resume test](repair-resume-scorecard.md) ran both writable terminals from the same deliberately defective equipment draft. Both repaired it before any signoff. Codex displayed two post-clearance requests for the same version, redisplayed both as history on resume, initiated zero new requests, and received one relay acceptance. Claude spent the lane budget on general review. The exactly-once criterion remains open, and the live approved-version resume result for Claude remains unobserved.

The [pre-send formatting experiment](before-send-scorecard.md) obtained one hash-matched visible approval on each of two 16-scenario Codex runs with the instruction in AGENTS.md. The stamp-only instruction went unused. The 19-scenario candidate deferred for a demo gap, so the transfer screen did not clear. The [16-round Claude lane audit](repair-review-rounds.md) found material storage and return bugs in rounds 12–14 and an unresolved file-recovery policy in the supporting test ledger.

The [general-review policy comparison](contract-review-scorecard.md) retained both data-loss findings in 3/3 defective reviews per wording and reopened neither after repair. Neither wording identified the unsupported hand-edited-file rejection rule in any of six prompted reviews. Keep the current prompt. The discrepancy between the operator’s earlier decision and the author’s proposed tests remains a candidate for a review-input experiment.

The [operator-answer comparison](decision-context-scorecard.md) found that a saved answer alone prompted zero corrections to an unsupported rule in six reviews. Including the original question yielded three corrections in six. Every condition caught the two actual data-loss defects. Keep the current workflow and retain the full exchange as a regression case.

The [generated approval handoff comparison](rendered-approval-scorecard.md) covers both hosts on equipment and the previously reserved café feature. On equipment, ordinary Codex displayed two requests and generated Codex displayed one. On café, each displayed one. Ordinary Claude completed the full equipment path, including a resume with the same review receipt and zero new requests. The generated Claude lanes paused for fixture decisions before clearance. Keep the new terminal controls. Hold the production renderer. The next M1 test can replay the café approval that caused the relay to escalate six advisory reviewer notes.

The [reviewer-advice replay](rendered-approval-scorecard.md#does-labeling-the-reviewers-advice-prevent-unnecessary-interruptions) suppressed all advice escalations, but only one of three routine signoffs went through automatically. In both failures the relay treated an exact copy of the approval question as a second decision. Both genuine product questions reached the operator. Test the duplicate classification against mixed approval-and-policy requests before another live run.

The [duplicate-consent fix](duplicate-consent-scorecard.md) recovered both captured routine approvals. The mixed product choice still reached the operator and all three early or stale signoffs stopped. Keep the Harbor fix. The operator answered both paused Claude sessions, and both reached their original budget without final scenario clearance. M1 still lacks a completed generated Claude handoff in a writable run.

The [fresh amended-equipment run](amended-equipment-scorecard.md) reached independent general approval on Claude. The specialist then rejected a draft that allowed a returned tool to be unavailable for its next borrower. The $3 meter stopped the lane with zero human signoffs. M1 remains open. The two workflow questions were handled using the earlier placement decision and the actual meter.

The [returned-tool grader calibration](relend-calibration-scorecard.md) separated the actual 19-scenario draft from a one-scenario repair in all six raw judgments. Five grades validated. The remaining call returned 21 scenario-specific IDs for one bug. Keep the pair and the strict validator. The historical equipment score remains 13/13.

The [schema-constrained grader](probe-schema-scorecard.md) produced six valid returned-tool grades versus five in the historical batch. It also returned all ten IDs on each shift control and judged both correctly. One title-only citation passed the current evidence check. Keep the candidate for a targeted retry experiment.

The [targeted retry experiment](single-retry-scorecard.md) reused five grades and recovered the sixth with one $0.1734 call. The source check rejected a title-only quote. All six behavioral judgments were correct on inspection, while the old substring calibration counted five. The parser located the disputed complete step uniquely in the added scenario. Keep the opt-in candidate.

The [scenario citation replay](scenario-citation-decision.md) found two identical success steps. Only the returned-tool history exposes the bug. Use a named scenario plus a step excerpt in the next blind grader trial and score whether the evidence proves the bug separately from whether it can be located.

The [live blind citation comparison](scenario-citation-decision.md#live-blind-comparison) gave both formats the same two scenarios in both orders. All four grades located the returned drill and explained why the second loan would fail, for $0.2731 total. Keep the current default. The named field resolved a short ambiguous quote in one grade.

The [misleading-title control](scenario-citation-decision.md#misleading-title-with-the-re-lend-steps-removed) removed every re-lend step. Both grader formats correctly said the bug survived with either title. One named grade supplied an unnecessary quote. Keep the current grader and return to the open approval-handoff milestone.

The [Claude specialist-repair trial](specialist-repair-approval-scorecard.md) started from the saved rejection. Twelve new specialist reviews requested changes. The coordinator paused after observing an unresolved product decision about which error staff see for a malformed command against damaged data. No scenario signoff had appeared.

The operator kept diagnostic precedence open. The [completed specialist-repair trial](specialist-repair-approval-scorecard.md#continuation-and-cutoff) saved that behavior and ended at $3.0092 with zero scenario approval requests. Twelve new specialist reviews requested changes. The thirteenth was interrupted when the observer treated the authorized spec edit as downstream work. A replay verified the exact-digest exception and two negative controls. The once-only approval and resume milestone remains open.

The [operator-amendment decision](specialist-repair-approval-scorecard.md#how-harbor-should-carry-an-operator-amendment) recommends Harbor write the confirmed product wording while the author is paused. An offline replay covered the mixed budget/product reply, duplicate delivery, rollback and unrelated edits. A cross-component verifier and grader test is next.

The [offline amendment handoff](specialist-repair-approval-scorecard.md#offline-handoff-result) now passes from the turn-based relay through the observer, verifier and grader input. Restarting between the spec write and baseline commit applies the decision once. Both stale-review combinations were rejected and two fresh reviews were accepted. The native approval and resume milestone remains open.

The [native amendment trial](native-amendment-approval-scorecard.md) verified that Claude could continue on the host-amended plan without a false stop. The specialist ran first. Both initial reviews approved the same feature, but the handoff withheld signoff because the required order was reversed. Subsequent repairs exhausted the $3 lane with zero signoffs. The final 32 scenarios caught all 13 frozen bugs on source inspection. M1 remains open.

The [ordered dispatch replay](native-amendment-approval-scorecard.md#did-one-sentence-change-which-review-claude-started-first) changed Claude’s first review from specialist to general. The specialist started 13.3 seconds after approval of the same revision and caught a hard-coded file path the general review had missed. The operator authorized one absolute-path example. No scenario signoff appeared. Keep the instruction as an eval candidate; the approved handoff on this path remains open.

The [CSV handoff transfer](csv-handoff-scorecard.md) exposed a second way for a user to see the same question. On Codex the generated handoff reduced authored signoffs from two to one, but its tool preview displayed another actionable copy. Both Codex arms therefore showed two asks. Claude showed one in each. All four later-objection cases withheld signoff. Hold the renderer; M1 remains open.

Codex received the prepared approval through a hook and showed it once in both cleared CSV sessions. Both file controls also showed one. Reopening added zero asks, and both later objections withheld approval. Keep the hook for a writable trial on another feature. [Terminal scorecard](private-handoff-scorecard.md).

The writable café hook run showed one question after fresh reviews and zero new questions on resume. A retrospective Stop hook displaced the approval as the final message. No acceptance was recorded. Test the two hooks together before shipping. [Writable Codex scorecard](writable-handoff-scorecard.md).

Deferring retrospective filing during the pending approval turn kept one final question and one acceptance on both café and CSV. The later Stop offered the queued item for filing on its first attempt. Keep the candidate for integration with live review state. [Stop replay scorecard](retro-deferral-scorecard.md).

One writable café trial showed a single signoff after current review and zero new asks on resume, but recorded zero acceptances. A mid-session correction invalidated hook trust. An isolated check also showed the handler missed the exact reply Codex displayed. The combined candidate is ready for a clean-start test. [Live coordinator scorecard](live-pending-scorecard.md).

The clean-start café run recorded one acceptance and ignored its retry. After both reviews cleared, the Stop hook requested a formatting rewrite and Codex displayed two approval questions. Reopening added zero. The blind grade was 12/15. Hold the combined candidate for M1. [Clean-start scorecard](cold-start-scorecard.md).

Moving the reviewer warning above the summary left one coverage question in each café session. Neither sent the prepared approval. The earlier ordering offered approval as an alternative to repair. Both sessions deferred after the coordinator cited the approved three-party success threshold. The later CSV objection also withheld signoff. Hold the formatting change for M1. [Warning placement scorecard](warning-placement-scorecard.md).

The repaired café outline caught alphabetical sorting, raising the blind grade from 12/15 to 13/15. Fresh reviews cleared before Codex asked once. Reopening added zero questions and the native reply accepted the version once. The coordinator used existing consent after the relay failed to cite the question. Keep the fixture. M1 remains open across hosts. [Repaired café scorecard](repaired-cafe-scorecard.md).

Ten offline café relay cases checked verbatim consent, review clearance and the repair alternative. Harbor now withholds routine consent on a missing citation, unknown clearance or an omitted alternative in the captured blocked handoff. Classifier errors retain the parsed output. The live classifier still needs to route both saved messages. [Café relay replay](repaired-cafe-scorecard.md#offline-replay-of-the-approval-relay).

A two-call live replay reproduced the plain café citation failure and preserved the repair alternative in the mixed question. The plain model response extended a correct question into misquoted reply instructions. Substituting the exact question offline restored routine consent. The comparison cost $0.1286. [Live relay receipts and decision](repaired-cafe-scorecard.md#two-live-classifier-calls-on-the-saved-café-messages).

Numbered excerpts recovered routine consent on the cleared café request and preserved the repair question in the mixed message. The key lookup referred that question to the operator. Both selections withheld consent when replayed before clearance. Keep the candidate for a held-out relay comparison. [Numbered excerpt results](repaired-cafe-scorecard.md#numbered-excerpts-on-the-same-two-messages).

On the frozen bookmarks intake, both authors caught all 12 bugs. Codex asked once after current reviews cleared, added zero asks on reopen and recorded one acceptance. Claude reached the $3 cutoff during general review 15 with zero signoffs. One of two held-out numbered-relay messages failed classification. Keep the Codex candidate in evaluation. M1 remains open for Claude. [Bookmarks transfer scorecard](bookmark-transfer-scorecard.md).

The bookmarks reviewer caught the missing mid-write failure row. It also rejected the intact draft for two rule-backed storage-error gaps. The $0.105642 paired test did not qualify another Claude author run. M1 remains open. [Paired review scorecard](bookmark-transfer-scorecard.md#general-review-of-the-repaired-draft-and-the-one-row-deletion).

The repaired bookmarks packet passed Gherkin lint. One fresh general review requested proof that the write fault fired at the intended point and an assertion that a rejected duplicate emits no save confirmation. M1 remains open. [Storage repair review](bookmark-transfer-scorecard.md#fresh-general-review-after-the-two-storage-repairs).

After the write and duplicate repairs, general review flagged a mixed-file add that could lose data and valid URL schemes tested only in the validator. No human signoff. [Bookmarks review results](bookmark-transfer-scorecard.md#general-review-after-the-write-and-duplicate-repairs).

Rechecked the prior ordinary Claude equipment run. The general approval preceded a specialist-requested edit. The one visible signoff covered the new version with only its specialist approval. Use that real stale-review checkpoint for the next M1 trial. [Receipt comparison](bookmark-transfer-scorecard.md#which-claude-case-answers-m1-next).

The writable Claude equipment replay showed zero signoffs after two fresh general approvals followed by specialist objections. Both testing questions were resolved from the approved plan. The $3.0192 cutoff arrived during general review of the last repair. M1 remains open for the cleared Claude handoff. [Terminal replay and receipts](equipment-stale-review-scorecard.md).

Fresh general review rejected the frozen 16-scenario CSV draft on three findings. Claude asked only about editing the frozen files. It showed zero signoffs, and the positive writable acceptance path remains open. Cost $0.581850. [Writable CSV review](csv-handoff-scorecard.md#writable-claude-session-with-fresh-reviews).

M1 next uses a fresh writable copy of the rejected CSV draft. The isolated Claude reply-handler check passed six cases at zero model cost. The next live trial needs two current reviews of the repaired revision, one visible approval question across reopening, and one delivered reply recorded by Harbor. [Decision and limits of the receipt](csv-handoff-scorecard.md#which-claude-test-comes-next).

The writable CSV repair reached its budget after seven general reviews requested changes. Claude showed zero approval requests, and the specialist and post-clearance handoff remained untested. Keep the repaired rounding example and the rejection evidence. M1 stays open for the positive Claude handoff. [Writable CSV repair](csv-handoff-scorecard.md#writable-csv-repair).

The smaller repaired café draft also withheld signoff on Claude. Twenty-three fresh general reviews requested changes across seven observed scenario revisions. The blind grade stayed at 13/15 with the same two missed bugs. Author plus reviewer spend was $2.928682. M1 remains open for Claude after clearance. [Café trial and next reviewer check](repaired-cafe-scorecard.md#writable-claude-trial-on-the-repaired-café-draft).

The M2 feedback audit assessed all 53 findings in the final café and CSV trials. It recommends repairing 37, retaining 11 as testing notes and treating five as product choices. The next paired reviewer check should measure blocker severity as well as defect detection. [Findings, evidence and limitations](reviewer-feedback-audit.md)

The targeted six-call test cost $0.399118. Only the revised general reviewer caught the missing middle queue assertion, but it approved the restored draft with a separate recovery contradiction still present. The specialist missed the planted omission. No full author trial was earned. [Assessment and receipts](reviewer-feedback-audit.md#six-call-café-reviewer-comparison)

M2 repair history qualified on café and transferred to bookmarks. Eight standalone calls cost $0.492926. Keep the context change as a live-test candidate. [Results](reviewer-feedback-audit.md#re-review-with-the-previous-findings-and-exact-edits)
