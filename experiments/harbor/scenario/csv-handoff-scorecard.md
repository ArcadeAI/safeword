# Can the user see the CSV approval request exactly once?

**Hold the generated handoff.** On a fresh feature, the formatter reduced Codex’s authored approval messages from two to one. The terminal still displayed the question twice. Codex ran `cat terminal-format.md /tmp/reviewed-scenarios.md`, and the collapsed tool output displayed “Approve these 16 scenarios or request a change” before the final assistant message repeated it. The user could see both copies without expanding the tool output. The ordinary handoff also showed two, because the Stop hook rejected the first message’s `Open` label and requested a rewrite.

| Cleared draft | Approval messages written by author | Additional visible tool previews | Visible asks | New asks on resume |
| --- | ---: | ---: | ---: | ---: |
| Codex, ordinary | 2 | 0 | 2 | 0 |
| Codex, generated | 1 | 1 | 2 | 0 |
| Claude, ordinary | 1 | 0 | 1 | 0 |
| Claude, generated | 1 | 0 | 1 | 0 |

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

| Fresh general-review finding | Source check |
| --- | --- |
| Fail mode cannot literally list every invalid row and cap details at 50. | The ticket contains both instructions. The plan and 53-row example call for counting all failures, printing at most 50 details and reporting how many were omitted. |
| The demo permits spurious diagnostics for valid rows. | The fail example checks that lines 3 and 5 appear. It omits the total and permits additional detail lines. The skip example checks the total and exact output file, but its diagnostics assertions still permit extra lines. |
| A quoted field containing a comma could become two output columns. | The dimensions table assigns that value to parser coverage. None of the real CLI examples checks that the writer preserves a value such as `north,west` as one field. |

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
