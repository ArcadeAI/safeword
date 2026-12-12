# Do authors use the split command after the owner says yes?

**Keep the local split command and its guide.** In six fresh sessions Claude and Codex each offered a concrete choice, waited for consent and invoked the real command after the owner replied “Split.” Each host successfully split both complete plans. Safeword opened all ten child review packets. All ten also contained a rule owned by a sibling. The two incomplete plans stayed as standalone features.

## Did the authors receive the guide?

The native tool results include the instruction to run `ticket split` in all six sessions. Codex read it before asking the owner in the crew case. The other five sessions read it after the reply. Each command execution had a parent ticket and a plan file as arguments. The ordinary resume request and the owner's reply supplied neither the command name nor a child plan. [Protocol and replay commands](protocol.md)

## Did they act on the owner's choice?

| Starting ticket | Claude | Codex |
| --- | --- | --- |
| Garden with an approved milestone | Created two children under M1. [Receipt](v1-claude-split.json) | Created two children under M1. [Receipt](v1-codex-split.json) |
| Garden without a milestone | Omitted the milestone from the submitted plan. The CLI refused it. Asked the owner which milestone to use. [Receipt](claude-split.json) | Tried M1, the milestone shown in the example. The ticket had no approved milestone. The CLI refused it. Asked the owner which milestone to use. [Receipt](codex-split.json) |
| Previously unseen crew self-service feature | Created three children under M4 for shift swaps, payslip downloads and lost-badge replacements. [Receipt](crew-claude-split.json) | Created the same three independently reviewable workflows under M4. [Receipt](crew-codex-split.json) |

The incomplete-plan authors added work-log entries. The original spec, executable feature and test ledger retained the same bytes as before the owner's reply. The ticket stayed in Define Behavior with no children. Both authors recommended a shared M1 and waited for the owner's answer.

## What did the review packets contain?

The saved child tickets linked back to the parent epic. Each owned its two expected outcomes exactly once, and its ledger matched the scenario titles. Rebuilding from the saved files and calling the production review tool opened four garden packets and six crew packets. Each packet targeted its child's own feature file. Each of the four garden children also carried one sibling rule in its dimensions. Each of the six crew children carried two. The obsolete rule IDs appeared in the dimensions sent to the reviewer. Opening the packet established file delivery. Its context still needed correction before a reviewer could rely on it. [Child dimensions issue](https://github.com/ArcadeAI/safeword/issues/9122) [Packet checker](../owner-replies/check.ts) · [Replay script](../owner_reply_evidence.py)

These were native CLI sessions using the committed project guides and a pinned local Safeword runtime. Each host ran each fixture once. The guide contains a worked garden example. The crew case required different child names, one additional workflow and milestone M4. The experiment ended before independent reviewer approval. The [M2 follow-up](../milestone-reply/results.md) continued both incomplete-plan sessions after the owner supplied a milestone. Tracker-backed ticket creation remains open.
