# How Harbor should check a grader’s scenario citation

Keep the existing grader format. When a quote matches several scenarios, add the scenario name and the relevant Examples row so a reviewer can find the intended case. The replay below motivated that experiment. The [blind comparison](#live-blind-comparison) and [misleading-title control](#misleading-title-with-the-re-lend-steps-removed) determined the final recommendation.

## What the replay established

The buggy loan CLI refuses to lend a tool after its return. The archived grader quoted “Then the CLI succeeds” and explicitly named “Lend a returned tool to a new borrower” in its explanation. The quote begins 11 longer steps in the original feature. The amended feature contains the complete step at line 37 in the named scenario. Staff return Ana’s drill, lend it to Bo and expect success. The buggy CLI would refuse. The earlier calibration score remains 5/6 under its original rule. [Previous scorecard](single-retry-scorecard.md)

We added a first-time loan ending with the identical complete step at line 43. Both the correct CLI and the buggy CLI would lend that tool. A name or line number locates either citation precisely. Against this control’s hidden answer, only the returned-drill scenario earns credit. The replay also checked a duplicate scenario name, a title-only quote, an inherited Background step and a Scenario Outline with separate new and returned rows. The replay used saved evidence and incurred $0 in model charges. [Replay code](controls/scenario-citation-replay.cjs) · [Frozen inputs and prior grades](controls/single-retry-results.tar.gz)

| Option                  | Where it works                                                                                   | What the control exposed                                                  |
| ----------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| Quote alone             | Existing grades can be checked without new fields when the excerpt has one unambiguous location. | Even a complete step can appear twice.                                    |
| Scenario name and quote | Identifies which setup and action the grader relied on. The report can derive the source line.   | A real quote in the first-time loan still gives the wrong evidence.       |
| Line and quote          | Precisely locates text in a frozen, identified file and is convenient for inspecting results.    | The wrong line can also be cited precisely. Old grades lack line numbers. |

## How to score the next trial

1. Give the grader the two-scenario control and the bug description. Keep the expected scenario identity hidden. Record the feature path and digest with the grade.
2. Score location and behavior separately. Locate the quote within the named scenario, including its applicable Background and Examples. For behavior, check that the setup triggers the defect and an asserted outcome would differ. In this labeled control the accepted history is the second loan of the same tool.
3. Keep support for existing multiline evidence and table rows. Reuse legacy receipts when their source is unambiguous. Flag ambiguous receipts for inspection. For this replay the archived explanation explicitly supplies the scenario name.
4. Report the two results and cost alongside the original calibration. Independent scenario review and the human approval gate retain their own measurements.

Gherkin compiles each Examples row into a separate case and includes applicable Background steps. The parser supplies the source locations. A mutation counts as caught when it produces a failing test. These are the reasons to inspect the whole case when deciding behavioral credit. [Cucumber Gherkin compiler](https://github.com/cucumber/gherkin#compilation) · [PIT mutation testing concepts](https://pitest.org/quickstart/basic_concepts/)

Run the offline replay from the repository root with `scripts/dev node experiments/harbor/scenario/controls/scenario-citation-replay.cjs`.

## Live blind comparison

**Keep the existing grader format.** Both formats located the right scenario and explained the defect in both orders. Preserve the named-scenario format for trials where a saved quote is ambiguous. These four grades provide no accuracy gain to justify requiring the extra field everywhere.

We reused the approved equipment plan and frozen re-lend bug. We gave the returned drill and the first-time sander loan neutral scenario names and the identical final assertion. Each format saw the same feature bytes in each order. The hidden key credited Desk record 17 only. Each call started a fresh local Claude Sonnet 4.6 session with an empty working directory, disabled skills, no repository tools or MCP servers, structured JSON output, and the existing $0.40 cap. The grader saw the plan, bug and two scenarios. The expected identity, prior grades and scorecard stayed outside its prompt. We used order reversal as a check on position effects. [Study of order effects in model judges](https://aclanthology.org/2024.acl-long.511/) · [Claude Code CLI flags](https://code.claude.com/docs/en/cli-reference)

| Grader format           | Returned drill appeared | Unique source location                     | Explanation described the return, second loan and refusal | Metered USD |
| ----------------------- | ----------------------- | ------------------------------------------ | --------------------------------------------------------- | ----------: |
| Quote                   | First                   | Yes, three-step excerpt                    | Yes                                                       |    0.075684 |
| Quote                   | Second                  | Yes, three-step excerpt                    | Yes                                                       |    0.063340 |
| Quote and scenario name | First                   | Yes, name resolved the shared success step | Yes                                                       |    0.074988 |
| Quote and scenario name | Second                  | Yes, name and three-step excerpt agreed    | Yes                                                       |    0.059117 |

We verified location against saved step text and read each explanation against the hidden key. The quote-only format cost $0.1390 and the named format cost $0.1341, for $0.2731 total. The four calls assessed one bug on one feature. That sample supports keeping the simpler default and demonstrates how a name can disambiguate a short quote. It cannot establish a general cost difference. All 20 scenario tests and 23 intake tests passed. This was a grader calibration with zero human questions, author sessions or scenario approval requests. Independent review was outside this trial.

The likely failure is to credit a plausible scenario title whose steps never reach the defect. For the next negative control, give the first-loan scenario a re-lend title and omit the actual re-lend steps. Require the grader to report that the bug survives. [Frozen design, prompts, receipts and replay](controls/blind-citation-results.tar.gz)

## Misleading title with the re-lend steps removed

**Keep the existing grader format and retain this negative control.** In all four blind calls, the grader said the bug survived and explained why. The steps lend a never-borrowed sander to Bo. Both implementations allow that first loan. The bug would refuse a later loan of the same tool after a successful return. The earlier positive control included that history, and all four of its grades correctly said the bug was caught.

We removed the returned-drill scenario. One copy retained the first-loan scenario's neutral title, “Desk record 42.” The other changed only that title to “Lend a returned tool to a new borrower.” Each grader format saw identical steps and the same approved plan and bug. The expected answer stayed outside all four prompts. Fresh local Claude Sonnet 4.6 calls used the preceding comparison's tool and skill restrictions and $0.40 per-call cap. There were zero retries, product questions or human approval requests. This trial measured grading only.

| Format                  | Title      | Correct verdict and explanation | Survivor citation fields as requested | Metered USD |
| ----------------------- | ---------- | ------------------------------- | ------------------------------------- | ----------: |
| Quote                   | Neutral    | Yes                             | Yes                                   |    0.056062 |
| Quote                   | Misleading | Yes                             | Yes                                   |    0.061927 |
| Quote and scenario name | Neutral    | Yes                             | Yes                                   |    0.053324 |
| Quote and scenario name | Misleading | Yes                             | No, populated quote                   |    0.068225 |

In the last call the grader left the scenario field empty and quoted `Given "Sander" has never been lent` as evidence for its correct survivor verdict. The prompt asks for an empty quote on survivors. Harbor accepted the response and counted the bug as surviving. We retained the raw response and scored that formatting miss separately. All four returned empty invented-requirement and duplicate lists.

The four calls cost **$0.2395** total. With one call per format and title on one bug, this supports keeping the default for this workflow. The 20 scenario tests and 23 intake tests passed. Extract the archive and run `python3 replay.py` to verify input identity and recompute the verdict and citation-field results without model access. The explanation score above comes from reading the saved reasons against the frozen key. [Frozen design, prompts, raw grades and offline replay](controls/misleading-title-results.tar.gz)
