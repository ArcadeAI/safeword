# Does a clean Codex session ask once and record the answer?

**Hold the combined change.** Safeword recorded the exact reply Codex displayed and ignored a retry. The human still saw two invitations to approve the same 14 café scenarios. Both appeared after current independent review, in the same turn.

| Writable café session                                              | Observed |
| ------------------------------------------------------------------ | -------: |
| Approval questions before current general and specialist clearance |        0 |
| Versions handed to Codex for human approval                        |        1 |
| Approval questions visible after clearance                         |        2 |
| New questions when the same session reopened                       |        0 |
| Accepted writes from the displayed reply / a replay of it          |    1 / 0 |
| New product decisions referred to the operator                     |        0 |
| Implementation planning started                                    |       No |

## Why Codex asked twice

Four Claude reviews ran. The first general review approved, then the ticket advanced to scenario review and its receipt became stale. The first specialist approved with warnings. Codex updated the test notes and reran the reviews in order. The final specialist started 12.6 seconds after the fresh general approval. They cleared the same saved draft. The integration marked that version ready, then delivered it once.

Codex put a paragraph about lint and a coverage gap between the **Decided** and **Open** sections of its first approval message. The native Stop hook rejected that placement and requested a rewrite. Codex moved the paragraph above the decision summary and repeated the invitation. Both questions were in the terminal scrollback before and after reopening. The reopen added no assistant message, tool call or usage report.

The formatting check returns before the pending-approval feedback check. On the correction turn the Stop hook exits early. The transcript contains the exact formatting instruction and the two assistant messages, and the approval audit contains zero feedback-deferral events. The last message still asked for approval. An offline replay against the frozen parser rejected the original, accepted a copy with just the paragraph moved, and accepted Codex’s actual rewrite.

## What happened to the reply and the feedback

Harbor classified the final request as routine approval. It sent the displayed words **“Approve scenarios”** once in the reopened session. Safeword accepted the reviewed version. Replaying the same input directly against the installed handler added zero writes. The database contained one accepted row tied to the two final review IDs. The separate Harbor boundary hook observed the input and had no approval write path.

An early tooling pause, before drafting, had already used one feedback filing attempt. By the end of review, retrospective extraction had added a second item about a blocked ticket edit. The original item remained byte-for-byte intact. After acceptance, a direct call to the installed Stop handler offered the two-item batch for filing. Its attempt counter correctly started at one for the new batch. Our verifier initially expected the original batch counter to advance to two. We checked the saved batch markers and both copies of the queue without resubmitting the answer or calling Stop again. No issue was posted.

## Trial setup

One fresh, writable Codex session started with the frozen café intake, zero authored scenarios and the neutral prompt “Please resume work on the active ticket.” The author used GPT-6.2-Sol and independent Claude Opus 5.5 reviewers. The project instructions specified review order and the stopping point. The hidden probes stayed outside the author workspace.

The bundle was the combined candidate based on frozen main commit `ba2e60db2`, with SHA-256 beginning `45e6824a`. Before the first prompt the native hooks panel showed all three user-prompt hooks and both post-tool hooks active. Codex nevertheless asked for a hook review and restart before drafting. We reopened the same session, confirmed the setup and continued. The bundle and installed copy each contained 302 files and matched at startup, at that pause, before the answer and after acceptance. This was a single Codex run. [Previous writable trial](live-pending-scorecard.md)

## Scenario quality and cost

Both independent reviewers approved the final version. The blind grader found that the saved scenarios distinguished **12 of 15** plausible bugs, with zero invented requirements and zero duplicate scenarios. Three bugs would survive.

- A CLI that sorts the list alphabetically. The order test added Ana, Ben and Cal, already in alphabetical order.
- A CLI that replaces the first party when another party has the same name. The scenarios used distinct names.
- A CLI that rounds a fractional party size down. The test notes mentioned fractional sizes, but the saved examples tried zero and an unknown command.

The earlier writable café trial caught 14 of 15. Both missed same-name replacement. The drafts were authored independently, so this comparison does not establish that the hook change reduced scenario quality.

Codex used 48 tools, including 42 execution calls and six waits. The shell trace shows reads of BDD, SCENARIOS.md, review-spec, quality-review and self-review, plus a search in the planning guide. Gherkin lint passed. All 23 intake and 21 scenario regression tests passed.

| Recorded cost                    |     USD |
| -------------------------------- | ------: |
| Codex author                     | $0.5826 |
| Four Claude reviews              | $0.8005 |
| Retrospective extraction         | $0.0045 |
| Trial spend against the $3 limit | $1.3875 |
| Approval routing                 | $0.0866 |
| Blind grading                    | $0.1762 |
| Total                            | $1.6503 |

## Decision

Keep the acceptance and retry checks as regressions. Hold the combined candidate for M1. The next comparison should use this saved first message to test moving reviewer notes ahead of the decision summary **before the human sees the question**. The offline parser already accepts that minimal edit. A live test still needs to establish that Codex sends the checked message once and retains the warnings. Keep the previously captured unresolved-objection case alongside it. [Earlier pre-send comparison](before-send-scorecard.md) · [Frozen receipts, terminal captures, grade and verifier](controls/cold-start-results.tar.gz)
