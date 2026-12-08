# Reviewing one implementation portion

An open inventory can contain current approvals. Within the same checkout, ticket, branch and merge base, the coordinator rechecks the reviewed subjects and their required context. Editing a supporting interface can invalidate a portion even when the target file is unchanged. Other portions can retain credit.

After merging main, finish recomputes the scope. A file can retain approval when the starting and ending contents, mode, lineage and required context still match. The earlier manual build at `1693280a6` reopened all 266 paths when its merge base changed. That measurement describes the earlier build. See the [implementation plan](impl-plan.md#approach).

If delivery is unknown, finish shows the original job ID and keeps its other approvals. Only a maintainer who selects retry needs to act. Run `safeword review coverage retry --ticket <ticket> --original <id>` in a local macOS terminal for the same checkout. The system biometric prompt names the review and warns that both reviews may be charged. Closing the prompt leaves the job waiting. This separate confirmation requires working Apple command-line tools and enrolled biometrics. The CLI rechecks the original and scope before a single provider send. If files change, the next explicit retry shows the current scope and requires fresh confirmation. A replacement stopped before transport leaves the retry available. Once transport starts, that submission has used its one replacement. A rejection stays open until an independent follow-up approves the repair. Ordinary resume and JSON output cannot grant spending authority.

The stamp writer and gate ask the trusted packaged CLI to recompute current coverage. Independent review `d8865417-2167-4eb2-a7c9-6f5988f5c7b4` approved the timeout repair. An aggregate lookup can use the remaining twelve-second receipt budget. Historical stamps for the same ticket and reviewer pair share one lookup during that gate call. A later process checks the coordinator again. If it times out or returns outstanding paths, the stamp stays open. Keep the entire packaged plugin together because its CLI loads the matching hook helpers.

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
