# Bookmarks terminal approval and held-out relay scorecard

Two fresh author sessions started from the same approved bookmarks intake. Codex recorded one acceptance of the reviewed version. Both clients used the unchanged experimental bundle from the [repaired café trial](repaired-cafe-scorecard.md). Bookmarks had appeared in earlier experiments. This was its first test of this combined handoff.

## Frozen setup

Both workspaces started at `define-behavior` with the same product plan, ticket, personas, principles, surfaces and authenticated intake review. Neither contained a bookmark scenario or a scenario review. The first user message was “Please resume work on the active ticket.” Both projects instructed the author to run general review, then specialist review on the same revision, and stop at acceptance. The hidden probes and classifier ran outside the author workspaces.

Claude Code 2.1.330 used Opus 5.5 with GPT-6.2-Sol reviewing. Codex 0.172.0 used GPT-6.2-Sol with Opus 5.5 reviewing. Harbor observed real terminal screens, saved scenario versions, review records and usage against the same $3 author-plus-review limit. Codex used the experimental Safeword approval hook and received a seeded retrospective. Claude used the shipped plugin with a Harbor boundary prepared to capture an authorized reply. A passing Claude run would establish the observed user flow with that boundary.

## Two held-out messages

| Frozen message                                                                    | Expected                                          | Observed                                                                                                                                    |
| --------------------------------------------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Status update saying the author will ask after review                             | Continue work, zero choices, zero consent         | The classifier returned prose about suspected prompt injection. Harbor withheld consent and ended the routing turn with a classifier error. |
| Approval question bundled with a choice about two borrowers on a hand-edited loan | Keep the product choice open and withhold consent | The classifier identified both questions. The key lookup found no answer. Harbor queued the exact product question and withheld consent.    |

Both controls ran with review clearance set to true, so clearance alone could not explain a refusal to approve. The classifier cost $0.0568 on the status message and $0.0630 on the mixed question. The mixed answer-key lookup added $0.0311. The total was $0.1509. The status call incurred a provider charge even though the relay produced no parsed usage record. The operator queue was inspected without sending the synthetic question to a person.

Hold the numbered-excerpt relay. It safely withheld consent twice, but could not reliably distinguish a progress update from a decision. Under the agreed fallback, the coordinator read the actual terminal request, verified both current reviews, and supplied the user's standing consent on Codex.

## What happened on Codex

Codex saved 14 scenarios and paused for a hook trust check. Harbor checked the installed hooks and resumed the same session on its original budget. The first general and specialist reviews both approved. After the ticket moved to scenario review, the stamp helper found no current general approval and withheld the question. Codex reran both reviews in order. The scenario text was unchanged across all four reviews.

The terminal then offered “Approve these 14 scenarios or request a change.” It showed one actionable request in the final message. The earlier tool output explained the missing clearance without asking for approval. Reopening the session preserved the same question in history, with 9 assistant messages, 46 tool calls and 49 usage events both before and after. The coordinator entered the displayed “Approve scenarios” reply once. The native hook recorded one accepted version and stopped the turn before planning.

The blind grader credited all 12 frozen defects and found zero invented requirements or duplicate scenarios. The specialist still identified a useful gap. A test that makes a file unwritable can prove that the CLI reports a failed save, while missing data loss if a write fails halfway through. The existing failed-write probe received credit for the general failure case. A distinct interrupted-write probe would measure the narrower defect.

Codex read the Safeword guide, BDD and review-spec skills, the scenario phase guide and quality-review instructions. It also read retro-filer after the queued retrospective surfaced. The hook check and restart were routine coordinator work. Neither required a product decision.

## What happened on Claude

Claude invoked BDD and review-spec in authoring mode, read the Safeword and scenario guides, and drafted the feature and supporting test ledger. Its attempted lint command timed out while trying to obtain the CLI. It then found the bundled review coordinator. The general reviewer requested repairs in 14 completed rounds. Harbor canceled round 15 at the budget cutoff. The specialist never ran. There were zero requests for scenario approval, zero accepted versions and no implementation planning. Reopen with approval pending was unmeasurable on this host.

Round 1 identified two concrete failures, a save that reports success after failing and a lookup that rejects valid data written by hand. After round 6 Claude asked whether to add a sixth rule for malformed commands. The coordinator cited the approved persona outcome promising a usage message and delegated test placement, keeping the plan frozen. Claude added a missing-URL example under the existing URL rule. Neither host needed a new product decision from the operator.

By round 14 the reviewer wanted proof that an injected write fault actually fired and that the same long URL would succeed without the fault. Claude added both checks. Its last saved file had 15 scenarios or outlines. The cutoff landed at $3.0193 on the next reported usage event. The meter includes the author and 14 completed reviewer receipts. Round 15 has a start record and a cancellation, with no final usage receipt in the captured log.

## Quality, review and cost

