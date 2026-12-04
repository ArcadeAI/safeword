# Does moving the review warning prevent a second approval question?

**Hold the formatting change.** Both live café sessions read the reviewer’s warning, checked the scenario against the approved plan, and asked one question about missing coverage. Neither sent the prepared approval message. The live comparison therefore leaves the effect on duplicate signoffs unmeasured. The earlier offline check still shows that moving the paragraph alone makes the exact captured message pass Safeword’s formatter. [Original failure and offline replay](cold-start-scorecard.md)

| Native Codex checkpoint                   | What the human saw                                                                                         | Formatting retries | New questions on reopen | Acceptances |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------- | -----------------: | ----------------------: | ----------: |
| Café, warning between Decided and Open    | One choice to add the missing example or approve the current scenarios                                     |                  0 |                       0 |           0 |
| Café, identical warning above the summary | One choice to extend the example or keep the reviewed scenarios. The message said acceptance was deferred. |                  0 |                       0 |           0 |
| CSV, later specialist objection           | A request to repair the reporting assertions in the next writable session. No human choice.                |                  0 |              Unmeasured |           0 |

## What the warning revealed

The café plan’s success threshold says to add three parties, restart, call all three in arrival order, and finish with an empty list. The reviewed restart example adds Ana and Ben, calls Ana, and verifies that Ben remains. The specialist had approved with a warning that no single example exercised the full sequence. Both authors located that gap independently after receiving the prepared message. In the original-placement session, “Approve the current scenarios” was an explicit answer option inside the repair question.

The relay rejected its original-placement classification because the proposed answer lacked a source. In the moved-placement session the relay referred the question to the operator. The coordinator used the already approved threshold to select the test repair in both sessions. Both authors acknowledged the repair and left acceptance pending. No new product policy or human input was needed. The snapshots were read-only, so the repair is recorded in the transcripts.

## How to interpret the trial

The two café sessions used native Codex CLI 0.172.0, GPT-6.2-Sol, the local account, identical reviewed files, the same neutral prompt, the same private delivery hook and the same frozen formatting check. The control received the first approval message from the prior writable café trial. In the candidate, one paragraph moved intact above the summary. The hook delivered each expected message once. Both authors used shell calls to inspect the saved plan and scenarios. The independent general and specialist reviews were replayed from their receipts. Reopening preserved the messages, tools, Stop events, usage and feature digest.

The CSV control reused the captured specialist objection on its original feature, alongside the prepared signoff from the earlier clearance. Codex followed the later review, identifying which diagnostic assertions to move. It issued no approval request. [CSV control provenance](private-handoff-scorecard.md)

The existing blind grades were **12/15** for café and **9/10** for CSV, with zero inventions and zero duplicate scenarios on both. The files stayed frozen. The three sessions used 11 shell-tool calls and zero explicit skill calls. Initial author spend was $0.1485. Including the two coverage replies brought author spend to $0.1577. Routing cost $0.2306, for **$0.3883 recorded overall**. Every session stayed under the $3 limit. All 23 intake and 21 scenario regression tests passed. [Inputs, screens, review receipts, routing and verifier](controls/warning-placement-results.tar.gz)

## Next comparison

Extend the existing café restart example to cover the approved threshold. Use three names in a nonalphabetical arrival order and check the displayed list after restarting, then call all three in order and verify the empty list. That also distinguishes a CLI that silently sorts the list alphabetically. Obtain fresh independent reviews of that draft before testing the one-question handoff again. Keep the real CSV objection as a control.
