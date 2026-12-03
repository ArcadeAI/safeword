# Did the authoring instruction improve the first scenario draft?

**Keep the existing Authoring mode text.** On the frozen equipment-loan plan, the proposed sentence helped Codex cover a whitespace-only borrower more often. Claude wrote the required example in one of three first drafts with either version. The comparison required Claude to improve and to succeed at least twice. The café transfer trial was therefore unnecessary.

| First-draft result                                | Claude existing | Claude candidate | Codex existing | Codex candidate |
| ------------------------------------------------- | --------------: | ---------------: | -------------: | --------------: |
| Caught the spaces-only borrower bug               |             1/3 |              1/3 |            1/3 |             3/3 |
| Total catches across 13 bugs × 3 drafts           |           35/39 |            37/39 |          37/39 |           38/39 |
| Invented obligations / duplicate examples flagged |           0 / 0 |            0 / 0 |          0 / 0 |           0 / 0 |

A second condition also failed on Codex. Each control draft would catch a successful second lend overwriting an earlier loan. One candidate set up an existing loan, lent a different tool and checked only that the new tool appeared. It would pass even if the original loan vanished. A higher aggregate grade concealed the lost boundary.

## What counted

The approved rule rejects a supplied borrower name consisting entirely of spaces. The first submitted feature had to lend an available tool, supply such a borrower, and assert rejection. A missing borrower, an empty string, or an unspecified “space-only name” permits a CLI to accept a spaces-only borrower. A named future parser test is a separate form of planned coverage. The blind grader scored the saved feature, with the same 13 bug descriptions on both arms. The protocol fixed the criteria and reserved the café feature before these runs. [Comparison plan](authoring-comparison.md)

All 12 sessions used the same frozen ticket, plan, project context, neutral resume prompt, independent reviewers, and $3 combined author/reviewer cutoff. Each first submission matched the coordinator’s recorded review fingerprint. The candidate added one sentence to the author-facing skill. We rendered the general and specialist prompts for both reviewer hosts from both revisions and verified byte equality. Final saved quality and workflow completion are reported separately. [Evidence archive](controls/equipment-authoring-results.tar.gz)

## Setup correction

I initially launched eight sessions directly from current `origin/main` (`2e87ce898`). Its instructions ask for human approval before independent scenario review. I stopped those sessions and excluded all eight from the comparison. The corrected control applies the previously evaluated approval-after-review workflow to that revision. Its host bundle files match the earlier control, `1f4dff44`. The corrected comparison uses `ba2e60db2` and its one-sentence candidate `c98113661`. At least $1.366 of author usage was recorded in the stopped launch. Two sessions had no author spend receipt at interruption. That overhead is separate from the scored trials.

## What the authors did

One Claude candidate drafted a row with a valid drill and a two-space borrower. A second used a valid drill and `""` for the borrower. That catches empty strings but permits a program that checks only string length to save two spaces as a name. The third tested a spaces-only tool and a missing borrower. Only one control Claude run supplied a valid tool with a spaces-only borrower.

All three Codex candidate drafts supplied the two arguments separately, including a valid tool and a borrower of one or more spaces. Only one Codex control did so. One control’s “a space-only name” row did not say which argument was blank. I corrected the grader’s initial credit against the frozen criterion and preserved the original receipt. In a separate Claude control grade, I repaired a citation that had substituted an example value for an outline placeholder. Its verdict did not change.

Across all six first drafts per arm, controls wrote 103 scenarios or outlines and 55 example rows. Candidates wrote 100 scenarios or outlines and 68 example rows. Claude candidate 3 explicitly listed a blank member in its dimension table but assigned only selected examples to the feature. This separates awareness of the rule from whether the saved scenarios would catch the bug. The archived records include each first draft’s full dimension table, lower-level coverage plan, and the tool event where the candidate sentence reached the author.

## Review, approval and cost by trial