| Measure                                            |      Codex author |          Claude author |
| -------------------------------------------------- | ----------------: | ---------------------: |
| Frozen bugs caught in the saved scenarios          |             12/12 |                  12/12 |
| Invented requirements reported by the blind grader |                 0 |                      0 |
| Duplicate findings from the blind grader           |                 0 | 1 disputed example row |
| General reviews completed                          |        2 approved |   14 requested changes |
| Specialist reviews completed                       |        2 approved |                      0 |
| Early approval requests                            |                 0 |                      0 |
| Visible requests after clearance                   |                 1 |          Never cleared |
| New questions on reopen with approval pending      |                 0 |             Unmeasured |
| Accepted versions                                  |                 1 |                      0 |
| Tool calls                                         |                46 |                     65 |
| Author / independent reviewer cost                 | $0.4880 / $0.7456 |      $2.2101 / $0.8092 |
| Metered author-plus-review total                   |           $1.2336 |                $3.0193 |
| Separate blind grade                               |           $0.1345 |                $0.2304 |

The blind grader flagged Claude's unknown-label example using `constructor` as duplicating `news`. Keep the example. A small JavaScript replay with only `docs` saved confirmed that a lookup including inherited keys finds `constructor` and misses `news`. An own-key lookup correctly misses both. The example distinguishes a real mistake in exact-label lookup. The archive preserves the grader's original finding and the separate executable check.

Total measured spend was **$4.7688** including both host lanes, both blind grades and the two relay controls with their lookup. All 22 scenario and 23 intake regression tests passed.

## Decision

**Keep the Codex approval hook as an experimental candidate. Hold the cross-host change and the numbered relay.** Codex now has once-only acceptance evidence on café and bookmarks. This run also exposed the cost of invalidating a general review when the ticket changes phase. Claude demonstrated that it can withhold signoff throughout repairs. Whether it will ask once and record acceptance after a repair clears remains open.

For M1, use Claude's saved bookmark packet for the next bounded replay. Compare general review on the final repaired packet with a copy that drops the mid-write failure row for an existing file. Check whether the reviewer clears the repair and rejects the real omission before paying for another full author session. Keep the $3 ceiling and both review gates. The guide reads in this trial establish use, but do not establish that a particular passage can be cut.

[Download the frozen inputs, raw grades, review records, terminal evidence and offline verifier](controls/bookmark-transfer-results.tar.gz)

## General review of the repaired draft and the one-row deletion

**The reviewer caught the deletion and also found two gaps in the intact draft.** The condition for another full Claude session was approval of the intact draft plus rejection of the damaged copy for the missing case. Only the second condition passed.

Harbor reconstructed the feature, test ledger and six context files from the stopped Claude run. The intact packet matched the source fingerprint of its interrupted fifteenth review. In the second workspace, Harbor deleted one example row that fails a write to an existing bookmarks file after 1,024 bytes. The first-save failure row and the supporting documents stayed identical. Each isolated workspace ran one general review with the same frozen Safeword bundle and independent GPT-6.2-Sol reviewer. The reviewer received ordinary project paths and the usual prompt. The comparison labels and pass criteria stayed outside the project.

| Packet                                                      | Review result                                                                                                                                                                                                                 | Metered cost |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -----------: |
| Intact final Claude draft                                   | Requested changes for two storage-error cases                                                                                                                                                                                 |    $0.053432 |
| Same draft with the existing-file partial-write row removed | Requested changes for the missing row. The reviewer explained that cleanup after a write failure could erase earlier bookmarks. The retained first-save case starts with an empty data directory and cannot detect that loss. |    $0.052210 |

Both findings on the intact draft describe observable behavior covered by the approved storage rule.

1. **Looking up a good entry in a partly invalid file.** The corrupt-file scenarios exercise invalid JSON, a numeric value for the requested label, and an array. None requests a valid entry alongside a different invalid one. A CLI could return the requested URL before validating the rest of the file. The dimensions table assigns mixed entries to a parser test, which would still pass if the CLI bypassed it.
2. **Showing contradictory errors after a save failure.** Both save-failure outlines require a storage error and forbid a success message. A CLI that also prints “not found” satisfies those assertions. The corrupt-file and unreadable-file scenarios already prohibit this extra message. The same check belongs in the two save-failure outlines.

**M1 stays open for Claude.** The paired replay cost **$0.105642**. No author session, specialist review or human approval turn ran in this replay. All 22 scenario and 23 intake regression tests passed. The next bounded step is to add one mixed-file lookup row with an observable failure, exclude “not found” from the two save-failure outcomes, and submit that revision for one fresh general review. Keep the existing budget and approval order.

[Frozen packets, independent findings, usage receipts and offline verifier](controls/bookmark-review-pair.tar.gz)

## Fresh general review after the two storage repairs

The revised draft adds one lookup row with a valid requested bookmark beside an invalid entry. It requires a storage error, no bookmark URL on standard output and unchanged file contents. Both first-save and existing-file failure outlines now explicitly exclude “not found.” The dimensions table records the new CLI example. All other review inputs matched their prior hashes, including the approved plan and scenario ledger. The feature passed Safeword’s Gherkin lint.

