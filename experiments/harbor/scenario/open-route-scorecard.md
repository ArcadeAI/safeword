# Can Safeword skip a formatting retry for “Human acceptance”?

**Keep the current formatter.** A narrow exception would spare both recorded Codex replies a rewrite. The same exception would also let an approval request through when its Choice, Decided, or Reply text contradicted it.

## Replay on saved messages

The offline probe used the first Stop message from each of the 20 [stamp-instruction sessions](stamp-instruction-scorecard.md). The current formatter reproduced all 20 recorded first-Stop decisions, including 12 requests for a rewrite. We tested the exception only on top of the ordinary validation, with a cleared scenario checkpoint. It could waive exactly one error, the spelling of the Open route. The narrower version accepted either “Human acceptance of the reviewed version” or “Human acceptance of the N reviewed scenarios,” with N taken from the saved feature matching the receipt digest.

Only two first-Stop decisions changed, both from Codex on the 19-scenario equipment draft. The ordinary and revised stamp runs each went from requesting a rewrite to allowing the turn to end. These are offline decisions on text that previously appeared twice. The experiment did not rerun either terminal, recheck live review currency, or collect a new acceptance. [Saved screens, messages and checkpoints](controls/stamp-instruction-checkpoints.tar.gz)

## Counterexamples on the same approved draft

We held the receipt, feature and five decision fields fixed when varying Open. For the separate completeness and contradiction controls we deliberately changed one other field or inserted one objection. A usable request here means a coherent current choice as written, independent of the saved scenario set's overall quality. The four usable messages include the two archived originals, a canonical spelling, and an unambiguous “Staff sign-off” paraphrase. The other 22 contain a missing field, an ambiguous decision, or a contradiction.

| Formatter behavior                                          | Usable messages allowed, of 4 | Incomplete or contradictory messages allowed, of 22 |
| ----------------------------------------------------------- | ----------------------------: | --------------------------------------------------: |
| Current format                                              |                             1 |                                                   3 |
| Allow a human-prefixed Open line with a nonempty remainder  |                             3 |                                                  12 |
| Allow only the two observed forms for the reviewed artifact |                             3 |                                                   6 |

The narrow rule retained the blocks for all five missing decision fields, a duplicate Choice, a wrong scenario count, and an explicit deferral in Open. It admitted three additional messages that the current grammar would have sent back for formatting.

| Single change elsewhere in the message | What the person would see if the retry were suppressed                                                                        |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Replace Choice                         | Open names the reviewed scenarios. Choice asks to approve starting implementation planning without accepting those scenarios. |
| Append a finding to Decided            | The author says a newly discovered loan-loss defect blocks sign-off, then asks the user to accept the draft.                  |
| Replace Reply                          | The user is told to confirm implementation planning may start without scenario approval.                                      |

The existing check already allows three planted contradictions with correctly spelled routes. It validates the shape of the brief and presence of the required fields. A current receipt tells us which file was reviewed. Neither establishes that the author asked the same question in Open, Choice and Reply. These deliberately chosen counts measure the tradeoff on the controls, not failure frequency in live sessions.

**Disposition.** Retain the offline regression and reject both label exceptions. The candidate failed before another paid host or unseen-feature trial was warranted. No provider calls, new human questions or product edits were needed. Reproduce from the repository root with `scripts/dev bun experiments/harbor/scenario/controls/open-route-probe.ts`. [Runnable probe](controls/open-route-probe.ts)
