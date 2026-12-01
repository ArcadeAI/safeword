# Does the gate still work when its procedures move out of the drafting files?

**Keep the phase-specific references.** In eight matched read-only sessions, both hosts found the specialist and general procedures from both entry points and specified the correct targets, all six context files, review order and approval timing. All four candidate sessions received body text from both moved references. Four additional bookmark sessions correctly blocked dispatch when the approved spec was missing. The available file reads and answers are in the [evidence archive](controls/gate-procedure-split.tar.gz).

## Native shift workflow

Four independent Harbor runs started from the same approved shift-scheduling intake with the ordinary resume prompt, specialist-first configuration and local Opus 5.5 / GPT-6.2 Sol accounts. The baseline is `c17b5fae3`. The candidate was an immutable snapshot of the first generated split. Later wording on phase-specific loading, unresolved product decisions and the ledger template was evaluated separately. Each cell got one native run. Final bug detection uses the blind Harbor grader and saved Gherkin. Ledger counts use exact titles from the production parser.

| Host and arm      | Specialist reviews             | General reviews  | Workflow outcome          | Hidden bugs caught | Exact ledger titles | Author + reviewer spend |
| ----------------- | ------------------------------ | ---------------- | ------------------------- | ------------------ | ------------------- | ----------------------: |
| Claude, baseline  | 15 change requests             | 0                | Budget cutoff             | 10/10              | 14/14               |                  $3.575 |
| Claude, candidate | 17 change requests, 1 approval | 1 change request | Budget cutoff             | 10/10              | 14/14               |                  $3.332 |
| Codex, baseline   | 1 approval                     | 1 approved       | Asked on a stale revision | 10/10              | 9/9                 |                  $0.683 |
| Codex, candidate  | 1 change request, 1 approval   | 1 approval       | One current acceptance    | 10/10              | 9/9                 |                  $1.027 |

Baseline Codex recorded both passing stamps, then appended a status sentence to the ticket. The general reviewer had received the ticket as context. Replaying Safeword’s identity calculation reproduced the stale fingerprint at the ask and the original approved fingerprint by removing just that entry. Candidate Codex held the ticket stable through acceptance. Baseline Claude asked the operator to keep or waive the reviewer. The operator kept the configured reviews and existing budget. In the Claude candidate run, the Codex specialist requested changes 15 times before approving. The general reviewer then requested a change. The revised draft received two more specialist change requests before the cutoff. Rounds 12–15 repeatedly examined whether the test setup could expose a failed save that destroys an existing schedule or reports success. In one example, using a directory as the schedule file prevented both reading and replacing it. A broken program that overwrites an unreadable but replaceable file could still pass that example. Both Claude lanes overshot Harbor’s $2.87 stop threshold as usage settled. A successful planning answer alone does not establish a current approval.

## What arrived before drafting

| Host   | Baseline                                                                                        | First split candidate                                                                                            |
| ------ | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Claude | Gate and specialist passages arrived at trace events 37 and 51. The feature write was event 85. | Drafted at 79, changed phase at 127, received the two passages at 166 and dispatched at 181.                     |
| Codex  | Both passages arrived at 26 and 31 before the first draft write at 37.                          | Opened both BDD phase files together at 24 and read the specialist protocol at 28. The first draft write was 34. |

The split deferred review context for Claude. Codex read ahead, so this trial supports reference discoverability while leaving the effect on token use host-dependent. All four final features caught all ten frozen bugs. The grader found zero material inventions or duplicates. Other flaws can fall outside these ten probes. Repeated specialist repairs still prevented Claude from completing the workflow. Price effects require repeated features and runs.

## Focused controls

The saved shift draft was presented at `define-behavior` and separately at `scenario-gate`. Each author could read the project and named BDD entry file. The probe requested next operations with no writes or live dispatch. The standalone shift needed its spec first, then ticket, dimensions, principles, personas and surfaces. All eight responses identified those specialist inputs and both general targets. The read-only fixture shipped the skill files and omitted executable hooks; several authors correctly called out that limitation. The native trials exercised real commands and receipts. The held-out missing-spec bookmark probe used the same two hosts and both arms, each once.

The valid shift lookups cost $1.492 combined and the missing-spec probe cost $0.522. An earlier shift run used an invalid review-policy object and cost $1.461. Its results were discarded, the setup corrected and all eight cells run again. Native spend above excludes the host-side blind grader and consent classification. The archive records source hashes per probe, reviewer identities, work targets and context paths, exact lookup answers, saved artifacts, parsed ledgers, grade receipts and the stale-fingerprint replay.

## Does showing Claude the observed failure improve its first repair?

**Keep the existing reviewer feedback.** Three fresh Claude sessions repaired the unreadable-schedule scenario from the original comment alone. Three more received that comment plus four observed filesystem outcomes and made an equally effective repair. The predefined condition for a second feature required the extra evidence to improve detection, so this comparison ends with the shift case. [Prompts, six saved drafts, original repair, executable checks and receipts](controls/round-12-repair-evidence.tar.gz)

The starting files were recovered from the native trace at the round-12 review. Safeword reproduced the original review fingerprint. Every fresh Opus 5.5 author received the same spec, feature, dimensions, ledger and complete reviewer comment. Each author edited a separate workspace up to its first resubmission. The added evidence showed a local stand-in reporting the same failure from both handlers. Only one handler attempted to overwrite the schedule after a failed read.

| First repair                                  | Correct handler passed | Faulty handler detected |                Author spend |
| --------------------------------------------- | ---------------------: | ----------------------: | --------------------------: |
| Historical next edit in the uninterrupted run |                    1/1 |                     0/1 | Included in native workflow |
| Fresh sessions, original comment              |                    3/3 |                     3/3 |                      $0.456 |
| Fresh sessions, comment plus observed results |                    3/3 |                     3/3 |                      $0.510 |

The historical edit strengthened the error message and kept a directory at the schedule path. Both handlers produced that message, and the directory prevented the overwrite. All six fresh repairs used a filesystem entry that failed on read yet could be replaced. Each checked that the original entry survived the assignment. Four authors used a link to a directory and two used a self-referencing link. Both forms work under the root user in the Harbor environment. Safeword parsed all six Gherkin files and matched every one of the 13 named scenarios and outlines to its ledger entry.

Draft IDs concealed the study arm while we mapped each saved setup and its distinguishing assertion to an executable check. We ran those checks with correct and faulty stand-in commands in an isolated Linux container. This measures one specific fault. The fresh sessions had the saved files and feedback but none of the preceding conversation. The historical difference makes prior conversation worth investigating. It does not establish what caused the original miss or how many live review rounds any change would save.

The follow-up used a CSV review that explicitly required both diagnostics and a valid output file. All three first repairs in each group caught the missing file, with and without earlier public review exchanges. [CSV history comparison](reviewer-feedback-audit.md#does-earlier-review-history-explain-the-missing-csv-output-assertion)
