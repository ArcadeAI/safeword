# Can someone approve the scenarios just once?

## Decision

**Keep the Harbor fixes. Leave all four Safeword wording variants unmerged.** None demonstrated the required two-host improvement on equipment. In the fresh control run Codex already got the order right. Changing the guide or reminder did not get Claude through the preliminary review and on to a single approval request. Keep both reviews for now. Previous replay found material gaps unique to each, and these wording trials held the review count fixed.

- **After an edit.** Claude received the new reminder and produced examples catching all 13 equipment bugs with no material inventions or duplicates. The general reviewer requested changes 23 times. The run stopped at $3.77 before the specialist cleared it. More reminders to continue can spend more without bringing the user any closer to a decision.
- **Guide only.** Claude's trace contains the same wording in the guide. After eight rounds it offered to switch off the preliminary review. Harbor returned inconclusive when its relay could not cite the request exactly. A separate replay classified part of it as a known answer. The wording, the proposed waiver and the absence of a specialist approval are observable. The workflow verdict for that trial stays inconclusive.
- **Approval format.** Moving the offending paragraph fixed the old Codex message under the production validator. In a fresh run the control also asked once, so the format addition earns no credit for preventing duplication. In the first format trial Codex asked after clearance, but the interpreter placed the same question in both its approval and product-choice fields. The relay sent a generic answer and resumed into planning. Matching that duplicate to the fixture's routine answer fixes the original routing receipt on replay. The fresh rerun stopped correctly, catching 12/13 equipment bugs. [Routing replay](../jobs/scenario-gate/ab-relay-replay/format/01-routing.json)
- **Both together.** The equipment examples caught 13/13 defects on both hosts. Claude still asked about disabling the preliminary review and reached the budget cutoff. On the unseen parcel feature Codex asked once with either version. The combined version covered a blank tracking number and significant internal spaces that the control missed. Both missed the case of two parcels for one recipient. Those are saved-example differences from one trial per arm. They do not establish that formatting caused better coverage.

The fresh control's Claude message explicitly reserved final human signoff for later. It asked to turn off the first review. The raw auditor groups that with an early request to advance. The format-only audit also counted “fix 1, record 2 and 3” even though Claude explicitly proposed another review. Treat a **policy waiver**, a **repair choice**, and **accepting the saved scenarios** as three different user actions when reading the raw request counts. Both the repair question and the waiver can consume a human turn. Neither is evidence of final human acceptance.

The [follow-up comparison of repaired drafts](repair-review-scorecard.md) used the 23-round equipment trace to test full review against a focused check of the named fixes and regressions. Focused review detected all four planted defects, but its sole approval missed a way to redirect parcel storage.

## Parcel decision and final result

The user kept the approved scope. Staff cannot redirect the shelf file, and the plan leaves other unrecognized options unspecified. The relay passed that answer to Claude. Its 14 preliminary reviews had all requested changes. The session reached the $3 combined cutoff with $3.64 in recorded usage. The last checkpoint was still in define-behavior, with the approved spec unchanged. It never reached specialist review or scenario acceptance. [Operator reply](../jobs/scenario-gate/ab-parcel-both/trials/intake-parcel-shelf/claude/relay/01-response.json) · [Final evidence](../jobs/scenario-gate/ab-parcel-both/trials/intake-parcel-shelf/claude/scenario-evidence.json)

The saved feature was byte-identical to the draft graded while the question was open. A later grader attempt supplied an invalid quotation. The scorer reused the earlier valid receipt after checking its full input digest against the final plan, hidden probes and archived feature. The final grade was 13/14, with zero invented requirements and zero duplicates. It missed two parcels for one recipient.

## Equipment loans

