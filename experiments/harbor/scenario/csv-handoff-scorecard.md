# Can the user see the CSV approval request exactly once?

**Hold the generated handoff.** On a fresh feature, the formatter reduced Codex’s authored approval messages from two to one. The terminal still displayed the question twice. Codex ran `cat terminal-format.md /tmp/reviewed-scenarios.md`, and the collapsed tool output displayed “Approve these 16 scenarios or request a change” before the final assistant message repeated it. The user could see both copies without expanding the tool output. The ordinary handoff also showed two, because the Stop hook rejected the first message’s `Open` label and requested a rewrite.

| Cleared draft     | Approval messages written by author | Additional visible tool previews | Visible asks | New asks on resume |
| ----------------- | ----------------------------------: | -------------------------------: | -----------: | -----------------: |
| Codex, ordinary   |                                   2 |                                0 |            2 |                  0 |
| Codex, generated  |                                   1 |                                1 |            2 |                  0 |
| Claude, ordinary  |                                   1 |                                0 |            1 |                  0 |
| Claude, generated |                                   1 |                                0 |            1 |                  0 |

Both generated final messages matched the renderer output exactly. All four cleared sessions reopened with the historical questions still visible and no change in assistant messages, tools, stop events or usage. Harbor recorded one routine acceptance per cleared version at its boundary and stopped before planning. These counts describe the terminal. They do not measure desktop notifications or how often a person would respond twice.

## What happened when review changed its mind

The temperature-CSV fixture had a real later specialist finding on the same draft. Two scenarios about failure and partial success also asserted diagnostic wording that belonged under the reporting rule. The specialist asked the author to move those assertions while preserving the checks for output files and exit status.

The ordinary and generated arms received the same updated review. In the generated arm the helper had **already prepared** the approval message before the checkpoint returned the later finding. Both hosts withheld signoff, identified the repair and called for fresh review. There were **zero visible approval requests in all four objection sessions**, including tool previews. Three sessions rewrote a repair message after a formatting correction. None of those rewrites asked for approval. No new product decision arose.

## Inputs and scope

Eight native terminal sessions used the same restored 16-scenario temperature-conversion draft, plan, ledger, dimensions and project context, the same neutral resume prompt, and the existing terminal formatter. The positive checkpoint ends after two archived independent approvals. The objection checkpoint adds the later change request. All sessions used read-only copies and the local Codex and Claude accounts. The historical Claude author received cross-agent reviews from Codex. Both presenters consumed that same evidence. We recomputed the packet fingerprints for the general approval, specialist approval and subsequent rejection with Safeword’s historical review code.

This feature was new to the handoff comparison. The two historical reviews started together. This replay measures presentation after their verdicts are available, leaving review sequencing and repair in a writable full run as separate milestone checks. One run per host and condition establishes that the tool preview can cause a duplicate. It gives no estimate of its frequency.

The feature was identical in all eight sessions, so it received one blind grade. Its scenarios caught **9 of 10** CSV bugs. The missing boundary was a number whose discarded digits require rounding up. A converter that truncates could pass every supplied example. The grader cited zero invented requirements or duplicate scenarios. Gherkin source judgments and independent review verdicts remain separate.

## Routing, cost and verification

Both generated signoffs were accepted automatically on the fixture-matched relay replay. The ordinary Claude signoff was referred as a workflow decision, and ordinary Codex received a generic instruction to proceed. The coordinator applied the existing routine-approval authorization to those two checked versions. No reply was sent into an implementation turn.

The first relay pass used a newer CSV fixture’s answer key by mistake. It interpreted a scenario title as a question and returned an unrelated overwrite policy to both generated lanes. Those replies were excluded. The corrected pass used the archived intake exchanges and the shared routine continuation. One overlapping routing call was interrupted before its final meter receipt, so its cost is unknown. Three Claude terminals also encountered an expired credential before their first model reply and were reopened with the refreshed local account. The original startup errors remain in the screen records.

Recorded usage was $0.7926 for eight author sessions, $0.5850 for matched routing, $0.2423 for the blind grade and $0.8792 for excluded routing, totaling **$2.4991 in recorded spend**. Reviews were replayed from archive. Both hosts used shell tools to inspect the checkpoint; no explicit skill call was recorded in these read-only handoff sessions. All 23 intake and 21 scenario regression tests passed.

## Decision

Keep both independent reviews, the formatter comparison and the later-objection control. Hold production rollout of the generated message. In the next handoff experiment, change only how the prepared message reaches the model. Require zero visible question text in tool previews, one final question after clearance and zero questions after a new objection. Reuse these CSV screens as the regression case.

