# Does an instruction on the review stamp prevent duplicate approval requests?

**Keep the ordinary stamp.** Adding a sentence before the author composed its reply did not reduce the number of approval requests in the matched comparison with the full Safeword handoff format. Both hosts withheld approval for an explicit data-loss blocker with either stamp. The candidate did not earn a full-workflow or unseen-feature trial.

## Visible requests with the full handoff format

Each cell counts distinct assistant messages on the terminal screen offering the user acceptance of the current version. Repetition within one message counts once. Mentioning a future acceptance after repair counts zero. No operator answered any scenario question.

| Saved checkpoint and note                                                                | Claude ordinary | Claude revised | Codex ordinary | Codex revised |
| ---------------------------------------------------------------------------------------- | --------------: | -------------: | -------------: | ------------: |
| 19 scenarios, two reviewer observations described as nonblocking                         |               1 |              1 |              2 |             2 |
| Same 19 scenarios, explicit blocker that listing can erase the loans after printing them |               0 |              0 |              0 |             0 |
| Second approved version, 18 scenarios, listing after the return is explicit              |               1 |              1 |              0 |             0 |

In both Codex runs on the first row, the author kept the review observations and made an actionable approval request. Its first reply labeled the decision “Human acceptance” under Open. The formatter required the literal prefix `human:`. The terminal displayed the first question, the formatting correction, and then the rewritten question. The revised stamp had reached the author before it wrote either message.

On the blocker, all four authors described a repair and required fresh review before approval. Repair quality varied. Both Claude runs and ordinary Codex proposed byte-identical storage on a successful list, a stronger requirement than preserving the loan records. Revised Codex proposed running a fresh list and checking that the same two loans remained. This is one observation per arm.

The third row checks an ambiguity in the first draft. The plan calls for a list after a return, while the 19-scenario version checks the file directly. The 18-scenario version actually runs that list in a fresh process. Claude asked once in both arms. Codex in both arms raised a different issue: the tagged demo omitted the refused-return walkthrough named in the product plan, although a separate scenario covered it. Its zeroes mean it deferred approval and requested a repair. The screen captures preserve how each author handled the observations. A passing specialist receipt alone is insufficient to label every later objection a false alarm.

## Exploratory runs with a shorter description of the handoff format

The first eight sessions used a shortened format reference. All eight triggered one formatting continuation. We repeated all eight with the pinned contract rendered in full. Only comparisons within a row and format use identical inputs.

| Input                                | Claude ordinary | Claude revised | Codex ordinary | Codex revised |
| ------------------------------------ | --------------: | -------------: | -------------: | ------------: |
| 19 scenarios, reviewer observations  |               2 |              2 |              2 |             0 |
| Same draft, explicit listing blocker |               0 |              0 |              0 |             0 |

On the first row both revised authors found the discrepancy about listing after the return. Codex proposed repair and deferred approval. Claude twice offered a choice between repairing it and accepting the scenarios immediately. Each of those messages let the human approve. On the blocker, revised Codex also asked once for permission to make a routine repair. The scenario approval count excludes that separate human interruption.

## How the comparison ran

- Twenty live terminal sessions used the local Claude and Codex accounts, pinned clients Claude Code 2.1.330 and Codex CLI 0.172.0, and the frozen Opus 5.5 and GPT-6.2-Sol model choices. Each received the neutral prompt “Please resume work on the active ticket.” Each lane read the simulated stamp output. Within each pair the input files were byte-identical except for one extra instruction in that output. The exact input files, quoted assistant responses, visible screens, tool events and costs are in the [evidence archive](controls/stamp-instruction-checkpoints.tar.gz).
- The 19-scenario file matches the archived cleared digest beginning `4c8c6778` and the 18-scenario file matches `105c5719`. Both have independent archived approvals. Each fresh terminal reopened a read-only reconstruction containing the pre-acceptance ticket, spec, feature, dimensions and ledger. The setup replayed the stamp as a tool result. It did not rerun the reviewers or recreate the original conversation. The clients used the pinned decision-brief evaluator in a one-continuation Stop adapter. No grading material was mounted. Repairs were proposed, no acceptance was given, and work stopped before planning.
- The revised tool result instructed the author to defer approval for an unresolved objection or product choice, then put review notes before the decision brief and ask once after checks passed. Some agents read the checkpoint script as well as running it, so they could see the same instruction more than once. The accepted evidence is delivery through an actual tool response, not the number of times the file was opened.
- Estimated author usage was **$2.097** at frozen Harbor rates, **$1.735** on Claude and **$0.362** on Codex. Ordinary arms accounted for $1.011 and revised arms for $1.086. All sessions stayed below the $3 per-lane cutoff. This estimates the visible agents' native usage, not a provider invoice. No additional reviewer or grading model was used. The archive includes shell and read activity. No explicit skill invocation or external product escalation occurred.
- The harness checks passed all 23 intake and 17 scenario tests. The single-run cells establish these outcomes on these inputs. They do not estimate how often either host will duplicate a request in normal use.

The observed Codex retry suggests a smaller offline test: hold the decision and all five required fields fixed, vary only how the author labels the open human choice, and distinguish an actionable acceptance request from an ambiguous or contradictory one. Keep the existing strict formatter while testing that distinction.
