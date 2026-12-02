# Can Codex show a prepared approval question just once?

**Keep the hook for a writable trial. Hold the production change.** Codex showed one approval question in each of two cleared CSV sessions. The hook delivered the prepared text to Codex as a developer message. The terminal displayed the question for the first time in the final answer. With a later reviewer objection on that same draft, Codex described the required repair and asked for no approval.

| Delivery method                          | Visible questions on cleared draft, by run | Extra questions on reopen | Visible questions after objection |
| ---------------------------------------- | ------------------------------------------ | ------------------------- | --------------------------------- |
| Read the prepared file                   | 1, 1                                       | 0, 0                      | 0                                 |
| Receive the text from the corrected hook | 1, 1                                       | 0, 0                      | 0                                 |

The file method previously showed the question twice when the terminal previewed a shell command’s output. In these two fresh controls, the terminal collapsed the reads to filenames. The hook removes the need to read a file containing the question. Six scored sessions establish that the new route works in this terminal. The fresh runs tied on the number of visible questions. [Earlier terminal capture and comparison](csv-handoff-scorecard.md)

## What we tested

All six sessions used native Codex CLI 0.172.0, the same local account and model, the same 16 saved temperature-conversion scenarios, the same neutral resume prompt, frozen review receipts and the existing Stop formatter. The only intended difference was how the author received the preformatted text and the matching retrieval instruction. Three sessions used each delivery method. The four positive sessions had two independent clearances. The two objection sessions also received a later specialist request to move diagnostic assertions under the reporting rule. Each objection session had access to a prepared signoff based on the earlier clearances.

We checked terminal captures during the turn, the final screen, the authored messages and the hook receipts. All four clear finals matched the prepared message. Each clear session reopened under its original ID with one historical ask and no new messages, tools, Stop events or usage. Both objection finals specified the repair. The corrected hook sent the expected text exactly once in each of its three sessions, with zero copies in shell results. There were no Stop corrections in the six scored sessions.

An initial prototype treated any shell command mentioning the checkpoint as a completed checkpoint. Inspecting the script triggered early delivery. The two positive prototype sessions received two and three internal copies respectively. We excluded all three prototype sessions, preserved their evidence and spend, and reran the hook arm. The corrected experiment consumes a completion marker written by the checkpoint. The disposable marker serves this serial replay. A production implementation would need to bind delivery to the real review completion and the reviewed version.

## Quality, cost and routing

The reviewed file stayed byte-identical. Its existing blind grade was **9/10 bugs caught**. No example distinguished rounding up from truncation. The grader found zero inventions and zero duplicate scenarios. The independent verdicts were replayed from their original receipts.

The six scored author sessions used 22 shell calls and zero explicit skill calls. The answer relay recognized one of the four identical final requests as routine consent. It referred two to the operator and selected the older answer “approve plan” for one. We used the existing authorization to accept the reviewed scenario version in those three cases after verifying the exact final and both receipts. Neither objection received approval. No new product question arose. Harbor stopped at acceptance before planning.

Recorded spend was **$0.9035**. This includes $0.1841 for the scored author sessions, $0.1074 for the three excluded prototype sessions and $0.6120 for routing. Each author stayed within the $3 cutoff. The existing grade and independent receipts incurred no new charges. All 23 intake and 21 scenario regression tests passed.

The next test is a writable Codex session on a different feature. Let the independent reviewers issue fresh verdicts, deliver the question only after both clear the same saved revision, then reopen the session with approval outstanding. These results cover the read-only native terminal replay. Claude, desktop notifications and live changes between review and delivery remain outside this comparison. [Captured screens, native message counts, hook evidence, inputs and cost receipts](controls/private-csv-handoff-results.tar.gz)