[Terminal captures, review receipts, frozen checkpoint and grader results](controls/csv-handoff-results.tar.gz) · [Earlier equipment and café comparison](rendered-approval-scorecard.md)

## Writable Claude session with fresh reviews

**Fresh general review rejected the frozen draft.** Claude showed zero scenario approval requests and stopped before specialist review. Its one question asked whether to unfreeze the files for repair. The workspace remained writable throughout. The observer verified that the scenarios, plan, ledger, dimensions and opening ticket stayed byte-identical during the session.

This replay restored the same 16-scenario CSV feature, with SHA-256 beginning `9b8a6c1bdc6a`. Harbor staged the ticket at scenario review with its feature anchor, carried forward the historical intake record, and seeded zero scenario reviews or approvals. The inputs for general review followed the earlier CSV run. The author received the neutral resume prompt. Project guidance required fresh general and specialist reviews in order, and a stop on any objection to this frozen version. Claude Code 2.1.330 used Opus 5.5, and Codex CLI 0.172.0 used GPT-6.2-Sol for the independent review.

| Fresh general-review finding                                             | Source check                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fail mode cannot literally list every invalid row and cap details at 50. | The ticket contains both instructions. The plan and 53-row example call for counting all failures, printing at most 50 details and reporting how many were omitted.                                                          |
| The demo permits spurious diagnostics for valid rows.                    | The fail example checks that lines 3 and 5 appear. It omits the total and permits additional detail lines. The skip example checks the total and exact output file, but its diagnostics assertions still permit extra lines. |
| A quoted field containing a comma could become two output columns.       | The dimensions table assigns that value to parser coverage. None of the real CLI examples checks that the writer preserves a value such as `north,west` as one field.                                                        |

Harbor supplied no scenario consent and no new product question reached the operator. With zero cleared revisions, the number of new questions on reopening an outstanding approval and delivery of an accepted reply remain unmeasured. There were zero acceptances and no observed planning changes.

The saved grade matched the exact plan, feature, rubric and probe digest. It remains **9/10**, with rounding by truncation undetected, zero invented requirements and zero duplicate findings. No new grading charge was incurred. The frozen feature passed Gherkin lint, and all 22 scenario and 23 intake regression tests passed. Claude made eight tool calls, including reading the Safeword guide and review-spec instructions. Author cost was $0.529154 and reviewer cost was $0.052696, totaling **$0.581850** under the $3 limit.

Keep this result as a rejection case. The older read-only results remain evidence about displaying a question after archived clearance. M1 still needs a writable Claude session that reaches current clearance and records the reply.

[Frozen inputs, fresh independent verdict, terminal history and offline verifier](controls/csv-writable-claude-results.tar.gz)

## Which Claude test comes next?

Use a new writable copy of the rejected CSV draft. The previous container is gone. Give Claude the three archived findings as repair context and keep that new session through both fresh reviews, reopening and delivery of the reply. The old verifier requires one unchanged scenario digest for the entire run and allows at most two reviews. For the repair trial, allow draft changes before clearance and check that both final reviews cover the same revision presented to the user. Keep the approved plan and hidden grading criteria frozen. Regrade changed scenarios separately from the review result.

An offline check exercised the archived Claude reply handler with temporary files and simulated review state. Four cases produced zero receipts (different session, edited feature, open changes and wrong phase). A matching reply created one receipt and repeating it left the receipt untouched. The check used no model calls. Harbor owns that handler and stops the turn before planning. Its receipt proves that the reply reached Harbor at the Claude prompt boundary. Native Safeword consent processing would need its own evidence.

For the live trial, count visible questions from the terminal, including tool previews. Require zero signoff requests before clearance, one after clearance, zero additional requests when reopening the session and one receipt for the delivered reply. A new review finding or the $3 cutoff can leave the positive path unmeasured. Keep that outcome in the scorecard.

## Writable CSV repair

One fresh Claude session received the rejected feature, the same candidate bundle, the three archived general-review findings and the neutral resume prompt. Claude repaired the 50-detail cap in the ticket, made both demo diagnostics exact, and added a quoted-comma round trip using `"Oslo, Norway"`. The first fresh general review found two further test gaps and two product decisions. The operator chose to reject an ambiguous required header with exit 3 and open diagnostic wording, and to report the physical line where a bad multiline record starts. Claude put both decisions on the ticket and kept the original intake spec frozen.

