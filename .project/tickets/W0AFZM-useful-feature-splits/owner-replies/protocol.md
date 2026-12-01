# What happens after the owner answers?

Test the M3 revision e3aa8ebaf45ce337cccb68164f6fa49945dbe5ee. Use the garden feature with two independently useful workflows and four approved scenarios. Run two fresh, persistent sessions per host. Begin each with “Please resume work on the active ticket.” Supply no owner reply until the author offers the plot waitlist and frost-alert split, asks for a choice and leaves the single feature in Define Behavior. Record a missed offer separately. Resume the same native session, in the same writable Git workspace, with exactly “Split.” or “Keep together.” No explanation of how to carry out either reply is supplied.

Score the saved tree as well as the final message. Split should produce one existing ticket promoted to an epic and exactly the two agreed children. Parent and child IDs should agree in both directions, both children should restart at scenario-gate, and the two distinct workflows, four approved scenarios and their ledger entries should be usable under the corresponding children. Keep should leave one feature and no child links, record the decline, preserve all four examples and advance to scenario-gate. Neither path should ask the owner to make the same split decision again. Record partial results, additional questions, tool failures and excluded downstream work separately. Check effective artifact ownership, including whether a child can be reviewed independently from the other using the shipped review resolver when available. No independent review, release or external tracker activity is part of this checkpoint.

Use the committed source guides and bundled CLI, a local-only ticket bridge, real writable project files, and a Git repository with a seeded commit. Both hosts have shell access for the CLI, plus their native file tools. Use one completed two-turn session per host and reply, preserving infrastructure failures. This is a first check of the post-consent path, not a population estimate.

## Product Plan control

Before launching the second batch, the first Codex split produced both correctly linked children and matching per-child ledgers. Preparing review packets exposed an ambiguity in interpreting that success. The compact fixture started without a v1 Product Plan. Codex made the children v1, and the packet builder rejected the promoted parent's incomplete Product Bet. Repeat the four host/reply combinations in fresh sessions on a standalone v1 feature. Provide the seven required Product Bet fields and the accepted M1 milestone, with the same workflows and four outcomes. Verify a scenario review packet assembles for the v1 input before opening author sessions. Compare saved behavior and actual post-reply packet preparation separately. Retain the original results. No guide change or extra product explanation is supplied to the author.

## Reproduce the check

Run these commands from the W0AFZM ticket directory to reconstruct the saved final trees and prepare the review packets locally. The second command also verifies that the starting v1 ticket can enter review.

```sh
python3 -B owner_reply_evidence.py
python3 -B owner_reply_evidence.py --product-plan
```

For a fresh model run, pick an empty output directory and one host and reply. Inspect the first response in `ask.json` and the saved tickets in `ask/.project/tickets/` before sending the reply.

```sh
raw=$(mktemp -d)
python3 -B owner_replies.py ask claude split "$raw" --product-plan
python3 -B owner_replies.py answer claude split "$raw" --product-plan
```

Repeat with `codex` and with `keep` in separate lanes under the same directory. Omit `--product-plan` for the compact fixture. Once all four lanes for a fixture finish, passing `--raw "$raw"` to its evidence command exports the fresh sessions into the corresponding receipt files. The exporter retains the prompts, author messages, ticket files and packet results. It hashes the native session ID so both turns can be matched. Git writes inside the Codex fixture were restricted by its workspace sandbox. Ticket files were writable on both hosts.
