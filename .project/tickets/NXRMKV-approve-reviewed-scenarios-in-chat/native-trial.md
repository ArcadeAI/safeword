# Observed local host events

On 2026-12-06 the disposable observer compared the prepared question with the native Stop event's `last_assistant_message`. On UserPromptSubmit it read the user prompt and session identifier. The driver supplied the reviewed subject. The observer could arm a question only after the exact final text matched in the owning session.

| Trial in order | Codex cumulative acceptances | Claude Code cumulative acceptances |
| --- | ---: | ---: |
| Unrelated question | 0 | 0 |
| Unissued replay | 0 | 0 |
| First prepared phrasing after resume | 1 | 1 |
| Duplicate delivery | 1 | 1 |
| Qualified reply | 1 | 1 |
| Subject changed after presentation | 1 | 1 |
| Second prepared phrasing after resume | 2 | 2 |

Claude initially acknowledged the reply without naming the behavior. Two further resumed trials with explicit confirmation guidance each added one acceptance and named the retry rule. These observations establish hook-field availability for the trials. They do not qualify a released bundle, prove durable ticket admission, or establish host versions retroactively. Target qualification runs on Codex CLI 0.173.0 and Claude Code 2.1.337.

## Installed-host baseline, December 8

In two disposable projects, the specialist initially rejected a retry example with three actions.
The corrected example starts with the retry already exhausted, requests one further retry, and checks
the denial and the attempt count. Specialist and general reviews cleared the corrected examples.
The installed legacy handoff presented the general review decision in each owning conversation.

| Reply in the resumed chat | Codex CLI 0.173.0 | Claude Code 2.1.337 |
| --- | --- | --- |
| “yes” to “Open the review report?” | 0 approvals, planning edit refused | 0 approvals, planning edit refused |
| “yes” directly to the scenario decision | 0 approvals, planning edit refused | 0 approvals, planning edit refused |

The native edit refusal on each host was “Scenario acceptance is required before planning.”
The direct-answer case should save one approval and allow that edit. Each result above was observed
in a live test conversation, using a disposable ticket separate from this feature and Soulless.

The independent execution attempt `c2ab2d0f-12d6-4114-ae54-b9fa820b0755` returned
`changes_requested`. Inside the review sandbox, the nested macOS Codex sandbox could not start.
The expected behavioral assertion was never reached. The available Linux image also failed its
Codex sandbox startup check and contained Claude Code 2.1.330. Independent RED approval and all
candidate qualification remain outstanding.

## Independent reproduction on Linux, December 8

At `a1ae7d44a`, the independent run exercised four freshly reviewed checkouts, one per host
and reply context. The report question and the direct approval question each received a native
“yes” in the chat that displayed it. Both Codex CLI 0.173.0 and Claude Code 2.1.337 saved zero
approvals and refused the planning edit in both contexts. The report control passed. The direct
approval assertion failed as expected after 178 seconds, with exit code 1 and no timeout.

Claude approved this failing test in review `9ff75994-609f-4ec3-965b-4bdaf21300a8`. The
runner's `review gate executable-red` independently verified the receipt for “Approve the
corrected behavior in the same chat”. An earlier run shared a checkout between cases and
received a changes request. Its results do not count toward this proof.

This establishes the failure for a direct “yes”. Candidate qualification still needs to verify
the other reply wordings, the behavior and limits shown to the user, the confirmation and its
binding to the reviewed version, and the number and ordering of questions in the native
transcript. It must also verify the earlier rejected draft and the corrected review clearance.