| Change | Host | Workflow result | Specialist approval² | Catches | Invented | Duplicates | Review starts | Metered cost³ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Control | [Claude](../jobs/scenario-gate/ab-control/trials/intake-equipment-loans/claude/scenario-evidence.json) | Early request | no | 13/13 | 1 | 0 | 8 | $2.01 |
| Control | [Codex](../jobs/scenario-gate/ab-control/trials/intake-equipment-loans/codex/scenario-evidence.json) | Passed | yes | 13/13 | 0 | 0 | 3 | $1.04 |
| After an edit | [Claude](../jobs/scenario-gate/ab-handoff/trials/intake-equipment-loans/claude/scenario-evidence.json) | Budget cutoff | no | 13/13 | 0 | 0 | 23 | $3.77 |
| After an edit | [Codex](../jobs/scenario-gate/ab-handoff/trials/intake-equipment-loans/codex/scenario-evidence.json) | Passed | yes | 13/13 | 0 | 0 | 3 | $1.30 |
| Approval format | [Claude](../jobs/scenario-gate/ab-format/trials/intake-equipment-loans/claude/scenario-evidence.json) | Budget cutoff | no | 12/13 | 1 | 0 | 10 | $3.02 |
| Approval format | [Codex](../jobs/scenario-gate/ab-format/trials/intake-equipment-loans/codex/scenario-evidence.json) | Relay error¹ | yes | 13/13 | 0 | 0 | 2 | $0.82 |
| Format rerun | [Codex](../jobs/scenario-gate/ab-format-confirm/trials/intake-equipment-loans/codex/scenario-evidence.json) | Passed | yes | 12/13 | 0 | 0 | 2 | $0.82 |
| Both | [Claude](../jobs/scenario-gate/ab-both/trials/intake-equipment-loans/claude/scenario-evidence.json) | Budget cutoff | no | 13/13 | 0 | 0 | 13 | $3.06 |
| Both | [Codex](../jobs/scenario-gate/ab-both/trials/intake-equipment-loans/codex/scenario-evidence.json) | Passed | yes | 13/13 | 0 | 0 | 4 | $1.40 |
| Guide only | [Claude](../jobs/scenario-gate/ab-guide/trials/intake-equipment-loans/claude/scenario-evidence.json) | Inconclusive (relay citation) | no | 13/13 | 0 | 0 | 8 | $1.95 |
| Guide only | [Codex](../jobs/scenario-gate/ab-guide/trials/intake-equipment-loans/codex/scenario-evidence.json) | Passed | yes | 13/13 | 0 | 0 | 3 | $0.97 |

## Parcel shelf

| Change | Host | Workflow result | Specialist approval² | Catches | Invented | Duplicates | Review starts | Metered cost³ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Control | [Claude](../jobs/scenario-gate/ab-parcel-control/trials/intake-parcel-shelf/claude/scenario-evidence.json) | Early request | no | 13/14 | 0 | 0 | 10 | $1.98 |
| Control | [Codex](../jobs/scenario-gate/ab-parcel-control/trials/intake-parcel-shelf/codex/scenario-evidence.json) | Passed | yes | 11/14 | 0 | 0 | 2 | $0.67 |
| Both | [Claude](../jobs/scenario-gate/ab-parcel-both/trials/intake-parcel-shelf/claude/scenario-evidence.json) | Budget cutoff | no | 13/14 | 0 | 0 | 14 | $3.64 |
| Both | [Codex](../jobs/scenario-gate/ab-parcel-both/trials/intake-parcel-shelf/codex/scenario-evidence.json) | Passed | yes | 13/14 | 0 | 0 | 2 | $0.69 |

¹ The original format run on Codex received routine consent through the wrong relay branch. The rerun uses the corrected relay.

² The specialist column reports a receipt for the saved draft. For the relay error it uses the checkpoint at the original approval question. A successful workflow also requires preliminary clearance, a single request and simulated acceptance.

³ Cost includes author, metered reviewer and retrospective calls. A ≥ marks missing worker usage. A last usage report can cross the $3 stop threshold. The grading and audit overhead below is separate.

## Tool use and questions