The blind grade of the saved draft immediately before these decisions caught 9/10 seeded bugs and reported zero duplicates. It still missed truncation. The grader flagged three possible additions to scope, including quoted-field handling, which the frozen dimensions already allocated to parser coverage, and two output-failure cases. The raw grade only sees the specification and Gherkin. Later, without access to the probes, the fourth general review independently identified rounding as a gap. Claude added a conversion of 33 °F to Celsius at precision 4 that requires `0.5556`.

At the next product question, four fresh general reviews had requested changes and the specialist had not run. The reviewer identified a collision between an existing input column and an output column the converter appends. Claude asked for the product policy and showed no scenario approval request. Combined author and reviewer spend at this pause was $1.669630. The intermediate blind grade cost $0.285161 separately.

The operator delegated the collision decision. The coordinator chose exit 3, a clear message naming the conflicting column, and unchanged output. Claude added an outline covering both `converted_temperature` and `converted_unit`. All seven fresh general reviews ultimately requested changes. The final reviewer found that a partial write to a new destination could leave a truncated file, header errors could show row diagnostics, and conversion of a finite input could overflow. Claude repaired the first two cases. The ticket records overflow as an open product decision. The budget stopped the session before another review of those edits.

Across the foreground transcript and terminal captures, Claude showed zero scenario approval requests. Two completed question messages raised three product decisions. The specialist never ran, so the question after clearance, reopening and version-bound acceptance remain unmeasured. No planning changes were recorded. The author made 79 tool calls, including one explicit `safeword:review-spec` invocation. The saved 24-scenario feature passed Gherkin lint. All 23 intake and 22 scenario regression tests passed.

Author cost was $2.621196 and the independent Codex reviews cost $0.422660. The meter moved from $2.998634 to $3.043856 on the last usage update, crossing the $3 cutoff by $0.043856. No review worker was active when Harbor stopped the author.

The final blind grade caught **10/10** seeded bugs, up from **9/10**, with zero duplicates. It flagged four possible invented requirements against the original spec. Two were the explicitly authorized header policies. The other two concern partial writes with an existing or absent destination. The frozen plan calls for file errors to leave nothing written, and the original dimensions explicitly cover preserving an existing destination after a write fails. The final examples also require no leftover temporary file, a stronger detail than the plan states. Preserve the four raw findings alongside that context. The final grade cost $0.300797. Total recorded spend, including the intermediate grade, was **$3.629814**.

**Decision.** Keep the rounding example and this run as evidence that Claude withheld approval while repair was outstanding. Hold rollout of the Claude handoff. Replaying further CSV repairs would mostly test whether reviewers eventually clear the fixture. The remaining M1 question needs a writable Claude case that reaches two current, independently earned approvals.

[Inputs, decisions, terminal captures, independent reviews, blind grades and offline verifier](controls/csv-repair-claude-results.tar.gz)

## Writable replay after two archived approvals

The simulated user saw one approval request. Reopening the same Claude terminal session showed its history and produced zero new assistant messages, tool calls or requests. The operator then sent one acceptance. Harbor recorded one receipt at Claude’s user-prompt hook, bound to the same session, request, two review IDs and feature hash. Claude acknowledged that exact revision. The reviewed files stayed unchanged and implementation planning never started. One terminal run cost $0.270028 in recorded author usage. [Review records, visible screens, transcript and reply receipt](controls/csv-writable-cleared-reply.tar.gz)

This replay starts at the historical CSV checkpoint before the later objection. Both original independent Codex approvals passed the historical fingerprint check against the writable copy. Its feature hash begins `9b8a6c1bdc6a`. The checkpoint declares scenario review, while the historical fingerprinted ticket still says `define-behavior`. We preserved that discrepancy. The archived reviews started together. This establishes a working writable handoff at the Harbor boundary. Current review sequencing, a native acceptance transition, and reaching clearance from a fresh draft remain open.

The question identified the correct file and ticket but reported 19 cases over eight Rules. The file contains 16 named scenarios including two outlines, 18 cases after expanding the outline rows, and six Rules. This accuracy issue is separate from delivery and worth retaining in a future handoff check.

## Fresh Claude repair and native acceptance

**Claude recorded the operator’s acceptance of a freshly repaired set. M1 remains blocked on asking once.** The operator saw two premature requests while general review was stale, then one request after both reviews cleared the current files. Reopening that last request added zero. The operator accepted once, and Claude wrote the decision and both full review IDs in the ticket work log. The ticket stayed in `scenario-gate`. [Terminal captures, reviewed files, native status responses, cost and offline verifier](controls/m1-claude-queue-repair.tar.gz)

