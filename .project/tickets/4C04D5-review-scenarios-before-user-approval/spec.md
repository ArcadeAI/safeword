# Product Plan: Give users reviewed scenarios to approve

<!-- safeword:product-plan-contract:v1 -->

## Product Bet

- **Problem / Why now:** Safeword asks users to approve a draft that the independent reviewer may subsequently change. Human approval is expensive. In the [Harbor baseline](../../../experiments/harbor/scenario/scorecard.md), both Claude runs exhausted the author and reviewer budget during the preliminary review.
- **Expected outcome:** The user receives one request to approve a scenario set that is ready to accept.
- **Persona outcome inventory:** A Technical Builder can trust that the version presented has cleared independent review. A Safeword Maintainer can tell what each review contributes and how much human attention it costs.
- **Known facts:** The user requires independent review before scenario approval. The current phase guide asks for human confirmation during drafting.
- **Assumptions:** The specialist review may catch the material defects the general review catches. This is the hypothesis to test.
- **Unresolved product decisions:** Review count is settled. The owner retained both reviews after the specialist-only candidate failed the equipment trial on Claude. The specialist reviews first.
- **Success threshold:** Zero scenario approval requests before a current independent approval. One request for an unchanged reviewed set. For the single-review candidate, both hosts reach approval within the existing budget and preserve defect detection on an unseen feature without additional invented requirements or duplication.
- **Project non-goals:** Authoring implementation plans, build work, or review changes outside the scenario phases.
- **Reversibility:** Two-way. The review-routing candidate can be reverted on its own.

## Jobs To Be Done

### scenario-approval.TBU1 — Approve reviewed scenarios once

**Persona:** Technical Builder (`TBU`)

> When I decide whether scenarios represent the product I want, I want to see the reviewed version so I can spend my attention on the decision that counts.

#### scenario-approval.TBU1.R1 — Ask for scenario approval only after independent review clears the current set

Drafting, reviewer feedback and repairs proceed before the first approval request. An unresolved product choice can still go to the user as a focused question. A new answer that changes the scenarios requires review of the revised set before requesting approval.

#### scenario-approval.TBU1.R2 — Human acceptance applies to the reviewed version

Show the reviewed scenarios once. A pending, rejected or stale review cannot trigger the approval request. End the measured workflow after the user accepts the reviewed scenarios.

#### scenario-approval.TBU1.R3 — Require acceptance before entering planning

On Claude Code and Codex, when the scenario review gate applies, planning waits for the host to report the acceptance reply in the existing chat. Safeword trusts the local host event and checks that the recorded decision still matches the ticket and reviewed files. A project that opts out of that review gate, or explicitly skips the required review, retains its existing bypass. Existing tickets without a current signed decision must obtain one before advancing. Cursor and OpenCode retain their existing phase-exit behavior until they support the native handoff.

### scenario-approval.SWM1 — Determine whether the preliminary review earns its cost

**Persona:** Safeword Maintainer (`SWM`)

> When two reviewers assess overlapping work, I want to know which concrete mistakes each finds and whether either changes the outcome.

#### scenario-approval.SWM1.R1 — Compare reviews on identical drafts and workflows on identical inputs

Give two fresh sessions of the same reviewer model the same pre-review draft and approved context. Compare the general and specialist reviewers’ findings against the rules. Then run the two-review and specialist-only workflows on both hosts with the same approval timing, frozen intake, author instructions, answer key and $3 author-plus-reviewer cap. Grade saved drafts separately from review approval. Reserve a new feature for verification. Report costs, tool and skill use, human decisions and premature approval requests.

### scenario-approval.SWM2 — Find which scenario guidance helps the agent

**Persona:** Safeword Maintainer (`SWM`)

> When I maintain the scenario workflow, I want to see when each instruction reaches the right agent and what it improves, so I can keep useful guidance and remove text that costs attention without improving the result.

#### scenario-approval.SWM2.R1 — Check each reference against the situation that calls for it

Before a run, list each document, section, caller, intended recipient, trigger and expected action. Follow links from the handbook through BDD, SCENARIOS.md and both review-spec modes. Include the planning guide and ledger template, testing guidance, the general review skill, the rubrics assembled for each reviewer, phase reminders and conditional recovery references. Track both host copies back to their source section.

Exercise the trigger and a case where it is absent. For example, drafting calls for review-spec in Authoring mode. Formal review calls for its Review mode. A clean independent review should finish without invoking finish-review. Record correct use, missed use, unnecessary use, or insufficient evidence. Cite the skill invocation, file-read result, injected instructions or actual reviewer packet. A filename in a shell command alone leaves readership unknown.

#### scenario-approval.SWM2.R2 — Check what the agent did with the instruction

For each expected action, cite its observable result in the saved feature, dimensions, ledger, reviewer finding, receipt or human exchange. For example, the boundary guidance succeeds if the saved example distinguishes correct behavior from a plausible bug. Score that separately from evidence that the author opened the guide. Count a premature human approval request even if the relay auto-accepts it.

#### scenario-approval.SWM2.R3 — Base edits on the effect of changing a specific passage

Map each section to its intended outcome and identify overlap between documents. For a candidate edit, freeze the workflow, fixture, models, author prompt, budget and hidden grader. Compare the original with a version that removes or shortens one passage. Run both hosts and exercise the passage's trigger. Record differences in defect detection, invented or duplicate behavior, independent clearance, human prompts, review rounds and cost. Verify proposed cuts on an unseen feature with the relevant trigger. A skipped guide or a single tie leaves its value unresolved.

## Shape

### M1 — Ask once the scenarios have cleared review

- **Outcome:** The user can approve the reviewed version in one interaction.
- **Non-goals:** Changing the number of independent reviews.

### M2 — Compare one review with two

- **Outcome:** Compare reviewer findings and paired workflow trials. Advance the specialist-only candidate to an unseen feature if it preserves defect coverage and reaches signoff within budget on both hosts under the frozen design. The owner accepted stopping on equipment and retaining both reviews when that condition failed. [Decision and evidence](../../../experiments/harbor/scenario/review-count-scorecard.md)
- **Non-goals:** Changes to authoring advice or other BDD phase exits.

### M3 — Decide which scenario guidance to keep, shorten or cut

- **Outcome:** A section-by-section scorecard links expected use, actual use and resulting behavior on Claude Code and Codex. Each recommendation cites the comparison or names the missing evidence and the next test.
- **Non-goals:** Optimizing for more skill calls or fewer words as ends in themselves. Hold review routing and human approval timing fixed within each passage comparison.

## Killer Demo

A reviewer catches a missing boundary. The author repairs the draft and obtains a current independent approval. The user then sees the corrected scenarios and receives the first request to approve them. The transcript and review receipt establish that order.

## Surfaces

Affected:

- Claude Code
- OpenAI Codex
