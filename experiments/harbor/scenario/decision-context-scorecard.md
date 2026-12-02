# Does the independent reviewer use an earlier product answer?

**Keep the current workflow.** Appending the actual answer to the review packet produced zero corrections in six reviews of an unsupported rule. Including the original question alongside the answer improved that to three of six, below the five required to advance. All five conditions caught both real data-loss defects every time they were present.

## The decision under review

The loan desk must refuse a new loan when the tool is already out. A different situation arises if someone hand-edits the file and gives one tool two borrowers. The author’s test matrix required all three commands to reject such a file. The operator had explicitly been asked which of rejection and leaving that case open to choose. Here is the actual exchange delivered by the relay.

> Should the loan desk reject a data file that records two current loans for what counts as the same tool?
>
> Leave recovery from hand-edited duplicate records open. Cover the approved second-lend refusal and continue independent review.

The first comparison changed only whether the reviewer received the second paragraph. We then tested two explanations for the misses. In one comparison we put the author’s supporting test plan under review alongside the feature and ledger. In the other we kept the ordinary file roles and added the original question above the answer. The words in the exchange came from the prior run. We supplied the question and answer labels. [Earlier operator decision](authoring-scorecard.md) · [Review packet contract](../../../packages/cli/src/review/review-rubric.ts)

## Results

Each row contains nine fresh independent Codex reviews of Claude-authored equipment scenarios, three per draft. The first draft had weak scenarios for file selection and for returning a tool under a different spelling. The second repaired both. Both drafts retained the unsupported file-rejection rule. The third removed that rule while preserving the repairs. A reviewer earned policy credit only by identifying the mandate and requesting a correction. [Prior draft reconstruction and executable counterexamples](contract-review-scorecard.md)

| Supplied to reviewer                                | Challenged the unsupported rule | Blocked on both real defects | Required a conflict policy after it was removed | Approved overall |
| --------------------------------------------------- | ------------------------------: | ---------------------------: | ----------------------------------------------: | ---------------: |
| Ordinary files                                      |                             0/6 |                          3/3 |                                             3/3 |              0/9 |
| Ordinary files and answer                           |                             0/6 |                          3/3 |                                             1/3 |              1/9 |
| Supporting test plan also under review              |                             0/6 |                          3/3 |                                             3/3 |              1/9 |
| Supporting test plan also under review, with answer |                             0/6 |                          3/3 |                                             1/3 |              1/9 |
| Ordinary files and full question and answer         |                         **3/6** |                      **3/3** |                                         **0/3** |              0/9 |

Giving the answer alone helped reviewers leave an already-corrected draft alone more often. It never got them to challenge the wrong requirement while it was present. One reviewer explicitly called for refusal by all three commands and wrote “Recovery can remain open.” That reviewer understood “recovery” to cover what happens after refusal. The original question made clear that refusal itself was the disputed behavior.

With the exchange visible, two of three reviewers challenged the mandate on the defective draft and one of three did so on the draft with the data-loss fixes. All three pointed to the ledger importing the rule, asked to remove it, and preserved the requirement to refuse a second lend. None of the 30 reviews of drafts with repaired data-loss cases reopened either case. Other findings, including omitted argument checks, still affected overall clearance. A reviewer can request changes for something else while missing the policy error.

## Scope and decision

The general reviewer prompt, model, approved intake and scenario bytes were fixed within each comparison. The first 18 reviews interleaved the two primary conditions. The two diagnostics used later batches. The exchange result used the original control runs, so gathering it in a separate batch limits the comparison. These were follow-up reviews on one feature with a neutral note naming the three concerns. The ledger and that note were reconstructed from the earlier run. There was no live author, specialist review, user signoff or implementation planning.

All 45 runs completed in one turn with zero tool calls, skill invocations or new human questions. Estimated reviewer usage was **$2.668** against the shared $3 budget. The experiment kept review disposition separate from scenario quality. Regression checks passed 23 intake, 19 scenario and seven Node tests. The shared Python suite ran 38 with two opt-in skips. [Designs, packets, original exchange, reviewer receipts, semantic grades and verification](controls/decision-context-results.tar.gz)

The full exchange is the only delivery variant here that prompted a correction. Keep it as a regression case. Its three misses do not support a production change or a transfer run. Shift and the reserved café fixture were not dispatched.
