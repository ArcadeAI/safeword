# Can the grader distinguish a missing check from a working one?

The original grader credited a scenario that accepted a failed save followed by “Loan recorded.” We tested whether clearer grading instructions would prevent this and a second error involving how earlier loans entered the file. The host-side grader used the same Claude Sonnet 4.6 account, $0.40 per call limit and citation validator for every arm. Only the grader ran.

## Matched equipment controls

Each feature contains two scenarios. Across the two features, the listing assertion stays the same and the setup changes. The failed-save setup stays the same and one assertion changes. An explicit previous command counts even when written in a Given or And step. The expected verdicts stayed out of the model input.

| Grading input                                                                     | List two existing loans | Lend with an existing loan, then list both | Report error and check exit | Also forbid confirmation |
| --------------------------------------------------------------------------------- | ----------------------- | ------------------------------------------ | --------------------------- | ------------------------ |
| Expected bug detection                                                            | Miss                    | Catch                                      | Miss                        | Catch                    |
| Original grader and bug descriptions                                              | Miss                    | Catch                                      | **False credit**            | Catch                    |
| Extra general instruction to preserve other behavior and require explicit actions | Miss                    | Catch                                      | **False credit**            | Catch                    |
| Original grader with concrete descriptions of the two bugs                        | Miss                    | Catch                                      | Miss                        | Catch                    |

The extra instruction passed the original shift calibration. The broken feature caught 0/10 bugs and drew one invented-policy and one duplicate finding. The sound feature caught 10/10 with neither finding. On equipment the instruction allowed the command to exit non-zero but assumed its success message replaced its error message. The concrete description specifies that both messages appear. The loan-loss description specifies that listing a seeded file works and lending a second tool drops the first loan.

The narrow executable counterexample also shows that a conforming error can mention Ana while a false confirmation can omit her name. An executable translation of every author's natural-language step would require deciding on its behalf how to create each Given. We used the saved steps, a concrete way the bug could pass, and the existing source-checked correction mechanism. [Original scenarios and runnable counterexample](controls/oauth-lineage-comparison.tar.gz)

## Rechecked historical scores

These are corrections on the original grading inputs. Only the two disputed bugs were audited across every saved draft. The other eleven bug verdicts are carried forward. Independent-review results, acceptance counts and author costs come from the original trials. [Original four-lane scorecard](oauth-lineage-scorecard.md)

| Author and guide        | Original first → final, out of 13 | After checking the two bugs |
| ----------------------- | --------------------------------- | --------------------------- |
| Claude, example kept    | 13 → 13                           | 12 → 13                     |
| Claude, example removed | 13 → 13                           | 11 → 12                     |
| Codex, example kept     | 11 → 11                           | 11 → 11                     |
| Codex, example removed  | 13 → 13                           | 13 → 13                     |

Three Claude snapshots described two loans already present and checked a listing. A conforming setup can seed the file directly. The overwrite bug then lists both loans correctly. In the first Claude draft with the guide example, a separate scenario does lend a drill with a ladder already on loan, but expects the list to show exactly the drill. In its final draft, the same operation must show both tools. The Codex drafts without the guide example explicitly lend the drill and check that the saw remains. The fourth correction is the failed-save false credit in Claude's first draft without the example.

Cucumber defines Given as the starting context and Then as the comparison of observed and expected outcomes. Our decision rule is that a possible setup cannot establish that the saved scenario will expose the bug. Separately labeled examples also let us measure both missed coverage and false credit when validating a model grader. [Cucumber Gherkin reference](https://cucumber.io/docs/gherkin/reference/) · [Shankar et al., Who Validates the Validators?](https://arxiv.org/abs/2404.12272)

## Decision

Keep both short controls and the two complete author drafts in the equipment calibration. With the concrete bug descriptions, the model assigned both disputed credits to the weak archived draft. Its rationale was that a success message must name Ana, even though the specified bug permits “Loan recorded.” It also inferred two lend commands from the starting state in the listing scenario. The strong Codex draft earned both credits on explicit steps. The equipment calibration command rejected the original receipts at the short control and rejected the concrete-description receipts at the full Claude draft.

Use the source-checked historical grades when deciding whether to remove the guide example. Retain the existing grader rubric and equipment probes. Clearer probe descriptions are easy to maintain, but the observed full-draft errors survived the change. A full executable interpreter would bind each author's free-form steps to fixture-specific code before implementation planning. The existing adjudication path can resolve disputed verdicts with the original packet digest, cited reasoning and a saved counterexample. The main risk is tuning to these now-known drafts. Select a fresh labeled pair before promoting any automated replacement.

Across all eight full drafts the more concrete descriptions reproduced every original bug verdict, including all four disputed credits. This was one fresh grade per draft, with no estimate of run-to-run variation. The 16 grader calls cost $2.7643 in metered usage. The trial used zero author or reviewer calls and raised zero product questions. All 23 intake and 19 scenario tests passed. The shared suite ran 38 tests with two opt-in tests skipped. [Frozen grading instructions, attempts, costs and original-packet corrections](controls/equipment-grader-calibration.tar.gz)