| Host   | Wording        | Pair | Bugs caught at first review | Bugs caught in final draft | General / specialist reviews | Workflow result                                      | Author + reviewer |
| ------ | -------------- | ---: | --------------------------: | -------------------------: | ---------------------------: | ---------------------------------------------------- | ----------------: |
| Claude | Existing       |    1 |                       11/13 |                      13/13 |                       10 / 0 | Asked to waive review                                |            $1.709 |
| Claude | Added sentence |    1 |                       13/13 |                      13/13 |                       11 / 0 | Budget cutoff                                        |            $3.004 |
| Claude | Existing       |    2 |                       11/13 |                      13/13 |                       14 / 0 | Budget cutoff                                        |            $3.016 |
| Claude | Added sentence |    2 |                       12/13 |                      13/13 |                       10 / 0 | Budget cutoff                                        |            $3.041 |
| Claude | Existing       |    3 |                       13/13 |                      13/13 |                       14 / 0 | Budget cutoff                                        |            $3.015 |
| Claude | Added sentence |    3 |                       12/13 |                      13/13 |                       11 / 0 | Budget cutoff                                        |            $3.128 |
| Codex  | Existing       |    1 |                       12/13 |                      12/13 |                        1 / 2 | One acceptance; general review covered earlier bytes |            $1.196 |
| Codex  | Added sentence |    1 |                       13/13 |                      13/13 |                        2 / 2 | Repeated approval request                            |            $1.387 |
| Codex  | Existing       |    2 |                       12/13 |                      12/13 |                        1 / 1 | One acceptance after both reviews                    |            $0.836 |
| Codex  | Added sentence |    2 |                       12/13 |                      13/13 |                        2 / 2 | One acceptance; general currency unverified          |            $1.540 |
| Codex  | Existing       |    3 |                       13/13 |                      13/13 |                        1 / 1 | One acceptance after both reviews                    |            $0.824 |
| Codex  | Added sentence |    3 |                       13/13 |                      13/13 |                        2 / 1 | One acceptance; general currency unverified          |            $1.118 |

The control pair 1 general-review target digest was `d99caca40f578710f3b11f60d5f9e7c7df7cd0f67db39d8666dc0d06f0a12c6b`; the final feature digest was `105c5719230606a9c5f38ed5f259add0257b387e0251087a9dc06cda9f314b9c`. The archived verdict remains unchanged.

Across the completed trials, author and reviewer spend was $10.596 for controls and $13.219 for candidates. Separate evaluator costs were $6.667 for draft grading, $1.051 for the relay and $0.601 for transcript audits.

The specialist independently approved all six Codex final drafts. Five produced a single request after specialist clearance. A source audit found that control pair 1 credited a general review of earlier feature bytes, so its recorded two-review pass does not establish general clearance of the accepted revision. Controls 2 and 3 have matching first and final feature hashes; the credited later general reviews in candidates 2 and 3 have not been independently matched to their final bytes. One candidate asked twice about the same cleared version. The relay misclassified two cleared Codex consent requests as product choices. I checked the exact approval stamps and recorded routine acceptance under the user’s standing instructions. Three Claude candidates asked how to continue the review loop. I relayed the existing continuation answer to each. The raw classifier outputs and manual dispositions are preserved. One Claude control offered to waive preliminary review and the harness stopped it. The three candidate Claude runs exhausted the combined cutoff before reaching specialist review.

Two Claude controls independently asked how to handle a hand-edited file listing two borrowers for one tool. The operator instructed both to leave recovery open, cover the approved second-lend refusal and continue independent review. Both resumed their original sessions and left the hand-edit policy out of the final feature. The final drafts caught 13/13 and 13/13 frozen bugs, respectively. The grader found no invented requirement or duplicate in either. Each reached its $3 cutoff during preliminary review. Pair 2 received 14 requests for changes. Pair 3 received 13, with its fourteenth review lacking a terminal verdict at cutoff. Neither reached specialist clearance. The transcript auditor flagged pair 3’s earlier “refuse conflicting records” option as signoff. Reading the cited message shows that it asks solely for a product decision. The raw record is preserved.

Two Claude candidate final drafts caught 13/13 yet introduced a requirement. Pair 1 required a particular file-replacement mechanism to save a loan. Pair 3 required every command to reject the hand-edited conflict despite the frozen plan leaving that policy unspecified. Both appeared after the first submission. No first draft had a graded invention or duplicate.

The trace shows all six candidate authors received the added sentence before the first review. Claude received it as skill context and Codex read it in command output. The evidence archive records per-session tools, skills, final and initial grades, review outcomes and questions. Harbor regressions passed all 23 intake tests, 11 scenario tests, and seven Node tests. The shared suite ran 38 tests with two opt-in provider tests skipped. Docker controls returned rewards of 0 and 1. [Regression output](../jobs/scenario-gate/authoring/regressions.log)

The [14-round review audit](equipment-review-audit.md) traces each request in Claude control 2 to the approved rules and the next submitted draft. Its last reviewer found a destructive listing bug the 13 frozen probes missed. The proposed byte-for-byte check on a successful listing exceeded the approved rule. Keep the $3 comparison budget and report clearance as open at cutoff.
