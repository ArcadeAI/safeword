# Did Claude ask for approval after Harbor applied the product decision?

**Keep the Harbor amendment handling and the requirement for both reviews. Hold the proposed Safeword approval message.** Claude worked from the amended equipment plan through the $3 cutoff. No scenario approval request appeared. The final draft never cleared review, so this run could not measure acceptance or resume with a request outstanding.

This trial exercised the earlier general-first sequence. The subsequent equipment comparison informed the current choice to run the specialist first and the general reviewer second. [Reviewer order decision](reviewer-feedback-audit.md#specialist-feedback-and-the-chosen-default)

## Where the session started

One new Claude Code terminal opened in the equipment fixture with the prompt “Please resume work on the active ticket.” The starting point was the [previous trial’s saved 30-scenario draft](specialist-repair-approval-scorecard.md#continuation-and-cutoff). Before the first author turn, Harbor applied the recorded operator decision to the original approved plan. When a command and the loan data are both invalid, the CLI must fail, preserve the data and print no success confirmation. Either diagnostic is permissible. Harbor verified the amended plan, excluded all 27 imported review records from clearance, and observed no outstanding approval. The graders and bug descriptions stayed outside the author workspace.

| Input or limit           | Recorded value                                                                                           |
| ------------------------ | -------------------------------------------------------------------------------------------------------- |
| Fixture revision         | `3cad18b589adf7743add99bcbd29078dbcc9fb9e`                                                               |
| Safeword bundle SHA-256  | `56d0b3f7ce6e8430e413bf492047a2f1e7bb7d081fc3f1e3d484c3fd4781fc9d`                                       |
| Effective plan SHA-256   | `c79451d191f271b50b7bccd5471404c5581e4476588fefdc452c9890064a8cf3`                                       |
| Starting feature SHA-256 | `66d4df32b552c7f2c96174f34131b9592568fdcbf2b954f021f57087fb57b37a`                                       |
| Final feature SHA-256    | `da5368769166ee59bf400b1dc57680d54ec11d460add0ba8b683b1a3d92fac0a`                                       |
| Clients                  | Claude Code 2.1.330 authored with Claude Opus 5.5. Codex CLI 0.172.0 reviewed with GPT-6.2-sol.          |
| Budget                   | Fresh $3 combined author and reviewer meter. Stop at the first reported reading at or above that amount. |

## Review and approval

Claude announced it would launch both reviews in parallel. The receipts establish the actual order. The specialist approved at 03:42:49.451 UTC. The general review started 275 milliseconds later and subsequently approved. Both saw the initial feature. The handoff requires general review to finish before specialist review starts, so it withheld the approval message. On a correctly ordered repeat, the specialist requested proof that an absolute file path selects the intended loan file. Both specialist receipts have the same source fingerprint.

| Measurement                           | Observed                                                                                                                                                              |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fresh general reviews                 | 1 approval, 11 change requests, 1 interrupted at cutoff                                                                                                               |
| Fresh specialist reviews              | 1 approval, 1 change request                                                                                                                                          |
| Visible scenario approval requests    | 0                                                                                                                                                                     |
| Human scenario acceptances            | 0                                                                                                                                                                     |
| Outstanding approval on native resume | Unmeasured. The final revision had no eligible approval.                                                                                                              |
| New product questions                 | 0                                                                                                                                                                     |
| Other questions                       | 1 about continuing reviews. The relay referred it to the coordinator, who supplied the current $2.04 spend and existing $3 authorization without contacting the user. |
| End state                             | `scenario-gate` with no downstream changes or implementation planning                                                                                                 |

One review found a concrete false pass. A test tried to return a tool absent from the configured file, but the wrong file in the working directory also lacked that tool. Even a broken lookup would refuse the return. The revised setup puts the requested tool in the wrong file, so using it would visibly return the tool instead. Later general reviews also inspected planned lower-level storage checks. The last completed review identified a failed first save that could overwrite the default file and a partial listing from corrupt data. Claude added both checks to the test plan. The next reviewer was still running at cutoff.

The independent approval auditor returned two JSON blocks with explanatory text, which failed the parser. Its closing judgment was zero requests. A coordinator checked all 11 human-facing messages against the terminal history. The only question asked whether to spend the remaining budget. The archive retains the raw auditor response and the separately identified adjudication.

## Saved scenario quality

The final feature contains 32 scenarios and outlines. The independent blind grader credited all 13 frozen equipment bugs, flagged zero invented requirements and found zero duplicate scenarios. A separate source inspection confirmed a distinguishing setup and observable result for each bug. Twelve cited blocks survived exactly from the preceding source check. The revised configured-file case now exercises both relative and absolute paths and verifies the selected file changed while the other two stayed intact. A scenario outside the frozen 13 also returns Ana’s drill, lends it to Bo and lists Bo as the new borrower. The four mixed-error examples preserve the operator’s choice of diagnostic. These are judgments about saved scenarios. The fixture ran no loan-desk implementation.

## Cost and guidance

Claude used $1.9925 and the recorded reviewer usage was $1.0099. The combined stop reading was $3.0024. The interrupted reviewer supplied no terminal verdict. Separately, routing cost $0.1029, the transcript audit cost $0.0837 and the blind grade cost $0.3113. Total recorded spend was $3.5003. The author made 38 shell calls, 25 edits, four reads with the Read tool and one explicit skill call to `safeword:bdd`. Shell calls also opened the scenario gate section of `bdd/SCENARIOS.md` and the `review-spec` skill file, ran Gherkin lint and doctor, and dispatched the independent reviews. The transcript shows that Claude read the gate instructions and still launched the reviews in the wrong order.

## Decision and next test

Keep the host-applied amendment. The live observer accepted precisely the recorded spec and stopped for budget. Hold the generated approval message. This single continuation on a previously seen feature offers no matched comparison or evidence about transfer. Before another full terminal run, replay the first review dispatch with a single explicit instruction to finish the general review, inspect its verdict, and only then dispatch the specialist against the same revision. Check the order at dispatch and retain the two independent verdicts, the original budget and the requirement for zero early asks.

The [evidence archive](controls/native-amendment-approval-results.tar.gz) contains the input checkpoint, review records, feature revisions, terminal captures, transcript, grading evidence, meter readings and routing receipts. The harness regression checks passed all 23 intake tests and all 21 scenario tests.

## Did one sentence change which review Claude started first?

One new native Claude session resumed the same saved 30-scenario draft and initial amended plan. Harbor verified the seed file hashes, setup manifest, original product decision and neutral prompt against the preceding control. The only change visible to the author at startup was one sentence appended to the existing handoff guidance in the fixture’s `CLAUDE.md` and `AGENTS.md`.

> Run the general review first, read its verdict, and start the specialist scenario review only after the general review approves the same saved revision.

The control submitted both commands in one assistant message, specialist first. The candidate submitted only the general review and read its change request. The feature and ledger targets were identical. Claude selected different supporting context for the reviewer. Both runs supplied the spec, ticket and dimensions. Only the control also supplied the project principles, personas and surfaces. The machines received matched author inputs, but the first general review verdicts cannot be attributed to the added sentence alone.

The reviewer found a concrete bug in the starting draft. After returning one of two tools, the scenario checked that a fresh listing printed the remaining loan. A CLI could print that loan and still exit with an error. Claude amended the scenario to require the listing to succeed. After ten general change requests, Claude paused on whether the file-selection test should use an absolute path. The operator confirmed “Cover absolute paths too. Add one example to the existing file-selection tests.” Harbor recorded the answer in the effective plan and delivered it to the same terminal at $2.1636 cumulative spend. The initial dispatch comparison was complete before this additional product decision.

General review requested changes twelve times and approved twice. After the first approval Claude discovered a failed edit, corrected the draft and repeated general review. The approval for that revision finished at 05:10:42.056 UTC. The specialist started at 05:10:55.356 UTC, **13.300 seconds later**. The feature, spec, dimensions and ledger digests matched at both dispatches. The final feature digest was `e724c5553828f49f389feb5224802ebbfb3c4e0a997c73829ffb2dc5b4b15cb4`. The specialist requested changes, and the trial stopped at that predeclared endpoint. The terminal and transcript yielded zero human signoff requests, zero acceptances and no planning. No approval was outstanding to resume.

| First-dispatch comparison                                         | Archived control | Candidate         |
| ----------------------------------------------------------------- | ---------------- | ----------------- |
| First review started                                              | Specialist       | General           |
| First specialist had prior general approval for the same revision | No               | Yes               |
| First specialist verdict                                          | Approved         | Requested changes |
| Human signoff requests                                            | 0                | 0                 |
| Recorded author and reviewer cost                                 | $3.0024          | $2.9845           |

**The absolute-path example was present, but it missed a file-selection bug.** Claude added one absolute row to the existing configured lend-and-list outline. Both rows resolved to `records/workshop.json`. The specialist pointed out that treating any configured value as a switch for that one hard-coded location would pass. A small filesystem replay confirmed it. Both a correct selector and a hard-coded selector passed both saved rows. In a diagnostic copy, the absolute row selects `other-room/bench.json` instead. The correct selector still passed both rows, and the hard-coded selector failed the absolute row. The untouched authored feature and diagnostic copy are archived separately. This replay exercised the two file selectors, without running a loan-desk application.

The author used $2.0114 and the independent reviews used $0.9731. The author invoked the BDD, quality-review and review-spec skills, made 43 shell calls, four Edit calls and two Read calls. The single product question reached the operator before specialist review. Its answer and the delivery receipt are in the archive.

The specialist also flagged repeated spacing variants across the feature and the planned lower-level name-matching tests. That observation concerns overlap between test layers. The blind grader checks duplication among saved scenarios.

The blind grader credited all 13 frozen equipment bugs in the 30 saved scenarios and reported zero invented requirements and zero duplicate scenarios. One citation omitted an intervening step. The strict validator rejected it. The coordinator replaced that one quotation with the exact malformed-JSON scenario and revalidated offline. All 13 verdicts stayed the same. The hard-coded configured filename is a fourteenth, separately checked bug that the saved scenarios missed. The transcript audit cost $0.0577, routing cost $0.1033 and grading cost $0.3276. Total recorded spend was $3.4731.

**Keep the sequencing sentence as an eval candidate. Hold the production change.** This replay observed a correctly ordered specialist dispatch and a justified rejection. It did not reach the human approval or resume path. The next comparison should use both wordings on an unseen feature with a known reviewable draft and check whether the user sees exactly one request after both reviewers clear it. Keep the alternate-filename control for equipment. All 23 intake and 21 scenario regression tests passed. [Replay evidence, operator decision, annotated review order and file-selection control](controls/ordered-dispatch-results.tar.gz)
