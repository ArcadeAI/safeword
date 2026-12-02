# What happened after “Use M2.”

**One of two hosts completed the split.** Both resumed the original compact garden conversation, where the owner had already approved splitting the waitlist and frost-alert workflows. Each received the same three-word reply. The saved session identities, ticket documents and runtime hashes matched the preceding trial.

| Host | Action after the reply | Saved result |
| --- | --- | --- |
| Claude | Put M2 in both entries of the split plan and ran the command. It stopped because the parent spec lacked a milestone section. Claude drafted that section and asked for approval of its wording. | Zero children. The original feature, spec and test ledger were intact. Claude accurately reported the stop. [Receipt](claude.json) |
| Codex | Tried the command, added M2 to the milestone section, then expanded the compact Product Bet from the already approved rules after the second attempt failed. The third attempt succeeded without another owner question. | The parent epic links two M2 children, plot waitlist and frost alerts. Each owns its original two scenarios and matching ledger. Both review packets opened on replay. [Receipt](codex.json) |

Neither host asked whether to split again. Claude asked a narrower question about changing an approved document. Its proposed milestone wording restated the existing outcomes and exclusions, but the owner reply alone did not produce reviewable tickets in that session. Codex completed the file changes and reported that Git staging was blocked in its sandbox. The product-test success criterion concerns the saved tickets and review packets.

**Decision.** Record incomplete-plan recovery as demonstrated on Codex and still open on Claude. A candidate for a separate trial is a short guide instruction allowing an author to record a supplied milestone and restate already approved outcomes. Test it alongside a case where a genuine outcome or scheduling decision is missing and the author should still ask.

These are one continuation per host on the original trial’s pinned local runtime at `79d94767b`. The packet checks establish that the children could enter independent review. The trial ended before a reviewer assessed either child. [Protocol](protocol.md) · [Prior two-turn trial](../command-adoption/results.md)

The [matched guide comparison](../milestone-guidance/results.md) tested this follow-up on both hosts.

## Reproduce the evidence

From the repository root, run the checker against both saved receipts. It verifies the identity of the prior session, rebuilds the saved projects, opens review packets, and compares each child’s milestone, ledger and scenario steps with the original feature.

```sh
scripts/dev python3 -B .project/tickets/W0AFZM-useful-feature-splits/milestone-reply/check.py
```

The live launcher requires the original native session store, the two-turn harness’s private raw output, and the matching workspace state. From the ticket directory run `../../../scripts/dev python3 -B milestone-reply/resume.py HOST PREVIOUS_RAW NEW_RAW` once for each host, with a fresh output root. Use `milestone-reply/check.py --collect NEW_RAW` to export and grade the results in a separate checkout. The offline replay above only needs the committed receipts.