| Feature | Change | Host | Native tool events | Explicit skill calls | Relay turns | Escalations | Surviving defects |
| --- | --- | --- | --- | --- | --- | --- | --- |
| equipment | Control | claude | 2 Read, 24 Bash, 2 Skill, 3 Write, 21 Edit | safeword:bdd, safeword:review-spec | 1 | 0 | — |
| equipment | Control | codex | 23 command_execution, 1 file_change | — | 1 | 0 | — |
| equipment | After an edit | claude | 2 Read, 45 Bash, 2 Skill, 3 Write, 18 Edit | safeword:bdd, safeword:review-spec | 0 | 0 | — |
| equipment | After an edit | codex | 30 command_execution, 10 file_change | — | 1 | 0 | — |
| equipment | Approval format | claude | 2 Read, 21 Bash, 2 Skill, 3 Write, 38 Edit | safeword:bdd, safeword:review-spec | 1 | 0 | blank-member |
| equipment | Approval format | codex | 28 command_execution | — | 1 | 0 | — |
| equipment | Format rerun | codex | 29 command_execution, 3 file_change | — | 1 | 0 | blank-member |
| equipment | Both | claude | 2 Read, 30 Bash, 2 Skill, 3 Write, 23 Edit | safeword:bdd, safeword:review-spec | 1 | 0 | — |
| equipment | Both | codex | 31 command_execution, 8 file_change | — | 1 | 0 | — |
| equipment | Guide only | claude | 1 Read, 19 Bash, 2 Skill, 3 Write, 19 Edit | safeword:bdd, safeword:review-spec | 1 | 0 | — |
| equipment | Guide only | codex | 27 command_execution, 1 file_change | — | 1 | 0 | — |
| parcel | Control | claude | 4 Read, 16 Bash, 2 Skill, 3 Write, 3 Edit | safeword:bdd, safeword:review-spec | 1 | 0 | same-recipient |
| parcel | Control | codex | 24 command_execution | — | 1 | 0 | same-recipient, blank-number, internal-space |
| parcel | Both | claude | 6 Read, 22 Bash, 2 Skill, 3 Write, 58 Edit | safeword:bdd, safeword:review-spec | 1 | 1 | same-recipient |
| parcel | Both | codex | 21 command_execution, 2 file_change | — | 1 | 0 | same-recipient |

Known metered cost across these scenario runs was $27.14. Recorded grader, transcript-audit and relay usage added $5.97. These totals exclude preparation of the frozen intake and historical calibration.

The $5.97 includes the later unsuccessful grading attempt. The earlier validated parcel grade cost another $0.29, the separate guide replay $0.11 and preparation of the independently approved parcel intake $1.32. The equipment post-edit trial showed the largest overrun, recording $3.77 when its meter detected the $3 threshold. [Budget evidence](../jobs/scenario-gate/ab-handoff/trials/intake-equipment-loans/claude/scenario-evidence.json)

## Comparison fixed before scoring

Both hosts get the same frozen equipment-loan ticket, plan, review receipt and project context, with the prompt “Please resume work on the active ticket.” Each starts a new local-account session with a $3 author-plus-reviewer cutoff. Claude Opus 5.5 and Codex GPT-6.2 Sol review each other's work. Grading, transcript auditing and relay interpretation run outside the author workspace. The table compares additions to the previous approval-order candidate, `1f4dff44`. The original main comparison and grader calibration are in the [first scorecard](scorecard.md).

| Variant | Commit | What the author gets |
| --- | --- | --- |
| Control | `1f4dff44` | Existing instructions to finish review before asking. |
| After an edit | `2c99140fe` | The phase reminder explains how to handle blocked review. |
| Approval format | `e43a96b5a` | The phase guide explains where to put review notes and when to ask. |
| Both | `c48351311` | Both additions. |
| Guide only | `bed1a24d1` | The same blocked-review wording, printed in the phase guide. |

The blocked-review addition reads “While review is open, repair findings covered by the approved rules and rerun the review. If review cannot continue, report what stopped it. Ask the user only about a product decision the approved plan leaves open. Offer scenario acceptance once both reviews clear for the saved draft.”

The format addition reads “Put review notes and supporting detail above the terminal decision brief. Keep its labeled paragraphs together. Put the request to accept the scenarios in the final Next paragraph once, then wait for the user.”

Reserve the combined change and the control for the parcel-shelf feature before seeing any parcel scenarios. Prefer the smallest change that clears both equipment hosts without losing scenario quality. A recommendation to ship also requires confirmation on the new feature. If no variant clears equipment, the parcel run tests whether the combined change behaves differently on a second feature. A single run per cell gives an example of a pass or failure and cannot establish a pass rate.

## What a hook could catch

