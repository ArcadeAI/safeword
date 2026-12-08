# Feature Contribution: Approve reviewed scenarios in the existing chat

<!-- safeword:product-plan-contract:v1 -->

## Parent References

- **Parent:** 4C04D5
- **Milestone:** M1
- **Parent job:** scenario-approval.TBU1
- **Killer Demo:** inherited from the parent spec

<!-- Inherited by reference; the child never restates it. To skip demo proof for
     this feature alone, append an em-dash skip clause to the Killer Demo line
     above, in the form SCENARIOS.md documents. Never record it by editing the
     parent's "## Killer Demo" — that silences every sibling. -->

## Contribution

In the #9101 trial the builder had to switch to another Terminal and paste a review identifier after already discussing the behavior. Let the builder decide in the conversation where the reviewed scenarios are presented. Keep the existing review and acceptance evidence available to the project.

## Rules

<!-- markdownlint-disable MD001 -->

#### scenario-approval.TBU1.NXRMKV.R1 — A direct answer accepts the decision the builder just saw

After independent clearance, show the behavior, its material limitations, and what acceptance authorizes. Safeword prepares one question for this ticket, chat and reviewed version. Its wording can vary. A direct, unqualified affirmative such as “approved” or “do it” records one decision when the owning host delivers it as the user’s answer to that question. An altered or additional question, or a repeat of the same words without a current request, grants nothing. Present the current decision afresh before accepting an answer in those cases.

Once the authenticated decision has been saved and verified, tell the builder which behavior was approved. If saving or verification fails, explain what failed, say that planning is waiting, and allow a retry. Keep the existing full approval phrase working for a pending prompt from an earlier installation. A correction, unrelated answer, ambiguous approval, or reply in another chat grants nothing. The builder can ask for changes in ordinary language.

Resuming the same conversation preserves its unanswered question. If that conversation is gone, a builder continuing this ticket in a different chat can see the same outstanding decision there and reply directly. Presenting it there moves ownership to the new chat and retires the old prompt. This recovers one outstanding question on demand. It creates neither an additional decision nor an unsolicited repeat.

#### scenario-approval.TBU1.NXRMKV.R2 — Ask again only when the decision needs the builder

Reuse requires current independent clearance and a verifiable authenticated acceptance for this ticket. Compare the exact reviewed scenario files, the accepted scope and exclusions, and the decision-relevant qualifications shown to the builder. Only review bookkeeping such as a new review ID or timestamp may differ. Reopening the ticket or restoring those exact inputs can reuse the decision. If any input differs or cannot be verified, explain the difference or uncertainty and its consequence, then ask again after independent clearance. A pending or rejecting review blocks planning even on identical files. Show any rejection findings and wait for clearance. A new limitation needs a fresh decision.

The builder’s latest explicit correction takes precedence. A request to change or withdraw the approved scenarios ends reliance on earlier acceptances for this ticket, even if an agent later restores old files. Present the cleared set again. A direct answer to a superseded question grants no acceptance. Show the current decision before taking a new answer.

After approval, a comment confirming the agreed behavior leaves planning open. If the builder suggests a specific alternative but leaves it unclear whether to adopt it, pause planning and ask one focused question that names both choices. Keeping the original behavior reuses its approval while the same inputs still have clearance. Choosing the change retires the old approval and sends the changed behavior through review. Ordinary conversation needs no clarification.

<!-- markdownlint-enable MD001 -->

## Surfaces

Affected:

- Claude Code
- OpenAI Codex

Unaffected:

- Cursor and OpenCode use their existing scenario handoffs.