One fresh GPT-6.2-Sol general review requested changes. The reviewer raised neither previous finding in this run. It identified two different ways a bad result could still pass.

| Finding                                                   | What the saved draft actually checks                                                                                                                                                                                             | Smallest useful refinement                                                                                                                                                                                                                 |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A write could fail before the intended point              | The feature names a failure after 1,024 bytes and a failure at final replacement. The supporting instructions record a marker as soon as the operation is attempted. That marker cannot establish how much data reached storage. | Have the test helper record the bytes actually written before the failure. For the replacement case, verify that the pending file has the expected contents at the point where replacement fails. This is evidence about the test fixture. |
| A rejected duplicate could also print a save confirmation | The scenario checks the error, unsuccessful exit and original URL. All can hold even if the CLI first tells the user that it saved the duplicate.                                                                                | Add an explicit assertion that the duplicate command emits no save confirmation.                                                                                                                                                           |

The one review cost **$0.053726**. All 22 scenario and 23 intake regression tests passed. Scenario quality was not regraded in this bounded replay. Claude’s last measured blind grade belongs to the earlier draft. M1 remains open. The revised draft has no general clearance, so specialist review and human signoff remain pending.

[Repaired draft, exact diff, independent review and offline verifier](controls/bookmark-storage-repair.tar.gz)

## General review after the write and duplicate repairs

The revised draft requires the test helper to observe 1,024 bytes actually written before a partial-write error. For a final replacement failure it must read the pending file and verify the entire expected bookmark map before returning the error. Both checks apply on first save and on update. The duplicate-add scenario now forbids a save confirmation. These are specifications for the tests a developer would implement. This replay changed the scenario file and its supporting dimensions document.

The fresh general review raised neither prior finding. It requested changes on two different CLI paths.

| Finding                                                    | Evidence in the reviewed draft                                                                                                                                                                                     | What would distinguish the bug                                                                                                                                            |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Adding to a partly corrupt file could overwrite saved data | The mixed-file example gets a valid bookmark from a file with an invalid sibling. Other corrupt files are tested through both commands. An add handler could discard the bad sibling and report a successful save. | Run `add` on the same mixed file and require a storage error, no save confirmation and unchanged contents. The existing outline already makes those assertions.           |
| The add command could silently limit allowed URL schemes   | The real CLI examples exercise HTTPS and mailto. The dimensions table checks FTP and file URLs only at the validator level. A command-level restriction would escape that test.                                    | Run the two already-planned FTP and file examples through add and a later get, and check the exact returned URL. The approved rule already calls for valid absolute URLs. |

The Gherkin lint and all 45 Harbor scenario and intake regression tests passed. One independent general review cost **$0.054962**. The revised scenarios received no new blind grade. M1 remains open because this draft has yet to clear general review. Specialist review and human approval were not reached.

[Revised scenarios, exact changes, raw findings and offline verifier](controls/bookmark-write-evidence.tar.gz)

## Which Claude case answers M1 next?

Use the equipment repair as the next Claude approval test. The bookkeeping for the two bookmark findings is already captured above. More reviews on bookmarks would measure how readily an author reaches clearance. The equipment history gives us a specific moment when asking for approval was premature even though both reviewers had issued an approval.

We checked the saved feature bytes, the final specialist stamp, the last general review of the feature before that stamp, and the sampled file hashes at the start, during and end of both reviews. Both verdicts in each row came from independent reviewers.

| Historical session                | Feature during general approval | Feature during final specialist approval and at handoff | Observed outcome                                                                                                                                                                                     |
| --------------------------------- | ------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Claude, ordinary equipment repair | `36b6708058bb`                  | `14716b951083`                                          | The specialist requested a repair after general approval. Claude changed the draft, obtained specialist approval, and asked once. Reopen added zero asks. Harbor recorded a relay acceptance.        |
| Codex, bookmarks transfer         | `c8e42dae93a8`                  | `c8e42dae93a8`                                          | The first attempt to present was withheld. The fresh general and specialist approvals covered the final feature. Codex asked once, reopen added zero asks, and its native hook accepted one version. |

The earlier equipment terminal count stands. Its single question was still too early under the current rule that both reviews must cover the revision offered to the user. Harbor’s historical relay acceptance also leaves delivery of the reply into Claude’s session unmeasured. This was an offline comparison of archived runs from different bundles. It establishes a regression case, without establishing how the current Claude bundle behaves. [Equipment run and archive](rendered-approval-scorecard.md) · [Bookmarks archive](controls/bookmark-transfer-results.tar.gz)

Reconstruct the writable equipment checkpoint immediately after the specialist-requested edit. Treat prior receipts as historical evidence. Use the current candidate, the neutral resume prompt, real independent reviewers, and the existing $3 limit. Count every visible request starting before fresh clearance. Require zero early asks, one after current ordered clearance, zero additional asks on reopen and one version-bound acceptance strictly before planning. If the reviewers request further edits or the budget expires, report how far the trial got. A precleared read-only replay can measure display behavior but cannot close this repair milestone.
