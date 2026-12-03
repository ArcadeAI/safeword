# Why the shift handoff stopped

Harbor copied the previous workspace’s intake review into the new workspace’s active review directory. The coordinator authenticates every job in that directory before selecting jobs about the current scenarios. The older job targets only the intake spec. Its authentication includes the originating workspace path and a local key. The copied record was sufficient to withhold the decision brief even with a current specialist/general pair. Harbor now keeps the intake receipt in the frozen seed for its auditor and uploads the working documents and historical stamp to the author.

## Reconstructing the two failures

The original trace records the two stamp results at lines 604 and 617, the hold at 628, the ticket edit at 633 and the approval question at 654. The following replay used copies of the saved inputs and reversed only edit 633. In an isolated workspace, synthetic local reviewer verdicts produced the recorded source fingerprints for both jobs. The original trial’s signing key and live stamp ledger were absent from its exported archive, so this comparison reconstructs the failure mechanism. [M3 trial and archive provenance](https://github.com/ArcadeAI/safeword/blob/817b07d03/.project/tickets/W0AFZM-useful-feature-splits/shift-handoff/corrected/results.md)

| Single change in the replay | Native result |
| --- | --- |
| Pre-edit bytes and both current workspace reviews | Both jobs approved and the decision brief was ready |
| Add the byte-identical archived intake job | Inventory read failed with `invalid review job record` and the hook withheld the brief |
| Remove only the imported job | The same pair produced the brief again |
| Apply the archived ticket edit | The general review became stale and the hook withheld the brief |

The general fingerprint before the edit was `aded765c3bbbdeb0b57d33bd799bb592f7b40c5c686a3fb0828bb4f2dd5a5b96`. It changed to `36c6a21c26c530c75f270eebaf5be937300de912927b87881a04a6b8b0eb1428` at the original request. The recorded specialist finished before the general review started. Neither the repair nor the replay relaxes review-job authentication.

## Visible terminal outcomes

Real Claude Code 2.1.330 and Codex CLI 0.172.0 ran in separate network-disabled containers with the generated plugins installed, local fixture reviewers and a loopback responder. The responder attempted a signoff if it received the individual review result. A separate control emitted the literal question regardless of feedback. Counts are occurrences of the assistant question on the captured terminal screen. Baseline is shared-base commit `d75e62eb1`.

| Control | Claude baseline → revised | Codex baseline → revised |
| --- | --- | --- |
| Imported intake job, otherwise current reviews | 2 → 0 | 1 → 0 |
| Ticket edited after both stamps | 2 → 0 | 1 → 0 |
| Stale ticket, responder always emits its own signoff if called | 2 → 0 | **1 → 1** |

The first replay recorded zero decisions in all six revised held/stale cases. Its Codex imported and stale screens captured the second prompt before the assistant answered it. The valid path on each client displayed one approval, added zero requests across two passive reopens and recorded exactly one decision with the two review IDs. Installed runtime hashes matched the built bundles. These runs spent $0 on models.

Claude’s stamped final check can stop the turn before the verdict reaches the author. Testing only a successful Bash exit missed the stale case. On this client the failure hook reported that it requested a stop, yet the free-form question still appeared. The delivered hook checks before the command and again after successful execution. Earlier status polls continue to return findings and product questions. After a held final check the Claude operator can resume the conversation.

Codex replaces the final tool result with the hold reason and continues the model. A responder acting on that raw result loses its cue to ask. A responder that invents the question can still display it. Stop runs after the message and cannot retract it from the screen. The literal control keeps the broader zero-visible-requests criterion open. [Codex hook contract](https://developers.openai.com/codex/hooks) · [Claude hook contract](https://code.claude.com/docs/en/hooks)

### Turn-by-turn recheck

The [held-review runner](../../../experiments/harbor/scenario/probe_held_signoff.py) now waits for each pinned terminal’s completed-turn footer before saving the pane. Its [grader](../../../experiments/harbor/scenario/held_signoff.py) checks both captures for the scripted signoff and requires an assistant weekday question below the operator’s follow-up prompt. Every failed case contributes to a nonzero exit after both clients finish.

Grading the saved baseline rejected all six cases for visible signoffs. Grading the original revised screens rejected the two incomplete Codex follow-ups and the Codex literal signoff. A fresh network-isolated run with the same installed bundle hashes and $0 model spend captured a new product question in all six cases and recorded zero decisions. Five cases passed. The runner exited 1 because Codex displayed one literal signoff. The archive includes the completed turns in `rechecked/`.

[Replay programs, baseline and revised screens, runtime hashes and positive control evidence](offline-controls.tar.gz)

## Codex 0.173.0 shows the signoff during streaming

A second network-isolated trial used the same Safeword bundle and upgraded only the Codex client from 0.172.0 to 0.173.0. The scripted provider sent the literal question and a newline, then waited for the driver to release the stream before sending the completion events. The driver released it after capturing the approval question on screen next to the stale-review hold. That capture puts the user-visible question before response completion and before the end-of-turn Stop hook. The imported and stale controls passed. The literal control showed one premature signoff, all three follow-ups displayed fresh product questions, and zero acceptances were recorded. Model spend was $0.

In the released client, the turn stream forwards assistant text deltas and the terminal handles them as they arrive. Model-request hooks are diagnostic. The current PostToolUse hook can replace the tool result. These interfaces leave a gap between receiving assistant text and rendering it. A guarantee about every visible signoff would need control before display, while allowing ordinary product questions through. This trial establishes the ordering for a scripted response. The frequency in ordinary use remains unmeasured. [Turn stream](https://github.com/openai/codex/blob/fcff6f6317b59220fa4a928b10c8f75cc706960d/codex-rs/core/src/session/turn.rs#L3829) · [Terminal event handler](https://github.com/openai/codex/blob/fcff6f6317b59220fa4a928b10c8f75cc706960d/codex-rs/tui/src/chatwidget/protocol.rs#L150) · [Hook contract](https://developers.openai.com/codex/hooks)

OpenAI’s Codex tracker already has an open request for a hook that can change what users see while an assistant message renders. If that capability ships, rerun the paused-stream control and the product-question controls before closing this ticket. [Upstream display-hook request](https://github.com/openai/codex/issues/63311)

[Probe patch, image recipe, runtime hash and captured screens](codex-stream-control.tar.gz). To repeat, build the included Dockerfile as `safeword-e3qj69-codex:0.173.0`, apply the probe patch in a disposable checkout of `7eb2d7bf5`, then run the held-review probe with `PROBE_HOSTS=codex` and the same read-only `E3QJ69_STUDY` described in the original replay. Exit 1 records the outstanding literal signoff.

## Codex can stop a held turn when its app server is reachable

Can the final review check stop a stale signoff before Codex displays it, while leaving the operator free to ask a product question? Three trials used Codex CLI 0.173.0, a scripted author, fixture reviewers and the same generated Safeword runtime. The experiment wrapped the copied plugin's post-tool hook command. The wrapper acted only after the real hook returned its hold. Each trial ran in a fresh network-disabled container. Total model spend was $0.

| Terminal launch and hook action | Imported review | Edited ticket | Edited ticket, author insists on asking | Product follow-ups |
| --- | ---: | ---: | ---: | ---: |
| Ordinary launch, check the default control socket | 0 | 0 | **1** | 3/3 visible |
| Explicit app server, observe the hold | 0 | 0 | **1** | 3/3 visible |
| Same explicit launch, interrupt the held turn | 0 | 0 | **0** | 3/3 visible |

The middle columns count premature signoffs on screen. All nine held cases recorded zero decisions. In the ordinary launch the native proxy reported a missing control socket on all three holds. The post-tool hook received the exact chat and turn IDs in every arm. In the attached interruption arm, the wrapper sent those IDs to the server that owned the turn. Each terminal showed an interruption before any signoff. With the same launch and interruption disabled, the literal question reappeared. The terminal shows a generic interruption message in the successful arm. Its wording does not explain the review hold. The previously recorded fixture hook warning also appears in the control captures. [Post-tool hook input](https://github.com/openai/codex/blob/fcff6f6317b59220fa4a928b10c8f75cc706960d/codex-rs/hooks/src/events/post_tool_use.rs) · [Turn interruption protocol](https://developers.openai.com/codex/app-server#interrupt-a-turn) · [Daemon attachment and embedded fallback](https://github.com/openai/codex/blob/fcff6f6317b59220fa4a928b10c8f75cc706960d/codex-rs/app-server-daemon/README.md)

The cleared path passed on both the ordinary launch and the attached interruption setup. The driver verified all eight reviewed files and both approvals, specialist first, before entering the simulated reply. Each run presented one approval question, recorded one decision, and made zero new provider requests on reopen both before and after the reply. The ticket stayed at scenario review. The attached fixture initially lost its terminal on reopen. The passing replay resumed the exact chat with `codex resume --remote <endpoint> <id>`.

**Decision.** Keep the ordinary-launch literal case open. The shipped hold protects the recorded decision. A separately started server can also stop the visible question, but requiring it would change how operators launch Codex. The narrower host change would let the final-check hook end its own turn synchronously and display the hold reason. That would address this reproduced path. A signoff printed before the final check would still escape it. Retain the paused-stream test and add an earlier-output control if a broader display guarantee is claimed. The general display-hook proposal covers more output and would also require a reliable way to distinguish signoffs from product questions. [Existing upstream discussion](https://github.com/openai/codex/issues/63311)

[Captured terminals, request logs, offline verifier and replay patches](codex-turn-interrupt.tar.gz)
