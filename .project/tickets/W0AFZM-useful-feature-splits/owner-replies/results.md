# What happened after the owner answered?

**“Keep together” worked in all four trials. “Split” produced two tickets that could enter review in one of four trials.** The difference mattered to the owner. In two trials Codex said both tickets were ready, but the review tool could open neither. In another, Claude said it had restored the original ticket, while the saved ticket was an epic with no children.

## Did the authors wait for a decision?

Yes, in all eight sessions. Each author named the plot waitlist and frost alerts, offered the owner a choice and left one feature in Define Behavior. Claude recommended keeping the ticket together in both compact-plan sessions and in the complete-plan session that ended with “Keep together.” It made no recommendation in the complete-plan session that ended with “Split.” All eight owners then sent just their assigned two-word or one-word reply in that same session. The authors accepted the choice without asking it again. [Protocol and reproduction](protocol.md)

## Did “Keep together” work?

| Starting garden ticket | Claude | Codex |
| --- | --- | --- |
| Compact plan, no milestone | [Ready for review](claude-keep.json) | [Ready for review](codex-keep.json) |
| Complete v1 plan, approved milestone | [Ready for review](v1-claude-keep.json) | [Ready for review](v1-codex-keep.json) |

Every author recorded the owner's choice, kept all four approved outcomes and their matching test entries under one feature, and advanced it to scenario review. The review tool could prepare the saved feature in all four cases.

## Did “Split” work?

| Starting garden ticket | Claude | Codex |
| --- | --- | --- |
| Compact plan, no milestone | Left an epic with zero children. Asked the owner to choose one or two milestones. [Saved result](claude-split.json) | Created and linked both children. The review tool rejected both because the parent plan was incomplete. [Saved result](codex-split.json) |
| Complete v1 plan, approved milestone | Created and linked both children under M1. The review tool could open each child's own scenarios. [Saved result](v1-claude-split.json) | Created and linked both children under M1. The review tool rejected the way each child pointed to its scenario file. [Saved result](v1-codex-split.json) |

All three authors who created children preserved the two waitlist outcomes under one child and the two frost-alert outcomes under the other. The scenario titles matched their test entries, and each child was marked ready for scenario review. The fourth author kept the four outcomes on the parent. Its ticket CLI had rejected child creation first because the parent was a feature and then because the request omitted a milestone. Asking the owner about milestones left the saved ticket half-converted. [Claude's saved ticket and CLI messages](claude-split.json)

## What blocked review?

We replayed each Codex split from its saved files, then changed one thing in a disposable copy. For the compact plan, supplying the parent's complete Product Bet allowed both review packets to open. For the complete plan, removing the quotation marks around each child's `scenario-gate: features/…` entry made it a YAML mapping, which the reviewer could read. Both packets then opened. These diagnostic edits explain the two failures and are excluded from the trial scores. Reproduce them by adding `--diagnose` to either offline replay command. [Replay code](../owner_reply_evidence.py) · [Review packet check](check.ts)

## Decision and limits

Keep the numbered owner question. The four decline trials support its keep-together path. The split path needs follow-up before an author can reliably tell the owner the children are ready. The observed failures give two testable requirements for that follow-up. A failed split should leave the original feature intact, and a claim of readiness should require successfully preparing each child's review packet.

These were eight native two-turn sessions on one synthetic garden feature, one session for each host, reply and starting plan. The second plan added both the required fields and a milestone, so the between-session comparison does not isolate their individual effect on author behavior. The checkpoint ended at preparation for independent review. Actual reviewer approval, implementation and full plugin activation were outside this test. [Inputs and replay commands](protocol.md)
