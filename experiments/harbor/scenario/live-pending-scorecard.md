# Can the real coordinator carry one café approval through to acceptance?

**Hold the change.** Codex asked once after both independent reviewers cleared the saved draft. Reopening the same session added zero questions. The simulated user sent the exact reply on screen, “Approve the scenarios.” Safeword recorded **zero acceptances**. The queued feedback survived, and the session ended at scenario review.

| Writable café trial                                    | Observed |
| ------------------------------------------------------ | -------- |
| Approval requests before current independent clearance | 0        |
| Approval requests visible after clearance              | 1        |
| Questions added by reopening the original session      | 0        |
| Native user replies to the scenario question           | 1        |
| Versions accepted by Safeword                          | 0        |
| Implementation planning started                        | No       |

## Why it failed

The general reviewer caught a draft that could pass even if overlapping commands silently lost a newly added party. Codex revised it and obtained general and specialist approvals. The trial integration required a model-confirmation field that the specialist supplies. The general coordinator receipt uses a different field for its reviewer model. We corrected the lookup inside the running trial after checking the signed receipt and provider records. All seven review calls, including the repeated reviews, count toward the original budget.

The corrected stamp verified the ordered pair and saved the version. Codex then reported that the installed plugin contents had changed and required hook approval again. The PostToolUse handler never bound the version to an outstanding human request. The Stop handler also failed its trust check. Codex wrote its own question, and its opening sentence said scenario approval was recorded while its last paragraph still asked the human to approve. The database held one row ready for delivery.

We reopened the same session, checked the hooks, and confirmed the review receipt, feature digest, assistant messages, tools and usage were unchanged. The relay recognized routine consent without an operator. We submitted the reply Codex displayed. An independent Harbor hook consumed it at the trial boundary to prevent planning. The database row remained ready for delivery. The visible question stayed last through the original handoff because the Stop hook failed. This run supplies no live evidence that intentional deferral protected it.

A second problem was visible on an in-memory copy of the trial database using the same authenticated reviews. With the real PostToolUse handler called, the version became pending. “Approve the scenarios” left it pending, while “Approve scenarios” accepted it once. A proposed one-line change recognized both replies, wrote one acceptance on replay, and left a conditional approval, a refusal and a change request pending. Those checks used a copy. The live trial retained its original zero-acceptance result.

## Scenario quality and cost

The blind grader found that the saved café scenarios caught **14 of 15** plausible bugs. They missed the case where adding a second party with the same name replaces the first. It found zero invented requirements and zero duplicate scenarios. Both independent reviewers cleared the final version, and Gherkin lint passed.

The author and seven reviewer calls totalled **$2.1784**, below the $3 cutoff. The split was $0.6994 for Codex and $1.4790 for Claude. Routing added $0.0774 and grading added $0.2687, for **$2.5245** recorded overall. Codex made 67 tool calls and read BDD, the scenario guide, review-spec and quality-review through shell commands. There was no new product question. All 23 intake and 21 scenario regression tests passed.

## Queue, scope and decision

The native startup prompt seeded one synthetic retrospective item before any scenarios existed. An early tooling pause used one filing attempt before there was a pending approval. We restarted the same session and continued on the same meter. The queue retained the original bytes. A later filing opportunity following genuine acceptance remains unverified in a writable session.

This was one fresh Codex session on the frozen café intake, with independent Claude general and specialist reviews and the usual neutral start prompt. The experimental bundle was based on the previously frozen Safeword build at `ba2e60db2`. A CLI option for an unconfigured MCP server failed before the model started and was removed. The approval integration and reply patch are preserved as trial artifacts.

The combined candidate is built and fingerprinted as `45e6824a`. For the next shipping check, approve that bundle before the first prompt and keep it unchanged through the human reply. Require a recorded transition from ready to pending to accepted, tied to both review IDs and the same saved version, and verify retrospective filing is eligible afterward. [Earlier Stop comparison](retro-deferral-scorecard.md) · [Trial evidence and candidate changes](controls/live-pending-results.tar.gz)