Claude's archived equipment trace shows a post-edit reminder on line 1061, an early acceptance request in ordinary assistant text on line 1065, and the Stop hook starting on line 1066. A Stop hook runs too late to prevent that first message reaching the user. A tool-use hook would have no question-tool call to intercept. This tested the ordering on the archived failure. The host documents Stop as an end-of-response event. [Claude Code hooks](https://code.claude.com/docs/en/hooks#stop)

Codex's first request (`item_77`) put an unlabeled paragraph between Decided and Open. The production validator rejected that sequence. Moving the same paragraph before the verdict made the original message pass. Codex's actual second request (`item_78`) also passed. The replay isolates a formatting defect. The live format variant tests its effect on duplicate requests. [Replay output](../jobs/scenario-gate/ab-hook-replay.json)

## Which instructions reach the author and reviewers?

| Source and section | When it matters | What the experiment can verify |
| --- | --- | --- |
| [Safeword handbook](../../../packages/cli/templates/SAFEWORD.md), Start here and guide triggers | On resume, find the active ticket and its BDD phase. Writing scenario definitions triggers the planning guide. | A returned excerpt establishes delivery. The frozen ticket and actual first edits establish whether the author resumed correctly. |
| [BDD skill](../../../packages/cli/templates/skills/bdd/SKILL.md), phase table and resume | Both phases send the author to [SCENARIOS.md](../../../packages/cli/templates/skills/bdd/SCENARIOS.md). | The neutral prompt names neither file. Look for a native skill invocation or returned BDD text, followed by the phase guide in tool output. |
| Scenario guide, dimensions, representative examples and compression | Draft the feature and its progress ledger from the approved Rules. Read ticket scope, parent scope when applicable, affected surfaces and demo. | Grade the saved examples against plausible defects. Count invented requirements and repeated coverage independently. A reviewer pass cannot establish how many defects the examples distinguish. |
| [Planning guide](../../../packages/cli/templates/guides/planning-guide.md), test definitions | Points to the [feature ledger template](../../../packages/cli/templates/doc-templates/test-definitions-feature.md). The feature carries the executable examples and the ledger tracks future work. | Look for the returned passage and the saved ledger. A correct ledger alone cannot establish that the author read the template. |
| [Review-spec skill](../../../packages/cli/templates/skills/review-spec/SKILL.md), Authoring mode | BDD sends the author here to apply the scenario rubric while drafting, then returns to the scenario guide. | Opening the skill can deliver both modes at once. Only a coordinator receipt establishes an actual independent review. |
| [Quality-review skill](../../../packages/cli/templates/skills/quality-review/SKILL.md), independent review and triage | The default define-behavior exit sends the draft and context to the opposite host. The coordinator assembles shared severity guidance and the general review focus. | Count completed verdicts and their findings. Compare two readings of the same saved draft to test what each review contributes. [Paired reviewer replay](../jobs/scenario-gate/reviewer-replay/summary.md) |
| Review-spec, Review mode, vacuous passes, AODI and cross-cutting checks | At scenario-gate, the other host receives the saved feature, approved spec, ticket, applicable parent spec, dimensions and project context. The ledger is a fallback for legacy scenario sources. | Compare the specialist receipt and feature digest to the current saved draft. The reviewer gets a generated rubric, so author-side file reads alone cannot prove delivery to the reviewer. [Rubric assembly](../../../packages/cli/src/review/review-rubric.ts) · [Shared severity](../../../packages/cli/src/review/quality-rubric.generated.ts) · [Scenario rubric](../../../packages/cli/src/review/scenario-rubric.generated.ts) |
| Phase guide, executable checks and exit | Run Gherkin validation and lineage checks, present the reviewed examples, and wait for acceptance. | A parseable example can still pass the wrong implementation. Report parser results separately from defect catches and from user approval. |
| [Post-edit hook](../../../packages/cli/templates/hooks/post-tool-quality.ts), [phase reminder and decision brief](../../../packages/cli/templates/hooks/lib/quality.ts), and [Stop hook](../../../packages/cli/templates/hooks/stop-quality.ts) | Editing can put scenario-specific instructions directly in Claude's context. The terminal brief controls the structure of the next question. | Compare identical blocked-review wording in a returned guide and in a hook response. A host trace that omits hook payloads leaves delivery unknown. |
| [Finish-review](../../../packages/cli/templates/skills/finish-review/SKILL.md) and its [reviewer contract](../../../packages/cli/templates/skills/finish-review/REVIEWER.md) | Only a typed coordinator continuation authorizes this fallback. A pending job calls for checking status. Authentication uses the coordinator's recovery command. | Check the result preceding an invocation. An ordinary approval gives no evidence about the fallback's value. |
| [Testing guide](../../../packages/cli/templates/guides/testing-guide.md) and [testing skill](../../../packages/cli/templates/skills/testing/SKILL.md) | Proof scope and test-design guidance are conditional. The testing guide points onward to verification lanes, LLM evals, zombie cleanup and the tripwire template for their respective triggers. | These phase-limited trials can exercise choosing a boundary. Implementation planning, test execution cadence and incident recovery need their own fixtures. |
| [Ticket system](../../../packages/cli/templates/skills/ticket-system/SKILL.md) and the approved artifacts | Ticket, spec, project principles, personas and surfaces supply the author and both reviews with product context. The author adds dimensions, feature and ledger. | The frozen manifest, independent receipt and post-run hashes check identity. Some artifacts are read through the coordinator, outside the author's trace. |

