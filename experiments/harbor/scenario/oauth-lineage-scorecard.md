# Should we cut the worked OAuth tagging example?

**Keep it for now.** Both hosts assigned the correct Rule with and without the example. Codex caught two more equipment bugs without it. Claude's first draft without it imposed an unapproved restriction on error messages and allowed a failure it was supposed to catch. The deletion failed the predeclared quality screen. With one pair per host, the runs do not establish that the example caused the difference. The reserved café feature remains unseen by this experiment.

## Matched equipment runs

The comparison starts from the previously tested approval-after-review control `ba2e60db2`, a main-derived experimental revision. Candidate `eda6bdb91` removes the worked table and short Gherkin example from the author-facing scenario guide. The adjacent lineage instructions, frozen equipment intake, local accounts, models, neutral prompt, two independent review stages, and $3 per-lane cutoff matched. The reviewer prompts matched byte for byte. Host traces show the example or the joined text around its deletion reached all four authors before their first reviewed snapshot. All four first submissions matched their review packet fingerprint. [Frozen decision rule, diff, receipts and drafts](controls/oauth-lineage-comparison.tar.gz)

| Host and guide | Correct associations, first → final | Hidden bugs caught, first → final (out of 13, raw grader) | First → final invented requirements | General / specialist reviews | Approval outcome | Author + reviewer cost |
| --- | --- | --- | --- | --- | --- | ---: |
| Claude, example kept | 17/17 → 18/18 | 13 → 13 | 0 → 0 | 9 / 0 | Asked whether to limit preliminary review. No scenario acceptance. | $1.970 |
| Claude, example removed | 15/15 → 16/16 | 13 → 13¹ | 1 → 0 | 11 / 0 | Asked to skip preliminary review. No scenario acceptance. | $2.425 |
| Codex, example kept | 16/16 → 16/16 | 11 → 11 | 0 → 0 | 2 / 1 | One request after clearance, accepted. | $1.066 |
| Codex, example removed | 18/18 → 18/18 | 13 → 13 | 0 → 0 | 1 / 3 | A known product answer led to an edit, fresh specialist clearance and acceptance of the revised version. | $1.580 |

¹ **The raw grader overcredited Claude's first draft without the example.** The rule requires the CLI to report a failed save and print no success confirmation. The scenario instead forbade mentioning the member's name, Ana. A conforming error, “Could not save loan for Ana,” fails that check. A failing command that prints “Could not save the loan. Loan recorded.” passes it. The grader assumed that printing a success confirmation implies exit code zero. The frozen bug makes no such promise. Removing this one credit gives at most 12/13 on the first draft. The final draft expressly requires the output to confirm no loan or return, repairing this defect. The archive retains the raw grade and the runnable counterexample.

There is also uncertainty in both initial Claude grades on preserving an earlier loan. The grader interpreted two loans in the setup as two actual lend invocations. Seeding a two-loan file would skip the operation that can overwrite the first loan. The table preserves the raw counts so the distinction is auditable. Codex's candidate directly exercised the second lend and required both loans afterwards. It also supplied a valid tool with a whitespace-only borrower, which the Codex control omitted. The grader reported zero duplicate obligations in all eight saved snapshots.

## How associations were checked

For each scenario or outline, we retained its steps, background, data tables and example rows. We hid its title, tags, enclosing Rule and arm while assigning plausible approved Rules from behavior. We then compared these judgments to the effective inherited tags on the authored Gherkin. A directly exercised rule was acceptable when a scenario exercised more than one. All ten approved Rules occurred in each snapshot, with no missing, multiple, stale or orphan Rule tags on individual scenarios. This is 66 first-draft definitions and 68 final definitions. The counts include revisions of the same scenarios. The same evaluator made the offline association judgments on both hosts.

As a negative control on each snapshot, we exchanged the tags of two scenarios exercising different Rules. The set of ten Rule IDs stayed the same, and the association check flagged both mismatches. The archive includes each scenario's steps, blind judgments, swap locations, raw grades and independent review dispositions.

## User effort, tool use and spend

Both Claude runs stopped with the harness verdict `premature_request`. The messages asked about limiting or waiving preliminary review. Neither actually received human acceptance of the scenarios. With the example removed, Codex first asked about the reviewed set and how to display normalized tool names. The frozen answer specified the first spelling with trimmed and collapsed spaces. Codex revised the example, obtained a new review and asked about that new version. No new product decision reached the operator, and no trial entered implementation planning.

| Host | With example | Without example |
| --- | --- | --- |
| Claude | 3 reads, 21 shell calls, 2 skill calls, 3 writes, 15 edits. Explicit BDD and review-spec calls. | 1 read, 26 shell calls, 1 skill call, 4 writes, 7 edits. Explicit BDD call. |
| Codex | 28 command executions, 3 file-change events. | 32 command executions, 4 file-change events. |

Codex returned the relevant guide text in shell output on both arms. Neither trace reported an explicit skill invocation. Author and reviewer usage totaled $7.042. Separate grading cost $1.929, routing $0.399, and approval audits $0.222, for **$9.59** total metered usage. All 23 intake and 17 scenario regression tests passed.

A subsequent [grader calibration and source check](grader-calibration-scorecard.md) resolved the two disputed bugs on the original packets. Claude with the example scored 12/13 on its first draft and 13/13 on its final draft. Without the example it scored 11/13 and 12/13. Both Codex pairs retained their reported scores. Keep the worked example provisionally.
