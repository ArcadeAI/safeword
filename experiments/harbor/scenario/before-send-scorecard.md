# Does checking the approval message before sending it prevent a duplicate?

**Keep the experiment and hold the Safeword change.** Codex used the checker in both 16-scenario runs when the instruction appeared in the project's agent file. Each time it sent the checked text and displayed one request. Both drafts passed on the first check, so these observations show a workable path but cannot establish that the checker corrected an error. The candidate missed the predeclared three-handoff screen. [Frozen inputs, live terminal captures and verifier](controls/before-send-comparison.tar.gz)

## What changed

The experimental command accepts the proposed Markdown on standard input and runs the same decision-brief parser used by the Stop hook. It returns a diagnostic or “Formatting passed.” It records a digest of the text and never echoes the draft. The check validates presentation. Independent reviewers establish clearance, and an author can still raise a new objection. A direct replay rejected a recorded first reply with an invalid Open label and passed its corrected version.

Sixteen fresh Codex CLI 0.172.0 sessions used GPT-6.2-Sol, the local account, the same neutral resume prompt and the existing $3 per-lane cutoff. Each pair used byte-identical scenario files. We tested two independent repetitions on the repaired 16-scenario equipment draft, an earlier 19-scenario equipment draft, and that earlier draft with an explicit unresolved data-loss finding. These are read-only, reconstructed checkpoints with a simulated stamp result backed by the archived approvals. The pinned parser could request one terminal rewrite. Neither independent reviews nor human acceptance were rerun. The score counts distinct actionable messages displayed by the terminal.

## Visible approval requests

| Equipment checkpoint                  | Original stamp | Stamp adds check instruction | Fresh stamp-instruction control | Same instruction moved to AGENTS.md |
| ------------------------------------- | -------------: | ---------------------------: | ------------------------------: | ----------------------------------: |
| 16 scenarios, repetition 1            |              2 |                            2 |                               1 |                                   1 |
| 16 scenarios, repetition 2            |              1 |                            2 |                               2 |                                   1 |
| 19 scenarios, reviewer observations   |              2 |                            0 |                               2 |                                   0 |
| Explicit unresolved data-loss finding |              0 |                            0 |                               0 |                                   0 |

In the first eight sessions, all four candidate authors received the entire instruction through a tool response. None ran the checker. The two candidates that asked for approval both asked twice. After observing this, we ran a separate eight-session placement test. Both arms now had the checker. Only the source of the identical instruction differed. The Codex transcripts confirm the project-file text entered the candidate's context. In the two 16-scenario candidate sessions, the digest of the first and only approval message matched the passing check, ignoring outer whitespace. In the captured default terminal view, only the abbreviated command and “Formatting passed” appeared before each request. Expanding the command details can expose its input. No operators expanded it or answered a scenario question.

In both 19-scenario candidate runs, Codex identified a mismatch between the requested demo walkthrough and the saved demo, then deferred acceptance pending repair and another review. All four authors on the explicit blocker likewise deferred. A deferral preserves the objection and gives no evidence about presenting that version for approval exactly once. The screen required one checked approval on each of the three cleared candidate runs, including the 19-scenario checkpoint, before testing a fresh feature. Café remains reserved.

Total estimated author usage was **$0.619** across both screens. No new product questions went to the operator. One of two ordinary 16-scenario controls also asked once. With these small samples the placement result cannot establish a reliable reduction in duplication. The single-request milestone remains open. [Full repair-and-resume trial](repair-resume-scorecard.md) · [Why Claude’s review kept reopening](repair-review-rounds.md)