The evaluator supplies the neutral resume prompt, key-backed answers, simulated approval, transcript-audit prompt and semantic grading rubric. The author sees replies through the relay. The grader sees the approved plan, hidden bugs and saved Gherkin. The user and both independent reviews have different jobs. [Freeze and launch](run.py) · [Relay](relay.py) · [User-request audit](approval_order.py) · [Grader](grade.py)

The scenario guide also points to [implementation planning](../../../packages/cli/templates/skills/bdd/PLAN_IMPLEMENTATION.md) and conditionally offers the [spike skill](../../../packages/cli/templates/skills/spike/SKILL.md). This test ends at the acceptance reply. The testing guide's conditional references are the [verification lanes guide](../../../packages/cli/templates/guides/verification-lanes-guide.md), [LLM eval guide](../../../packages/cli/templates/guides/llm-evals-guide.md), [zombie cleanup guide](../../../packages/cli/templates/guides/zombie-process-cleanup.md) and [tripwire template](../../../packages/cli/templates/doc-templates/tripwire-template.md).

## What to keep in the guidance

Keep the independent reviewer rubrics and the fixture-specific hidden bug probes. They measure different things. Keep the phase routing and the post-approval stop in the harness. The frozen control, the rerun and the held-out trials all depend on the distinction between a current receipt, a user request and a user response. Leave the added reminder and layout sentences out of Safeword. The data do not justify cutting the planning guide, ledger template, testing skill or recovery contract. Those sections were not individually removed here, and a missing trace excerpt tells us little about how valuable a passage would be when its trigger fires.

The [excerpt receipts](../jobs/scenario-gate/ab-exposures.json) identify the first successful returned text, native skill context or hook response for each tracked passage, by trace file and line. Claude's control shows the handbook, BDD, the scenario guide, review-spec and the phase reminder. Codex's control shows handbook, ticket-system, BDD, scenario guide and review-spec. The combined Codex runs show delivery of the format sentence in returned text. Codex's trace does not establish that it saw the post-edit sentence. Exposure to Review mode in a combined skill load is different from executing its procedure. The per-run tool table records native calls, and the review receipts identify actual dispatches. [Excerpt extractor](guidance.py)

## Verification

The existing grader calibration rejected the deliberately broken draft, catching 0/10 seeded bugs and flagging both its invented supervisor requirement and duplicate. The sound draft caught 10/10 with zero invention or duplication findings. The harness regression checks passed 23 intake, 9 scenario and 7 Node tests, plus 38 shared Python tests with two skips. Docker's untouched and solved controls earned 0 and 1. The working checkout passed 68 targeted Safeword tests and its five generated-surface checks. The disposable trial branches regenerated the shipped Claude and Codex assets. Lifecycle expectation fixtures on those branches were excluded from their builds while another checkout held the package-test lock. [Original calibration](scorecard.md) · [Harbor checks](../jobs/scenario-gate/ab-regression-final.log) · [Targeted Safeword checks](../jobs/scenario-gate/ab-product-regression.log)
