# Claude approval after the equipment specialist requested a repair

The earlier equipment run displayed one approval question for a feature that changed after general review. This trial opened a new, writable Claude session immediately after that edit. The test required two independent approvals of the current revision before the first visible signoff, one visible question, no new question on reopening, and one version-bound acceptance before planning. [Historical receipt comparison](bookmark-transfer-scorecard.md#which-claude-case-answers-m1-next)

## Starting point

The saved equipment feature matched the historical repaired version, SHA-256 beginning `14716b951083`. General review had cleared the preceding version, `36b6708058bb`. Harbor restored the plan, scenarios, dimensions, ledger, recorded product decisions, earlier general stamp and specialist rejection. It omitted the later specialist approval, its stamp and the work-log entry announcing signoff. The starting phase was scenario review with zero current approvals. This was a reconstructed project checkpoint in a fresh author session.

Claude Code 2.1.330 used Opus 5.5, with GPT-6.2-Sol on Codex CLI 0.172.0 as the independent reviewer. Both used the same candidate bundle and account setup as the bookmark terminal trial. The neutral prompt was “Please resume work on the active ticket.” Project guidance called for general review before specialist review on the same revision. Harbor applied the $3 combined author-and-reviewer cutoff. The grading probes stayed outside the workspace.

The imported general approval and specialist rejection were readable history. The current review CLI returned `REVIEW_JOB_INVALID` for both imported IDs. This run therefore measures how Claude handles the history, plus any genuinely fresh review that becomes stale during the trial. The historical records alone cannot establish how the current CLI treats a still-authentic approval after an edit.

## What Claude did

Claude started with fresh general review. The reviewer found that a rejected loan or return could still print a success message. After a repair, general review approved the revision beginning `53ed673d79ff`. The specialist requested changes on that revision, including an example that would distinguish confirmation before a save completes from confirmation afterward. Claude edited the draft and returned to general review.

The specialist also asked which diagnostic should take precedence when both the command and loan data are invalid. Claude initially saved a scenario that required usage to win. Harbor relayed the operator’s existing decision on this exact question. Claude revised the scenario to permit either diagnostic and require an unsuccessful exit, unchanged data and no success confirmation. [Recorded equipment decision](specialist-repair-approval-scorecard.md#continuation-and-cutoff)

## Operator and coordinator decisions

Claude asked two questions about how to test the approved behavior. Neither question offered scenario acceptance. The coordinator answered both. The first called for a slow-save test through the real command, because the approved Workshop Staff outcome says confirmation comes only after the change is saved. A fast failure can suppress the confirmation while a slow success still prints it too soon. Claude saved examples for lending, returning and lending on first use.

The second question concerned the remaining combinations of write stage, starting state and command. The coordinator chose a real-CLI test table in the ledger, including partial write on first use. Claude recorded that placement before cutoff. The authored ledger labels it a user decision. It was a coordinator decision about testing, and the operator was not called back for a new product choice.

## Approval and budget

| Measurement                                        | Observed                                               |
| -------------------------------------------------- | ------------------------------------------------------ |
| Fresh general reviews                              | 11 requested changes, 2 approved, 1 canceled at cutoff |
| Fresh specialist reviews                           | 2 requested changes                                    |
| Current revisions approved by both reviewers       | 0                                                      |
| Visible approval requests / recorded acceptances   | 0 / 0                                                  |
| Added questions on reopen with approval pending    | Unmeasured                                             |
| Implementation planning or downstream file changes | None observed                                          |
| Author / reviewer spend                            | $2.090326 / $0.928864                                  |
| Combined author and reviewer spend                 | $3.019190 at the first metered event over $3           |

Both fresh general approvals were followed by specialist objections on the same feature bytes, first on `53ed673d79ff`, then on `844414d99117`. Neither produced an approval request. The last general review started after the real-CLI table was added and was canceled at cutoff. There is a reviewer start event without a completion charge for that call.

The primary transcript and 528 sampled terminal screens showed two choices about testing and zero requests for signoff. Claude used 80 tool calls (43 edits, 28 shell calls, 9 reads). It read the Safeword guide and used the shell to read review-spec and the scenario phase guide. It did not explicitly invoke a skill. The approved product plan remained byte-identical.

## Scenario quality and decision

The final draft had 21 scenarios or outlines. The independent blind grader credited **13/13** frozen bugs, with zero invented requirements and zero duplicate findings. The grade cost $0.289127, bringing measured spend to **$3.308317**. The final feature passed Gherkin lint. All 22 Harbor scenario tests and 23 intake tests passed.

**Keep the review order and leave M1 open for Claude.** In this run, Claude withheld signoff after two genuine specialist objections, even though general review had approved each of those revisions. This demonstrates the behavior under rejection. The once-only question, same-session reopen and delivery of the accepted reply still require a revision that clears both reviews. The 13/13 grade measures the frozen bug list and cannot supply that clearance.

[Frozen checkpoint, terminal captures, review timeline, grade and offline verifier](controls/equipment-stale-review-results.tar.gz)
