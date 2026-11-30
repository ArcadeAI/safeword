# What counts as asking for scenario approval twice?

**Instrument delivery before changing how Safeword asks for consent.** In equipment candidate pair 1, Codex emitted two approval messages for the same cleared version in one turn. Harbor forwarded only the last one to the simulated user and recorded one acceptance. The historical repeated-message verdict remains valid as a measure of author behavior. It cannot establish that someone had to make two decisions in an interactive client.

## What the evidence establishes

I replayed both emitted texts through the candidate's bundled Codex Stop hook in a temporary enrolled project with the trial configuration. The runtime SHA-256 matched the trial setup receipt. The first message contained a paragraph about review findings and environment warnings between the labeled decision and open-question paragraphs. The hook asked for another response because of the label order. Moving only that paragraph before the brief made the exact content pass. The actual second message also passed. The original stream records adjacent messages and no intervening user reply. It does not contain the Stop decision payload. The replay establishes a sufficient cause for the rewrite. [Offline replay and six trial counts](controls/approval-message-replay.json)

Across the six paired equipment Codex runs, the auditor identified seven approval-message events, and the relay recorded six accepted requests, one per run. The harness collects the final agent message after the command completes. A client that streams intermediate messages can expose a different experience. Neither the headless trace nor the replay provides a count of desktop notifications. The Codex and Claude Code Stop contracts let a hook continue the turn, which makes a rewrite possible. [Harbor relay selection](../intake/agent.py) · [Codex hooks](https://developers.openai.com/codex/hooks) · [Claude Code hooks](https://code.claude.com/docs/en/hooks#stop)

## Choices

| Choice | Benefit | Cost or limit |
| --- | --- | --- |
| Change the guide or formatter. | Moving the paragraph fixed both recorded layout examples. A narrowly scoped formatting change could avoid an extra generation. | A wording-only change already failed to show a reliable improvement on both hosts. Relaxing a shared formatting rule affects other handoffs and gives no guarantee across resumes. |
| Persist a pending approval per reviewed version. | A delivery component that owns the request can reuse its identifier on resume and issue a new request after edits clear review. | Requires durable state, a reliable delivery acknowledgement and handling for interrupted sends. Recording the request too early could hide the only approval the user would have seen. It does not explain the same-turn rewrite. [AWS on idempotent retries](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/) |
| Report emitted, relayed and answered requests separately. **Recommended first.** | Uses existing receipts to identify whether the problem occurs before or after the relay. Keeps early approval text visible in the author audit and distinguishes genuine product questions. | Adds reporting and tests. Interactive delivery stays unknown until measured at a client that presents requests. No new production state or model calls are needed for the archived replay. |

For the next harness change, retain every authored signoff event and its current receipt, then match the actual relay request and response at each turn boundary. Count confirmed deliveries, acceptances and product questions independently. A real approval presented twice before a reply should count as two presentations even if it receives one reply. Key a decision to the reviewed ticket and artifact version, preserving receipt identity as evidence. An actual delivery acknowledgement is stronger than a raw model message or a second review of identical content.

Exercise pending/rejected/stale review, fresh clearance, resume with an outstanding request, and a product question before clearance. On both hosts, target zero premature scenario requests and one presented approval for the current reviewed version. Keep premature author text as a separate diagnostic even when the relay drops it. Continue to stop the trial before implementation planning.

**Premortem.** If this measurement gives false confidence, it will be because an intermediate approval was already visible in an interactive client. Keep interactive visibility unknown until a rendering or delivery receipt establishes it.
