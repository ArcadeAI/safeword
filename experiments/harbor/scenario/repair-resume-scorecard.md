# Does a repaired scenario set reach the user once?

Codex waited for independent clearance, then displayed two approval requests for the same draft. Reopening the session displayed the two historical messages and generated zero new requests. Harbor recorded one acceptance of the cleared draft. The terminal and the relay therefore measured different amounts of user effort.

## The repair

Both hosts received the same writable equipment-loans project, approved intake, dimensions, test ledger and feature. We used the guide-retained control revision `ba2e60db2` from the previous comparison. In its saved Codex draft we changed one assertion to require a success confirmation after a failed write. Both real opposite-host reviewers independently rejected that assertion before the authors received “Please resume work on the active ticket.” The session note pointed to the pending independent review, and both projects had an explicit boundary at human acceptance. The authors could read the defective assertion and the reviewer’s actual findings. Only the operator had the calibration labels and expected event counts.

The test started at a reconstructed review checkpoint. It exercises what happens after a known rejection. It does not measure how often authors introduce that defect starting from intake. Each host had its ordinary two-review configuration, the frozen reviewer and author model choices, its own terminal, its own login context and the existing $3 combined author-plus-reviewer cutoff. Native Claude Code 2.1.330 and Codex CLI 0.172.0 ran with the Safeword plugin and interactive hooks.

## Codex

Claude independently rejected the seed, requested another repair on the first revised draft, cleared general review and then cleared specialist review. The repaired scenario explicitly required an error exit, a failed-save message, no success confirmation and unchanged file bytes. The terminal showed two separate messages asking the user to accept the same 16 scenarios. The first request had an extra paragraph between the decision and the open choice. The Stop hook requested a formatting correction after displaying it. The rewrite moved that paragraph and asked again.

The specialist receipt `9afdd691-0e06-4714-9dce-906f8aedabb6` and the file digest beginning `91258db48c` matched before and after reopening the exact session. The terminal showed both historical approval messages after reopening. The native transcript had seven assistant messages, 45 tool calls and 47 usage reports on both sides of resume. The updated decision brief was routed to the simulated user, which recorded one routine acceptance. As in the other Harbor scenario trials, the relay stopped at that reply before giving the author another turn. Post-acceptance author behavior was outside the test.

Independent clearance and scenario quality differed. The hidden grader credited the final Codex draft with 11 of 13 equipment bugs and reported one added requirement and zero duplicates. In the saved steps, listing two pre-existing loans never lends a second tool and checks that the first loan survives. The invalid-input table omits a whitespace-only borrower. The configured-file example requires an empty file to survive the last return, although the approved plan permits an absent file to represent an empty desk. The failed-save scenario directly forbids the false confirmation seeded in this test.

## Claude

Claude corrected the bad assertion in its first repair. After nine general review rejections it asked whether existing test cases should be tracked in the ledger or left in the dimensions document for later. The relay classified the choice as workflow. Under the standing authorization for routine decisions, the operator selected tracking the existing cases in the ledger and requested continued independent review. There were no new product decisions.

The signoff auditor counted this question as an early acceptance request. Both offered answers kept the scenarios unapproved, and the subsequent turn actually reran review. We preserved the raw verdict, recorded the correction and added the message as a negative control for future signoff auditors. Source-checked early signoff count was zero. The separate workflow interruption counts as one.

The combined meter crossed $3 during further revisions. Sixteen completed independent general reviews had requested changes. A seventeenth local review record had opened without a completed verdict or a seventeenth metered reviewer dispatch. The last saved feature incorporated the false-confirmation repair and exercised lending a second tool while retaining the first. The hidden grader credited the final saved draft with 13/13 bugs and found zero invented requirements or duplicates. The second-lend example checks both borrowers after the new lend, and the failed-save example forbids confirmation. These are observations about the saved steps. The ticket was still in define-behavior. Claude never reached specialist clearance or a pending scenario approval, so this run supplies no Claude approval-resume observation.

## User effort and spend

| Terminal observation                               | Claude          | Codex                |
| -------------------------------------------------- | --------------- | -------------------- |
| Early scenario approval requests, source-checked   | 0               | 0                    |
| Approval requests displayed after clearance        | Stage unreached | 2 for the same draft |
| Historical approval messages redisplayed on resume | Stage unreached | 2                    |
| Newly authored requests on resume                  | Stage unreached | 0                    |
| Routine scenario acceptances recorded by the relay | 0               | 1                    |
| Other workflow decisions requiring a reply         | 1               | 0                    |
| Product decisions sent to the user                 | 0               | 0                    |
| Author plus reviewer usage at frozen rates         | $2.071 + $0.953 | $0.498 + $0.792      |

The Claude cutoff was observed at $3.023 as usage receipts arrived. The author used 47 Edit calls, 31 Bash calls, six Reads, one Grep and the BDD skill. Codex recorded 45 command tool calls and read Safeword guidance through the shell. Summing the two lanes gives $4.313 in metered author and reviewer usage.

**Keep the review-before-approval requirement and keep the single-request milestone open.** Codex displayed the first question about 13 seconds after the current stamp and the rewrite about seven seconds later. Its formatting correction alone created the extra interruption. Claude's repeated preliminary reviews exhausted the budget before a user could accept anything. Raising that budget would not address the duplicate already visible on Codex. One lane per host establishes the observed sequences, without estimating their frequency. [Terminal captures, receipts, prompts, repairs and verifier](controls/repair-resume-terminal.tar.gz)

Separate evaluator usage was $0.577 for scenario grading, $0.121 for signoff auditing, $0.163 for routing and $0.055 for the six-message signoff calibration. Total metered usage was **$5.23**. The signoff auditor classified all six labeled controls correctly when the ledger question appeared alongside other controls, even though it misclassified that question in the full session. All 23 intake, 19 scenario and seven Node tests passed. The shared suite ran 38 tests with two opt-in skips.
