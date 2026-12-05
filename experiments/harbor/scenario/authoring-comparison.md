# Does one authoring instruction improve the first scenario draft?

## Decision

Test one sentence in the Authoring mode of `review-spec`. Both Claude equipment sessions omitted the whitespace-only borrower from the first feature they wrote. Both Codex drafts sent to their first reviewer already tested it. One Claude session eventually repaired the omission. Final grades alone would have hidden that difference. The earlier reviewer instruction surfaced this defect in 3/3 replays but introduced an unsupported blocker in one. Passing the previous finding through helped reviewers explain a repair, with no gain in detection. These are reasons to test the drafting step. [Equipment results](review-count-scorecard.md) · [Follow-up review results](repair-handoff-scorecard.md)

**Candidate text:** “When an approved rule names inputs that can fail independently, vary one at a time with the others valid, and put cases with the same expected outcome in separate rows of one outline.”

The sentence belongs only in the Authoring mode section. Use the existing independent prompt and both review stages for each arm. Keep field names, fixture examples and evaluator labels out of the candidate. Isolating one invalid input prevents another rejection from hiding its effect. One shared outline keeps the outcome readable and avoids enumerating combinations. [ISTQB test-design syllabus, §3.2.1](https://www.istqb.org/wp-content/uploads/2024/11/ISTQB_CTAL-TA_Syllabus_v3.1.2.pdf) · [Cucumber example mapping](https://cucumber.io/docs/bdd/example-mapping/)

## Comparison and decision rule

- Pin the same Safeword source for control and candidate. Build both host bundles. Verify the author sees the proposed line in the candidate and that the independent reviewer prompt is byte-identical across arms. Report a delivery failure separately.
- Run three paired equipment comparisons per host with the same approved intake, neutral resume prompt, local accounts, reviewers, hidden probes and existing $3 combined cutoff. Interleave the arms. The primary artifact is the first feature submitted for review, before repairs. Capture it by review-target digest. Record missing snapshots explicitly. Also grade the final feature, and record the independent verdict, human requests, cost, guide use and tool activity separately.
- Have the grader score the two arms without seeing their identity. Count the borrower defect only when the example supplies a valid tool and a whitespace-only borrower and asserts rejection. Score all 13 existing probes, invented obligations and duplicate coverage. Record named lower-level proof separately. Track outline row count as reading cost, without giving longer drafts extra credit. [Existing grader](grade.py) · [Agent evaluation methods](https://www.anthropic.com/research/demystifying-evals-for-ai-agents)
- Advance only if Claude catches the borrower defect in more first drafts than its control and in at least two of three candidate drafts, Codex preserves its control's detection rate, and neither host loses coverage on another hidden probe or increases invented or duplicate coverage across its three drafts. Show individual results and do not interpret this small sample as a population estimate.
- If the candidate qualifies, test transfer on the reserved café feature with its already-frozen probes and unchanged approval boundary. Use the same grade and compare user requests and cost before recommending any production change. An equipment-only gain is insufficient to ship.

The equipment comparison completed all twelve first submissions. Keep the existing guidance. [Results and individual grades](authoring-scorecard.md)
