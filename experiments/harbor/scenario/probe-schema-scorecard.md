# Can Harbor get exactly one grade per supplied bug?

The schema-constrained grader returned six usable grades on the returned-drill pair. The prior free-form grader returned five. Both made the correct behavioral distinction in all six raw responses. The schema fixed the observed output-shape failure on this sample.

| Returned-drill measure                                                                              | Prior free-form grader | Schema-constrained grader |
| --------------------------------------------------------------------------------------------------- | ---------------------: | ------------------------: |
| Saved 19-scenario draft correctly lets the bug survive, valid grades                                |                    3/3 |                       3/3 |
| Same draft with a return, a second lend and a fresh listing correctly catches the bug, valid grades |                    2/3 |                       3/3 |
| Metered cost for the six equipment calls                                                            |                 $1.127 |                    $1.851 |

The candidate passed the supplied bug IDs to Claude’s structured-output option as required object properties and forbade extra keys. It required a native structured result and ran the existing Harbor validator on it. The old and new receipts match on every grading-packet digest and model. The comparator was the previous run on these same inputs. The 64% cost increase is an observation from these two batches. [Previous calibration](relend-calibration-scorecard.md)

The schema rejected the archived response with 21 invented IDs, a response with a missing ID and one with an extra ID. It accepted a prior valid grade. A fabricated Gherkin quote also satisfied the schema, and Harbor’s existing source validator rejected it.

## What the judgments still missed

One of the three valid positive grades used only the scenario title in its quote field. Its reason correctly named the successful return, the second lend to Bo and the assertion that the command succeeds. Harbor’s citation validator accepts any literal substring of the saved feature. This grade passed the target check but its quote falls short of the rubric’s request for saved steps.

Two of the three extended-draft grades also called the case-only duplicate-lend scenario redundant with a case-and-spacing variant. Those inputs can distinguish different defects. For example, a lookup that folds case only when it also trims spaces would pass the combined variant and fail the case-only example. Those duplicate findings concern pre-existing scenarios, outside the new returned-tool probe. One saved-draft grade flagged the separate byte-identity requirement after a failed save.

Six preliminary calls during a DNS outage produced no model judgments and cost $0. After an HTTPS check confirmed connectivity, six fresh calls completed. The archive keeps the transport failures separate. No author or independent reviewer ran and no operator question was raised.

## Ten-bug transfer and recommendation

Both existing shift calibration controls returned all ten required IDs. The broken draft caught 0/10 bugs and the grader flagged both the invented supervisor email and a duplicate assignment example. The sound draft caught 10/10 with zero invented requirements and zero duplicates. Each control ran once. These fixtures were separate from the returned-drill work and had previously been used to calibrate Harbor.

**Keep the schema candidate for a targeted retry experiment.** It recovered the output shape at higher observed cost, while finding quality still depended on the judge and the source check. Next, try a single schema-constrained retry on an invalid bug-ID response and require a killed bug’s quote to point to an actual scenario step or example row. Replay the title-only quote and a real step citation as controls for that check.

Total metered spend was **$2.06**, including $0.207 for the two shift controls. All 23 intake tests and 20 scenario tests passed. The default grader and the historical scores are unchanged. [Schemas, exact prompts, receipts and replay](controls/probe-schema-results.tar.gz)

The [single-retry experiment](single-retry-scorecard.md) recovered the invalid-ID grade and exposed a difference between matching a complete step and matching a phrase anywhere in the feature.
