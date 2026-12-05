# Can Harbor recover an invalid bug-ID grade with one retry?

**Keep the single-retry candidate.** Five valid grades went through without another call. The one malformed grade triggered one structured retry, which returned the correct bug ID and identified the failing re-lend. All six grades passed the evidence-location check. The stricter, previously used calibration check accepted five of six because it compares quotation substrings across the two drafts.

We replayed the six original free-form grades from the returned-drill calibration. Five were valid. The sixth returned 21 scenario-specific IDs for a single supplied bug. It alone qualified for a fresh structured call. The retry received the same approved plan, bug description and complete feature as the first call, with the same rubric, model and $0.40 per-call limit. Its schema required exactly the supplied bug ID. The expected judgment and the earlier response were kept out of its input. [Original calibration](relend-calibration-scorecard.md) · [All-structured comparison](probe-schema-scorecard.md)

## What qualifies as evidence

The experiment parses the feature with the repository’s Cucumber Gherkin parser. For a killed bug, the quote must occur in a block of actual scenario or background steps, attached table rows, or an Examples body row. It also has to pass the existing literal source check. The test checks where an excerpt occurs. Evaluating what the asserted behavior proves is a separate grading judgment.

In the previous structured run, one grade cited only “Lend a returned tool to a new borrower.” The new check rejected that title and made zero calls to repair it. It accepted the actual second-lend step, a multi-line step quotation and a concrete Examples row. It rejected the Examples header and a fabricated quote. Both ten-bug shift control receipts passed on replay. Among the six prior structured equipment receipts, only the title-only citation failed.

Control cases also verified the retry boundary. Malformed JSON, a missing probes object and a provider failure made zero calls. An invalid ID set on the second response stopped after one call, as did a title-only citation on that response. Survivors need no kill citation. The source-location check applies to killed bugs; findings about invented requirements or duplicates can still cite the scenario they concern.

## Why the two checks disagree

The retry quoted “Then the CLI succeeds.” Its reason named the added scenario and explained what success meant there. Staff return Ana’s drill, try to lend it to Bo, and see the command fail on the buggy CLI. This is the intended distinction.

The previous calibration requires the quote to be absent as a substring from the original draft. That phrase already appears at the start of 11 longer steps. We preserved the resulting five-of-six calibration outcome. A separate check with the Gherkin parser found zero _complete_ steps matching the quote in the original and exactly one in the amended draft, at line 37 of “Lend a returned tool to a new borrower.” That check was performed after grading. It supports the interpretation of this result without changing the historical pass rule.

| Measurement on this six-grade batch                                 |  Result |
| ------------------------------------------------------------------- | ------: |
| Original grades reused without any model call                       |       5 |
| New structured retries                                              |       1 |
| Accepted grades with the expected bug judgment on source inspection |     6/6 |
| Grades passing the prior substring-based calibration rule           |     5/6 |
| New metered spend                                                   | $0.1734 |
| Original six calls plus the retry                                   | $1.3000 |
| Previously observed six all-structured calls                        | $1.8506 |

Only the retry incurred new spend. Both comparison totals include earlier calls. All 23 intake and 20 scenario tests passed. No author or independent reviewer ran, and no operator decision was needed.

Keep the existing first-pass grader as the default while testing the opt-in retry on additional malformed grades. For the calibration check, the next comparison should resolve the quote to a step or Examples row within the cited scenario, including a control where identical success text appears in two scenarios and only one exercises the bug. [Source inputs, retry receipt, controls and replay instructions](controls/single-retry-results.tar.gz)
