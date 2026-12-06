# Reviewing one implementation portion

This first delivery covers dispatch and receipt reuse for the paths that preview can represent. Archive-member capture, final feature verification and the live M3 run are separate obligations. An open inventory can contain useful current approvals.

From the target checkout, use the coverage branch's built Safeword CLI for all three operations. Pass the same ticket and supporting context to preview and run. Preview and status do not launch a reviewer.

1. Run `safeword review coverage preview --ticket <ticket> --json`. Read `data.required`, `unsupported`, `identity` and the paths under each `portions[].selector`.
2. For one selected portion, run `safeword review coverage run --ticket <ticket> --preview <identity> --portion <selector> --json`. Keep the coordinator's review ID. If pending, collect `safeword review status <review-id> --json` until terminal. Every new portion dispatch can consume the configured review budget.
3. Run `safeword review coverage status --ticket <ticket> --json`. Check credited review IDs, held paths and unsupported inputs. A changes-requested result stays open alongside a separate approval. Rerun preview after edits. Add `--follow-up <rejected-review-id>` to run when the selected portion includes a subject from that rejection.

The 65-file fixture uses an isolated scripted reviewer and the real coordinator, CLI and stamp writer. It checks that the 65th path is named on a partial stamp and both independent job IDs appear on the completed stamp. Its recovery case exercises an unresolved rejection, a second approval, a linked review after adding a file, and an edit after approval. These are deterministic behavior checks. Actual reviewer availability and the outcome on M3 require the maintainer's live run.
