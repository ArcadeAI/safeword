# Reviewing one implementation portion

An open inventory can contain current approvals. The coordinator returns credit for the paths whose present contents match an eligible review. The M3 maintainer owns the live submissions.

From the target checkout, use the coverage branch's built Safeword CLI for all three operations. Pass the same ticket and supporting context to preview and run. Preview and status do not launch a reviewer.

1. Run `safeword review coverage preview --ticket <ticket> --json`. Read `data.required`, `unsupported`, `identity` and the paths under each `portions[].selector`.
2. For one selected portion, run `safeword review coverage run --ticket <ticket> --preview <identity> --portion <selector> --json`. Keep the coordinator's review ID. If pending, collect `safeword review status <review-id> --json` until terminal. Every new portion dispatch can consume the configured review budget.
3. Run `safeword review coverage status --ticket <ticket> --json`. Check credited review IDs, held paths and unsupported inputs. After fixing a rejection, pass `--follow-up <rejected-review-id>` to both preview and run. Use the identity and selectors from that follow-up preview. Every portion includes the original findings. Check status after each approval.

The ordinary dispatch was independently approved in `c4ecfd97-d00a-48d3-bbbc-b6e4e5e4a1c8` at `0b690ec95`. Archive support was approved in `b914c316-9227-4814-9b06-eace79ee22da` at `433f05890`. Feedback-aware partitioning was approved in `5c9c7e96-b659-4cbe-87e3-c19496511087`; the runtime shipped at `59c15bcd5`. Its regression test additionally checks the remaining paths after each approval.

The M3 read-only preview found 23 portions covering 267 paths, including all 18 archives. For the real 46-file rejection `c9b56247-1a4c-47f5-af9b-86ea16a82b52`, the follow-up preview produced 38-file and eight-file portions. These counts describe packet preparation. Use coordinator status for actual review outcomes.

For an unchanged archive, a linked follow-up selects the records in the rejected portion. Review `84aa3e3c-10c6-4046-8e24-4c8e96b1c78c` approved this change. The M3 preview for `b67cb0bd-cb6a-4fab-a3ca-0ecd3d3ea943` matched the original 64 records in order. Adding a supporting file reserves one slot in each packet. Changing the archive bytes invalidates its member approvals because every record identifies the complete archive.

## Retry only two changed scorecards

After M3 commit `b43b99b1e`, the two changed ordinary files can be submitted together. From the target checkout, set `cli` to the reviewed executable and run both commands with the qualified Python directory on the command's PATH. Preserve the same `--only` list for the submission. Preview and status leave the reviewer idle.

```sh
first=experiments/harbor/scenario/gate-procedure-split-scorecard.md
second=experiments/harbor/scenario/guidance-section-scorecard.md
bun "$cli" review coverage preview --ticket NC3PZV --only "$first" "$second" --json
bun "$cli" review coverage run --ticket NC3PZV --preview "$identity" --portion "$selector" --only "$first" "$second" --json
bun "$cli" review coverage status --ticket NC3PZV --json
```

Use the identity and selector from that two-path preview. The final status checks all required paths and retains current approvals for the other files.

The 65-file fixture uses an isolated scripted reviewer and the real coordinator, CLI and stamp writer. It checks that the 65th path is named on a partial stamp and both independent job IDs appear on the completed stamp. Its recovery case exercises an unresolved rejection, a second approval, a linked review after adding a file, and an edit after approval. These are deterministic behavior checks. Actual reviewer availability and the outcome on M3 require the maintainer's live run.
