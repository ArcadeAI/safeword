# Does the approval question survive a writable Codex session?

**Hold the production change.** The private hook displayed the café approval question once, after both independent reviews cleared the saved draft. Reopening the same session displayed its history and added zero questions. A separate Safeword Stop hook then accounted for the end-to-end failure. Before the original turn ended, it directed Codex to file retrospective feedback. Codex's last message discussed that filing. Harbor received no approval request in the settled handoff and recorded no acceptance.

| What the user could see                        |            Prepared file | Private hook |
| ---------------------------------------------- | -----------------------: | -----------: |
| Requests before current scenario clearance     |                        0 |            0 |
| Visible scenario approval requests             |                        0 |            1 |
| Approval requests in the settled final handoff |                        0 |            0 |
| New approval requests on same-session reopen   | No pending ask to reopen |            0 |
| Versions accepted                              |                        0 |            0 |

## What happened in the terminal

Codex drafted 15 scenarios in the hook session. The general reviewer found that only adding a party had been tested against unreadable or corrupt storage. Codex extended the check to listing and calling a party. The revised draft cleared general review and then specialist review. Updating the ticket from scenario definition to scenario review made the earlier general receipt stale. Both delivery methods in this trial required the general receipt to pass Safeword’s current-version check and predate the specialist review. Codex refreshed the two reviews. On a copy, substituting the frozen ticket for the phase-updated ticket reproduced the earlier general fingerprint exactly, with the feature and ledger held fixed.

After fresh approvals, the native hook delivered the question once in model context. The terminal showed one final answer asking the user to approve the 15 scenarios or request changes. The prepared text matched that answer exactly and appeared in zero shell results. The retrospective filing hook blocked the end of the turn. Codex read the filing instructions and ended with a message saying the filing lacked authorization. The relay classified that last message as requiring no reply. We reopened the original session before routing, confirmed one historical question and found no change in messages, tools, usage, feature digest or review receipt.

The file session spent its budget revising coverage, including concurrent commands and abrupt interruption. Its last specialist review finished with an approval just after the meter crossed the cutoff. The author never stamped that result or presented the question. This run gives no comparison of the two delivery methods after clearance. The earlier read-only CSV comparison exercised both methods on identical reviewed scenarios. [CSV comparison](private-handoff-scorecard.md)

## Test conditions

Two fresh native Codex 0.172.0 sessions used the frozen, approved café waitlist intake, the same archived Safeword build at `ba2e60db2`, and the same neutral resume prompt. Neither started with scenarios. Each used real, independent Claude reviews, the existing $3 combined author and reviewer cutoff, and blind host-side grading. The café was a transfer test for the private hook and had been used previously for the file method. The two authors produced different drafts. Neither entered implementation planning. No new product decision arose.

## Scenario quality and cost

The file draft caught **14 of 15** hidden bugs. The hook draft caught **13 of 15** despite clearing both reviews. Both missed a program replacing the first party when a second party with the same name joined. The hook draft also allowed an implementation that accepts a party of size zero. Neither blind grade found invented requirements or duplicate scenarios. Both final files passed Gherkin lint. These differences arose in the authored examples before delivery.

| Recorded cost                    | Prepared file | Private hook |
| -------------------------------- | ------------: | -----------: |
| Author and independent reviewers |       $3.1863 |      $2.0682 |
| Blind grade                      |       $0.1910 |      $0.3011 |
| Answer relay                     |            $0 |      $0.0452 |

Total recorded spend was **$5.7918**. The file session crossed $3 on a reviewer receipt, and a final author usage record brought its settled total to $3.1863. All started reviewer calls had price receipts. Codex made 95 tool calls in the file session and 102 in the hook session, including waits. Both authors read the BDD, review-spec and ticket-system skills and the scenario guide through shell commands. The archived command records distinguish those reads from a native skill invocation. All 23 intake and 21 scenario regression tests passed.

## Decision

Keep the terminal capture, same-session reopen and exact-final relay check. Keep the private hook as an experimental delivery method. Next, replay this specific Stop-hook collision with a pending, independently cleared approval. Test whether Safeword can leave the retrospective queued and finish the turn with the scenario question. Require one visible question, an actionable settled final message and exactly one routine acceptance of the reviewed version. [Screens, receipts, frozen inputs and both grades](controls/writable-cafe-handoff-results.tar.gz)
