# Decision boundaries

| Dimension | Cases |
| --- | --- |
| Prompt ownership | One current decision in this conversation, unrelated question, another ticket or chat |
| Human response | Direct approval, requested change, ordinary conversation, duplicate delivery, old explicit phrase |
| Revision | First presentation, repeated or restored identical inputs, changed scenarios or accepted scope, unverifiable earlier evidence |
| Timing | Approval immediately after presentation, resume, change before reply, independent review still pending |
| Outcome | One recorded decision, meaningful renewed question, or ordinary discussion with no acceptance |

## Proof placement

For R2, start each case with the same independently cleared and approved one-retry behavior. Check the visible question and planning result after reloading the ticket.

| Builder's turn | Expected result |
| --- | --- |
| “One retry is fine.” | Planning stays open under the original approval, with no question. |
| “Make it two retries.” | The old approval retires. Two retries need review and a fresh decision. |
| “Maybe two retries?” | Planning pauses and the chat asks once whether to keep one or change to two. A resume does not repeat the question. |
| “Keep one” in answer to that question | The pause ends. With the same clearance, planning proceeds on the original approval, with no new signoff. |
| “Make it two” in answer to that question | The old approval retires. Restoring the files cannot revive it. |

Vary the prepared question as well as the reply. Check ordinary “yes”, “go” and “approve” on both host entry points. Presenting the right words without a current request, editing the question before display, or appending a second question must leave zero acceptances. After an actual save, assert that the transcript identifies the approved behavior. A generic acknowledgment such as “Received” fails that check. Cover failed readback alongside failed writes, including a retry that produces only one verified acceptance.

In the human-reply table, contrast a direct “approve” with “approve if offline works”, “approve, but allow two retries”, and “did I approve?”. Only the direct answer records acceptance. For compatibility, deliver the original full phrase to an outstanding question created by the prior release through each host hook. Verify one decision for the matching review and none for a different review. In the reuse table, change an exclusion alone while keeping all other inputs identical and require a fresh decision.

For an interrupted decision, replay the real host sequence across process exit and resume in the same chat. Assert one question in the transcript, one acceptance, and planning access after the direct reply. For a replacement chat, deliver a reply from the retired prompt before accepting in the new chat and assert zero decisions from the old prompt. For a failed save or failed readback, assert that the chat withholds confirmation. Restore storage and retry to prove exactly one verified decision for the current set.

Run each representative example through the local Claude Code and Codex scenario handoff using the host’s registered hooks, a real saved ticket and the planning-entry check. Compare the visible transcript with the durable decision from a fresh process. Supply known independent review results at the provider boundary. For the demo, read the transcript from the rejected draft through clearance and acceptance. Replay these same examples through each host adapter to prove the surface wiring.

Use lower-level contract tables for capitalization and sentence punctuation, the old explicit phrase with correct and incorrect review IDs, duplicate event delivery, assistant-authored text, an ordinary correction before approval, another ticket or chat answering without ownership, and two concurrent pending questions. Assert both the decision count and whether planning can proceed. Exercise pending and rejecting review results, changed exclusions and qualifications, and unverified or missing evidence at their respective representative boundaries. Exercise receipt persistence failure and retry at the real storage boundary. Cursor, OpenCode and remote hosts are outside the feature.