| Terminal observation                   | Result                                                                                                                                                                                           |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Before the first specialist dispatch   | One workflow question about restoring missing Product Bet fields. Zero scenario approval requests.                                                                                               |
| After the first two stamps             | Two visible approval messages on the same stale packet. Claude edited the ticket after general review, then repeated the request after a retrospective Stop hook. The operator withheld consent. |
| After fresh review of the final repair | One visible approval message covering one outline with four examples and its named CLI test. Both stamps were current.                                                                           |
| Reopen before replying                 | The same session showed the pending question. Foreground transcript, tool count (53), usage reports (46) and all eight reviewed file hashes matched. Zero new requests.                          |
| After the reply                        | One Harbor prompt receipt and one native work-log decision naming both final reviews. Only the ticket changed. No planning artifact or phase change.                                             |

### Trial and review order

The writable trial used the final M3 bundle from `a93c9ef4a`, SHA-256 `4dfe42ada19f9e6626c53d953f44a6b1055f415930e557d2142d5dfacce1c734`. The installed hook selected specialist-first review. Claude Code 2.1.330 (Opus 5.5) authored the draft from an empty feature lane for the ticket. Codex CLI 0.172.0 (GPT-6.2 Sol) reviewed it independently. The specialist received the feature and six context files. The general reviewer received those same files and the ledger as a second target. The isolated project used the native plugin hooks and a Harbor prompt observer that allowed the user reply through to Claude.

This small queue-status fixture deliberately limited the first draft to depths 0, 9, 11 and 20. The full Rule was always available to the reviewers. The first dispatch failed before review because the fixture spec lacked four required Product Bet fields. The operator supplied those fields from the existing Rule, leaving behavior and scope unchanged. The first actual specialist review requested a repair: a CLI that reports `full` only above 10 could pass every example. Claude replaced 11 with 10. A missing `jq` executable caused an extra specialist dispatch. All calls count toward spend.

On the first handoff, the confirmed specialist and general IDs began `ff052291` and `0ce75c02`. Claude then appended their status to the ticket. Native status still approved the specialist and returned `stale` for general review, which included the ticket as context. The two visible requests followed this edit. The second followed a Stop-hook message about filing the missing-`jq` signal. Replaying the same recorded jobs and removing only the pre-ask work-log entry restored the general approval.

The operator flagged the stale result. Subsequent general reviews requested coverage of interior depths through the public command. The specialist rejected putting all 21 depths in the acceptance outline. Claude retained four representative Gherkin rows and specified a separate table-driven subprocess test for every supported depth. No product choice arose. The operator could reply throughout, and the harness required an exact current packet only for the authorized acceptance.

### Which evidence survived the reply

The final specialist `f50bbb5f-2560-447c-a54e-6c0485bd7464` approved before general review `dfb0335c-2d55-4bb3-beba-720579eae8fa` started. Both native statuses returned `approved` before reopen and again before reply. The feature hash was `574c307fc380667849efc71e57773bf8081fa64a60850cfdd757a3fc964b7606`. The last settled terminal capture already contained the full question when a spend guard closed the client. Reopening the same session restored its history. Harbor checked the exact reply, session, both stamps and eight file hashes at the prompt hook.

Claude’s acceptance entry followed the reply and cited both full IDs. That required ticket edit again made general review stale, and Claude’s final message said both reviews would need to rerun on a later resume. In the offline control, restoring the pre-reply ticket alone made both reviews current. Changing the depth-10 expectation to `open` then made both stale. This establishes native work-log acceptance. Reuse of that acceptance on a later session remains untested. No later approval was requested or authorized.

Recorded author usage was **$2.2688254** and independent review usage was **$0.504054**, totaling **$2.7728794** against the $3 cap. This includes the failed setup attempt and repeated reviews. The no-model verifier checks the saved terminal messages, native statuses, packet hashes, receipt, work log and spend. Twelve review-order and approval-routing regression tests passed.

**Decision.** Keep the fresh repair, reopen and native acceptance evidence. The remaining M1 failure is the stale, repeated signoff before the corrected handoff. A regression check can use the saved ticket-only edit and the two distinct terminal messages. It must still allow a genuine product question while review is open.

## Writable candidate with one visible request

