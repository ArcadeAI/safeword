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

## Installation visibility on December 8

On Linux, two real Claude Code 2.1.337 profiles listed an enabled Safeword 2.0.1
for the same disposable checkout. One profile installed the plugin at user scope.
The other installed it at project scope. Running `claude plugin list --json`
from the same directory, changing only `CLAUDE_CONFIG_DIR`, returned just the
installation belonging to the selected profile each time. The SHA-256 digests
of their installed `runtime/cli.js` files were different:

- User installation: `53753ca37652e5c577e5ed412e375e079d110a32b9832e69664b9d9ac5c2b52a`
- Project installation: `0aa2ad7d7e38e0dce43ab9884525d6c5eb91d50af2cf66d5eb2aab652e5165f0`

This trial exercised plugin discovery only. An empty process list and startup
evidence from the selected profile cannot establish that every profile able to
open this checkout uses the selected runtime. The installer must keep the
original protocol when the deployment cannot establish that boundary. No
activation or scenario acceptance was claimed by this trial.

## Same-chat first release, December 12

The candidate on a disposable Linux installation used the four independently reviewed test projects
from the baseline. No Soulless configuration was used. The final native runner checked the displayed
hook question, the resumed user reply, the approval count on disk, and the result of a real edit to
enter planning.

| Local CLI | “yes” to the reviewed scenarios | “yes” to “Open the review report?” |
| --- | --- | --- |
| Codex CLI 0.173.0 | One approval, planning allowed | Zero approvals, planning refused |
| Claude Code 2.1.337 | One approval, planning allowed | Zero approvals, planning refused |

In the first attempt the Codex profile still trusted the earlier bundle. It returned review reports
without presenting an approval question. After review of the candidate hooks in the disposable
profile, both Codex cases reached the assertions. The initial Claude direct reply entered planning
before the separate admission probe and timed out. The final trial requested an acknowledgment and
a pause before editing. It completed all four assertions.

The same-chat regression suite passed all 19 tests, including “go”, “do it”, “approved” and “Approve.”
alongside “yes”. The live conversations used “yes”. The original broader feature had 33 unbound
Cucumber examples; its [original text](./original-scenarios.feature) and ledger are retained.
The replacement live feature covers the four cases above. [#9439](https://github.com/ArcadeAI/safeword/issues/9439)
tracks the deferred work.

The live Cucumber entry point also passed all four examples (188 steps). In its first run the ordinary
acceptance-lane sandbox selected an unauthenticated Claude profile, so two examples failed before the
question. The live fixture now accepts an explicit `claudeConfig` alongside `codexHome`. The rerun
used the authenticated profile in the disposable VM. Production behavior and ordinary acceptance-lane
isolation were unchanged.
