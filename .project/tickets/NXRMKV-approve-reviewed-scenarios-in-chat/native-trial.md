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