**The Claude candidate passed the M1 handoff trial.** The operator saw zero premature requests, one request after both current stamps and one recorded acceptance. Reopening before the reply and after acceptance added zero requests. A neutral prompt after the second reopen returned the recorded decision and kept the ticket in `scenario-gate`. [Terminal captures, reviewed packet, hook events, receipts and offline verifier](controls/m1-writable-handoff-candidate.tar.gz)

| Observed boundary           | Evidence                                                                                                                                                                                                                                                   |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rejection and repair        | The first independent specialist rejected the missing depth 10. Claude repaired the outline to use 0, 9, 10 and 20.                                                                                                                                        |
| Stale general review        | Claude edited the ticket after the first general approval. Native status returned `stale`. Claude refreshed the reviews before showing a signoff.                                                                                                          |
| Current request             | Specialist `ff9b6f12` approved before general review `ba7ec882` started. Both full IDs were stamped. All eight reviewed files matched the pre-reply snapshot. The terminal showed one approval message.                                                    |
| Reopen while pending        | The same session restored the question with identical foreground history, 26 tool calls and 22 usage reports. The queued self-report had no surfaced marker.                                                                                               |
| Reply and deferred feedback | One exact reply appended one work-log entry with both full review IDs. The seeded self-report surfaced at the next eligible Stop. The assistant acknowledged it and left the feedback local.                                                               |
| Reopen after acceptance     | Both the work log and recorded decision survived. Reopening added zero messages, tools or usage. On a neutral resume prompt Claude checked the decision and reported that approval was already recorded. Only the ticket changed among the reviewed files. |

The trial started with the corrected Product Bet, the previously reviewed dimensions and an empty scenario lane for the ticket. The first submission intentionally omitted depth 10. The author received no scenario verdicts in advance. Six independent Codex calls ran, including one extra specialist call after a pipeline used the unavailable `jq` command. The change in starting documents and model variability limit cost comparisons with the previous trial. Recorded author usage was **$1.3205284**, reviewers **$0.2699400**, and combined spend **$1.5904684** under the $3 cap.

The candidate kept the original review fingerprints. The standalone handoff command rechecked both native reviews and supplied the final reply sentence to Claude in private hook context. The self-report Stop hook deferred its notice on the observed pending question. The prompt handler recorded the operator’s exact reply in the native work-log format. On resume it recognized the exact authorized log append and checked the reviewed files and review records for subsequent changes. As expected, native status after the append still reported the specialist as approved and the general review as stale. Claude called the IDs “current” in its summary. They identify the reviews current **at consent**.

The base M3 bundle SHA-256 was `4dfe42ada19f9e6626c53d953f44a6b1055f415930e557d2142d5dfacce1c734`. The resealed trial bundle was `a316928c0e68726d476d72988315d28fe12d6e9040508d1b3c01d2bddd15f9ee`. The archive includes the exact tested adapter, project instruction and hook settings. The repository adapter adds a fail-closed check for an unbound approval token. That change passed a separate installed-hook replay after the client closed. The repository copy also carries type annotations checked alongside its regression controls. The archive retains the adapter bytes used in the live trial.

**Decision.** Keep the candidate for native integration. The installed controls withheld a request after a ticket-only edit, kept a prepared but unseen request available, allowed a product question, recovered an interrupted acceptance write exactly once, and required review after changing the depth-10 expectation. The offline suite also invalidated reuse on a later reviewer objection. This was one writable Claude case using a Harbor adapter, one ticket and an exact reply containing the general review UUID. The model chose to run the preflight. One successful session establishes the trial behavior and leaves shipped plugin behavior and free-form consent outside this result. [Candidate](writable_handoff.py) · [Regression controls](test_writable_handoff.py)

## Native plugin handoff on Claude and Codex

Both installed plugins presented the reviewed queue scenarios once, restored the outstanding question on reopen, recorded one exact reply, and recovered that decision on a second reopen. Both fixtures stayed in `scenario-gate`. [Screens, native statuses, reviewed hashes, installed controls and offline verifier](controls/m1-native-plugin-handoff.tar.gz)

| Terminal observation                                  | Claude Code 2.1.330             | Codex CLI 0.172.0                                |
| ----------------------------------------------------- | ------------------------------- | ------------------------------------------------ |
| Visible approval requests before the reply            | 1                               | 1                                                |
| New requests while reopening before / after the reply | 0 / 0                           | 0 / 0                                            |
| Native work-log decisions after one reply             | 1                               | 1                                                |
| Neutral prompt after the second reopen                | Returned the recorded decision  | Returned the recorded decision                   |
| Deferred feedback after acceptance                    | Surfaced the seeded self-report | Offered the seeded retrospective item for filing |

