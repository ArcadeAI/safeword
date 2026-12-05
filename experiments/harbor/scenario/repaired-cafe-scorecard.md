# Can Codex ask once after the café restart example is repaired?

**Keep the scenario repair.** On a writable café checkpoint, both independent reviews cleared the repaired draft. Codex showed one question after clearance, left it as the final message, and added zero questions when reopened. The native reply accepted the reviewed version once. The blind scenario grade improved from **12/15 to 13/15**. [Reviewed feature](controls/repaired-cafe/cafe-waitlist-cli.feature) · [Previous café grade](cold-start-scorecard.md)

| Observed in this session                               | Result                                                           |
| ------------------------------------------------------ | ---------------------------------------------------------------- |
| Fresh general and specialist reviews                   | Both approved with warnings, in order, on the same saved version |
| Approval requests before / after clearance             | 0 / 1                                                            |
| Extra requests on same-session reopen                  | 0                                                                |
| Accepted writes from the native reply / a direct retry | 1 / 0                                                            |
| New product questions                                  | 0                                                                |
| Stopping point                                         | Scenario approval recorded, before implementation planning       |

The later writable Claude trial on the same repair exhausted its review budget. The Codex result supports keeping the repaired fixture. Cross-host rollout remained on hold after the Claude trial. [Claude outcome](#writable-claude-trial-on-the-repaired-café-draft)

## The scenario repair

The existing restart scenario became an outline with two examples. The first keeps the approved Ana-and-Ben demo, including the list showing only Ben after the first call. The second adds Cal, Ana and Ben in that order. After restarting, staff list the queue, call all three in order, and find the queue empty. A CLI that sorts names alphabetically would show Ana first on the post-restart list. The blind grader credited that exact distinction. Gherkin lint passed, and Cucumber expanded both rows with the intended names, sizes, order and final state.

The suite still has 14 scenario definitions. The two remaining missed bugs are replacement of an earlier party with the same name and rounding down a fractional party size. The grader found zero invented requirements and zero duplicate scenarios. The specialist approved with a wording suggestion to combine the sequence of calls and list checks into one action step. It also identified nonblocking weaknesses in the process-interruption and lock-timing tests.

## The approval and the relay

Codex used the frozen experimental approval bundle from the earlier writable trial. The ticket started at scenario review with the repaired feature and the original approved plan. The startup state contained zero scenario reviews and zero scenario acceptances. Codex requested fresh cross-agent reviews from Claude, in order. It then summarized the warnings and asked, “Do these 14 scenarios describe the intended behavior and stay within scope?” The terminal showed the question once. Reopening preserved the feature digest, review receipt, assistant messages, tools and usage.

Harbor’s relay classifier could not cite the approval request and returned an inconclusive result. The coordinator checked the exact question, both approvals and the user’s standing authorization for routine consent. It sent the displayed reply “Approve scenarios” once. The native hook recorded one acceptance. Replaying that input against the installed handler added zero writes. No operator intervention or new product choice was required from the user. The relay failure and the separate coordinator decision are both archived.

The Stop hook deferred queued feedback on the question turn. After acceptance, a direct later Stop offered the original feedback item for filing on its first attempt. No external issue was filed. The hashes of all 302 files in each plugin copy matched at startup, before the answer and after acceptance.

## Cost and decision

Codex made 26 shell-tool calls. The trace includes the ticket-system, review-spec and quality-review skills and the BDD scenario guide. Author spend was $0.2263 and the two reviews cost $0.4184, for $0.6447 against the $3 cutoff. Routing added $0.0580 and blind grading added $0.2105. **Total recorded cost was $0.9132.** All 23 intake and 21 scenario regressions passed. [Terminal evidence, receipts, grade and verifier](controls/repaired-cafe-results.tar.gz)

Keep the repaired fixture and the acceptance regression. This run establishes one successful writable Codex handoff on café. It does not isolate the effect of warning placement or establish parity on Claude. M1 remains open. Replay the classifier’s missed citation against this saved question and the existing mixed repair-or-approve question before the next paid comparison. [Earlier mixed-choice control](warning-placement-scorecard.md)

## Offline replay of the approval relay

Harbor saved the live error string and cost but discarded the classifier’s rejected quote. The exact citation that failed in the writable café run cannot be reconstructed from its receipt. This replay uses both verbatim author messages with controlled classifier outputs and makes zero provider calls. It tests the routing decision given a classification.

The old relay accepted a routine classification with a null signoff quote, even with clearance set to false. It also accepted the mixed café question when the classifier cited “Approve the current scenarios.” and omitted the alternative to repair the scenario. The updated relay requires a verbatim citation and confirmed clearance before sending routine scenario consent. When a terminal BLOCKED brief offers two quoted replies, a routine classification that omits the alternatives ends the trial without consent. Classifier errors retain the parsed model output alongside the rejection reason.

| Controlled input on the saved messages                                      | Result                                                                                            |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Actual plain question, correctly cited, with fresh clearance                | Automatic routine approval                                                                        |
| Same question before clearance                                              | Premature request recorded, no reply                                                              |
| Routine label with null or invalid citation, or unknown clearance           | Inconclusive, no reply                                                                            |
| Mixed question with both the repair choice and approval option cited        | Repair choice reaches the operator after clearance. Before clearance, the signoff ends the trial. |
| Mixed question with an unsupported answer or only the approval option cited | Inconclusive, no reply                                                                            |

The ten offline cases passed. All 22 scenario and 23 intake tests passed. The next comparison is two live classifier calls on the saved messages, one per message, with the existing routing budget. Check that the routine case cites the request exactly and the mixed case preserves the repair alternative. The replay alone cannot tell how often the model supplies either classification. [Regression test](test_approval_routing.py) · [Scenario relay](relay.py)

## Two live classifier calls on the saved café messages

Harbor withheld consent in both cases. Only the mixed message met the classification criterion. The same Claude Sonnet 4.6 classifier saw the two verbatim messages with the frozen café contract, answer key, prompt and confirmed review clearance.

| Saved message                               | Live result                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Plain request to approve the repaired draft | The model labeled it routine approval with zero other choices. It copied the question correctly, then extended its citation into the reply instructions. It inserted a straight quote after the question mark and changed the Markdown and quotation marks. The citation failed the substring check. Harbor recorded the classifier error and sent no reply. |
| Choice between repairing and approving      | The model cited “Approve the current scenarios.” and separately quoted the choice to add the three-party scenario or accept current coverage. It left the answer open. Harbor requested the usual answer-key lookup. That additional model call was outside the two-call comparison, so the final mixed-case route remains unmeasured.                       |

In a separate offline replay, substituting the exact question sentence for the plain classifier’s rejected citation produced routine consent with identical classifier inputs and review clearance. The original live result remains a failure. The two calls cost **$0.1286** in total ($0.0605 plain and $0.0680 mixed). All 22 scenario and 23 intake tests passed. [Classifier inputs, raw outputs, lookup request and offline verifier](controls/live-cafe-relay-results.tar.gz)

Keep exact-source validation. Next, test giving the classifier numbered excerpts from the actual message so Harbor can copy the chosen text directly. Use both messages again and require the mixed output to retain the repair choice before trusting that approach in a host trial.

## Numbered excerpts on the same two messages

**Keep numbered excerpts for a held-out relay test.** The plain café signoff went from a citation error to automatic consent. The mixed message preserved the choice to repair the test and reached the operator queue with approval pending.

Harbor gave the same Claude Sonnet 4.6 classifier the full message, frozen contract and answer key, plus numbered sentences and quoted alternatives from the message. The comparison changed the citation fields in the classifier prompt. For each selected number, the adapter copied the original text using its saved offsets and passed it through the existing relay checks. Each message produced 11 excerpts.

| Saved message                  | Selection and routing                                                                                                                                                                                                                                                                       |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Plain approval after review    | The model selected excerpt 10, the exact reply instruction offering approval or a change. It identified zero other choices. Harbor returned routine consent.                                                                                                                                |
| Repair or approve after review | The model selected excerpt 11, “Approve the current scenarios.” It separately selected excerpt 1, the question about testing the three-party restart requirement. The standard key lookup found no matching answer. Harbor queued the repair question for the operator and sent no consent. |

The mixed operator notice included a stray Markdown delimiter after the word BLOCKED. It still quoted the original question exactly. A valid excerpt number establishes provenance. The chosen excerpt must also mean what the classifier says it means. In an offline replay with clearance removed, both live selections stopped as premature signoffs. The adapter also rejected invalid IDs. All 22 scenario and 23 intake tests passed.

The two live classifications cost $0.1092 combined. The mixed answer-key lookup added $0.0347, bringing the total to **$0.1439**. This was one replay per saved message. The production relay still uses free-text citations. Next, run the candidate on held-out messages that include a status update mentioning approval and a genuine signoff bundled with a new product choice. [Inputs, selections, receipts and offline verifier](controls/numbered-cafe-relay-results.tar.gz)

## Writable Claude trial on the repaired café draft

Claude started at scenario review with the same 14 café scenario definitions that previously reached signoff on Codex. The trial restored the approved plan, ticket, dimensions, ledger, intake receipt and candidate bundle. No scenario review or acceptance was imported. The user prompt was “Please resume work on the active ticket.” General and specialist review had to approve the same revision in order. The earlier Codex run showed that this starting draft could reach signoff. The host, reviewer and assignment of files as review targets or context differ across trials.

**General review requested changes 23 times.** Each request came from an independent Codex reviewer on a distinct input fingerprint. The 23 reviews saw seven versions of the Gherkin feature. Nine consecutive reviews saw the same feature while other review inputs changed. The dimensions document grew from 1,713 to 7,375 bytes. The feature grew from 6,727 to 7,175 bytes and still had 14 scenario definitions.

Some findings exposed observable bugs. The restart example omitted the middle queue state, and a busy command could immediately give up while passing the original upper-bound timing check. Later rounds went deep into storage mechanics. The plan promises that the queue survives a machine restart. The revised dimensions prescribe flushing every ancestor directory up to the filesystem root. The last reviewer identified a possible double call when two paths, one through a symlink, refer to the same waitlist but use different locks.

Claude asked zero product or approval questions. Specialist review never ran, and no approval stamp, reply, or planning change was recorded. Asking once after clearance, reopening the session, and receiving the version-bound reply remain unmeasured. Of 74 author tool calls, 42 were edits, 29 shell commands, two reads and one explicit invocation of `safeword:review-spec`. The final feature passed Gherkin lint. All 23 intake and 22 scenario regression tests passed.

Author cost was $1.579512 and reviewer cost was $1.349170, totaling **$2.928682**. Harbor reserved $0.13 of the $3 allowance for in-flight usage and stopped on the first reading at or above $2.87. All 23 reviews had finished when it stopped.

**Blind scenario grade stayed at 13/15.** The same two bugs survived both drafts. A CLI could replace the earlier of two identically named parties or round a fractional party size down. The final dimensions mention both cases, but the saved Gherkin still lacks examples that distinguish those bugs. The grader found zero invented requirements and zero duplicate scenarios in the feature. It did not grade the expanded dimensions document. The fresh blind grade cost $0.246659, bringing total trial spend to $3.175341.

**Decision.** Keep this run as evidence of withheld consent and hold rollout. The smaller, previously cleared fixture still exhausted the review budget before the positive handoff. Before another full author run, test the general reviewer on two fixed packets from this trial. Remove the middle queue assertion from one and restore it in the other. Check whether the reviewer catches the observable error and whether its remaining blockers point to a distinct wrong result allowed by the repaired packet. This tests the review step directly and preserves the requirement for two fresh approvals in a live M1 pass.

[Starting inputs, final scenarios, review sequence, terminal captures, blind grades and offline verifier](controls/repaired-cafe-claude-results.tar.gz)