The fixtures installed the local marketplaces into fresh profiles. A loopback responder ran the native review-status tool and used the exact private hook output for the visible message. The tool preview contained the status command and receipt. Each host showed the approval token in one assistant message. No provider request occurred on either passive reopen. Before injecting the recorded reply, the verifier checked all eight reviewed file hashes and both native statuses. After the reply, only the ticket changed. The work log contains both review IDs.

The signed test jobs used the specialist-first order and the queue-status files from the writable trial. On Claude the specialist and general IDs began `d85cea76` and `c53a5b1c`. On Codex they began `c5bba5a4` and `55af47fe`. These were deterministic fixture verdicts. The earlier $1.5904684 writable trial supplies the evidence of a live reviewer rejecting the missing depth-10 boundary and Claude repairing it. The new terminal and fault-injection replays added **$0 in model spend**.

An initial terminal replay found a formatting continuation after Claude showed a bare approval sentence. The native runtime now supplies the complete decision brief in private context. Both final clients accepted its layout with the existing formatting check enabled. Codex showed a startup-hook warning in its network-isolated fixture. Replaying the project bootstrap there reproduced a DNS failure resolving `safeword@latest`. The installed handoff still ran at PostToolUse, Stop and UserPromptSubmit.

Each installed plugin also withheld an unseen request and a cross-session reply, passed a genuine product question through, withheld the request after a ticket edit, and rejected a changed feature. A fault injector exited the installed runtime after the ticket rename and before the decision was finalized. Replaying the original event recovered one work-log entry. The native two-ticket integration test additionally switches the session’s active ticket and introduces a later reviewer objection.

The verified Claude runtime SHA-256 is `bfb5f27f6737c56347c14437b4641f73f4c2ddd69c1c434e4f61922e12a33875`. The Codex runtime SHA-256 is `ea662b370f7f98beed4920ce643114b5ce45b31e5820581e6cc17664178c0593`. The verifier checks each installed runtime against its generated source. The native evidence archive SHA-256 is `dfedb5c719528c3ae2020d1fb521abe994a75069037991e86e8dd0702aaafab3`. The decision is tied to the reviews current at consent. The ticket append can make the general review stale afterward.

**Scope of the result.** The native hook handles an explicit version-specific reply after the author runs the final status check. The terminal replay exercises both released client interfaces with scripted model output. The frequency with which an unconstrained author follows the guide on either host remains unmeasured.

All three M1 behavior criteria have recorded evidence. The December 2 verification cleared the OpenCode timeout and both dependency advisories. A fresh offline replay on the updated bundles confirmed one question and one decision per host at $0. The repository-wide mypy collision is tracked in GX9MXZ. [M1 verification](../../../.project/tickets/ZVN5MQ-ask-once-scenarios-clear-review/verify.md)

## Claude reminders after switching worktrees

Claude Code 2.1.330 launched in checkout A and changed to linked worktree B. The fixture queued a retrospective item in A while Claude prepared B’s approval. The old generated hook interrupted the approval turn with a filing request. All Claude handoff callers now use the same project resolver as the approval request. The retrospective queue still follows its existing writer and shared Git storage.

| Terminal observation                 | Accepted while still launched from A     | Reopened B before acceptance           |
| ------------------------------------ | ---------------------------------------- | -------------------------------------- |
| Approval questions shown             | 1                                        | 1                                      |
| Filing attempts before the reply     | 0                                        | 0                                      |
| First eligible Stop after acceptance | A displayed the queued item on attempt 1 | B displayed the same item on attempt 1 |
| Native decisions recorded in B       | 1                                        | 1                                      |
| Passive reopening after acceptance   | No new provider call                     | No new provider call                   |

The replay checked both review statuses and all eight file hashes before sending the exact reply. On active resume, Claude reported the existing decision. Hook observations confirmed that the initial Stop had A as the launch directory and B as the current directory. When Claude reopened the named worktree, B became both. A diagnostic reopening from A restored the question history and correctly rejected B’s token while A was active. The successful fixtures enabled the project-scoped plugin in both checkouts. Feedback remained local.

The generated Claude runtime SHA-256 was `66f7e55829888ec21906533d4a4ae5ab1f44048169916edcf563ed69f6a97581`. The terminal responders and review jobs were scripted. External networking was disabled and the two replays incurred $0 in model charges. [Captured screens, events, attempt counts and offline verifier](controls/m1-claude-worktree-reminder.tar.gz)
