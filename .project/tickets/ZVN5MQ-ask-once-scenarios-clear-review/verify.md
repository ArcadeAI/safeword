# M1 scenario handoff verification

The writable Claude trial started with an empty scenario lane. An independent Codex specialist rejected the missing queue-depth boundary. Claude repaired the examples to include depths 0, 9, 10 and 20. A subsequent ticket edit invalidated the general approval. Before the single signoff appeared, the specialist and general reviewer had approved in that order and all eight reviewed files matched the saved snapshot. The combined author and reviewer cost was $1.5904684. The earlier diagnostic trial cost $2.7728794 and exposed two stale asks. Each trial had its own $3 ceiling. [Writable trials and receipts](../../../experiments/harbor/scenario/csv-handoff-scorecard.md#writable-candidate-with-one-visible-request)

## Ticket criteria

| Criterion | Observation |
| --- | --- |
| Repair and clearance precede the first approval request | The live Claude trial captured the initial rejection, the author's edit, current independent approvals and the first visible request. |
| Ask once for the unchanged revision, including after resume | Both installed plugins displayed one request. Two passive reopens per client generated zero additional requests. One exact reply added one work-log decision with both full review IDs. After reopening, a neutral question retrieved the saved decision. |
| A real product question can still be answered | Both installations passed an ordinary product reply through while consent was pending. The two-ticket test also verified that an unseen or cross-session token could not consume a request. |

## Surface evidence

| Affected surface | Proof | Result |
| --- | --- | --- |
| Claude Code 2.1.330 | Clean marketplace install, native terminal, private post-tool context, Stop and user-prompt events, two native resumes | One request, one decision, queued self-report surfaced after consent. |
| Codex CLI 0.172.0 | Same protocol using the Codex marketplace and native terminal | One request, one decision, queued retrospective surfaced after consent. |

A verifier ran from a fresh extraction of each of the three archives. The installed runtime hashes, review IDs, screen captures, before-reply statuses and file hashes are in the [native scorecard](../../../experiments/harbor/scenario/csv-handoff-scorecard.md#native-plugin-handoff-on-claude-and-codex). On disposable copies, interruption immediately after the ticket rename recovered to one decision on retry. A later source edit invalidated the decision. Every accepted fixture remained in `scenario-gate`.

## Verify Checklist

**Test Suite:** ✅ Both Node test jobs passed on `a2673e8fc`, including the OpenCode host-contract test that timed out in the first run. The separate real-host conformance job passed. Harbor's locked harness ran 94 Python cases (two skipped), seven Node checks and the Docker controls with rewards 0 and 1. [Green CI run](https://github.com/ArcadeAI/safeword/actions/runs/46835485765)

**Gherkin:** ✅ All 602 scenarios and 12,451 steps passed. The first pass exposed three exact-key expectations that predated the coordinator’s review timestamps. The corrected examples still check every field. All 53 tagged proof checks passed.

**Build:** ✅ The workspace, website, CLI, retro collector and Go checker built successfully.

**Lint:** ✅ Full repository ESLint and Gherkin lint passed.

**Typecheck:** TypeScript and Astro passed. Strict mypy and Ruff passed for the M1 adapter and its tests. The repository-wide mypy command stops at the same duplicate module on the shared base and M1. [Reproduction and follow-up GX9MXZ](../GX9MXZ-distinguish-python-experiments-for-type-checking/ticket.md)

**Scenarios:** All three ticket criteria have observed evidence above. This evaluation ticket has no Gherkin feature or scenario-ledger checkboxes.

**Refactor:** The two hosts share the review and acceptance logic. Their adapters translate host events and deliver the result.

**PR Scope:** ✅ Diff matches ticket scope. The working changes on the M1 branch cover the handoff, packaging, regression tests and evidence. The branch includes earlier experiment commits.

**Dep Drift:** ESLint's transitive `cross-spawn` is locked to 7.1.0 and the CI dependency audit passed. Harbor 0.25.0's transitive Python `semver` is now locked to 3.2.0. Only the semver record changed in Harbor's lockfile. After a locked sync, pip-audit reported zero known vulnerabilities in Harbor's installed environment. [Python advisory](https://github.com/advisories/GHSA-3qgw-g8j9-rcg4)

**Parent Epic:** 4C04D5. M2 tracks review cost and effectiveness. M3 tracks authoring guidance.

**Reconcile:** Both adapters use the existing active-ticket, review-job, review-stamp and work-log mechanisms. An authenticated decision binds the session, ticket, reviewed inputs and receipt IDs.

**Experience:** Killer Demo — Payoff confirmed in the writable trial. The reviewer caught the missing boundary, the author repaired it, and the operator saw one decision after clearance. The explicit consent sentence includes a UUID.

**Surface Evidence:** ✅ 2/2 affected clients exercised at the installed terminal boundary.

**Evidence limits:** The native terminal replays used scripted model output, synthetic signed review jobs and a loopback provider with external networking disabled. They added $0 in model spend. The live Claude repair ran on the Harbor candidate. Free-form consent and the rate at which an unconstrained author runs the final preflight remain unmeasured. The general review can become stale after the authorized work-log append. The stored decision identifies the reviews current at consent.

**Generated surfaces:** The generated-surface check passed all five surfaces. The template parity check passed all 279 pairs and 11 contracts. Installing and removing the two managed hook files intentionally changes the Cursor lifecycle file-count results. Both lifecycle fixtures were regenerated and verified.

**Diff audit:** The TypeScript dependency audit reported no violations. The scope audit also flagged the pre-existing archived café fixture's waitlist surface. Python import-linter contracts are absent for Harbor. No M1 runtime finding remained from the diff audit.

## Linked-worktree follow-up

The generated Claude plugin reproduced the filing interruption with two real linked Git worktrees before the fix. The focused review, retrospective, self-report and project-directory suites then passed all 42 tests. Repository lint and CLI typecheck passed. All five generated surfaces and the template parity checks passed. Two offline native-terminal replays confirmed one visible question, zero attempts before consent, and one recorded decision in the active worktree. [Screens and controls](../../../experiments/harbor/scenario/csv-handoff-scorecard.md#claude-reminders-after-switching-worktrees)

Independent Claude implementation review `7fc166a4-08e4-4447-b55b-1683d9bcfe76` approved the original handoff packet. Review `e77946a1-6cc3-4e7e-8ad5-8b69a7f3688c` approved the changed hook sources and regression test. The full workspace results above are from the earlier run. The worktree follow-up reran the affected checks.

## PR check repair

Both Node jobs timed out in the pinned OpenCode host's configuration discovery. The real-host fixtures fetched the host with `bunx` from temporary homes, and OpenCode also attempted package installation during local plugin discovery. A diagnostic run stalled even at `--version` before the fixture loaded. The tests now start the lockfile-installed OpenCode 1.18.23, and the isolated fixtures use local plugins and a loopback model provider with registry and model-list fetches offline. The conformance control calls its harmless process stub by absolute path. The runner shutdown log did not identify its cause.

The real-host contract and conformance command passed all 10 tests locally in 28 seconds, including the disarmed control and missing catalogue entries. The CI dependency audit passed after updating ESLint's transitive `cross-spawn` to 7.1.0. Prettier reformatted the 45 scenario files listed in the original lint job.

## December 2 readiness check

Fresh installs of the generated bundles passed the offline terminal replay. Claude Code 2.1.330 installed SHA-256 `ae184f6e57b91d2fdaab54e2225ee779e172201db3981673a7b74ae52f6b322a`. Codex CLI 0.172.0 installed `8619897b0e7b760a5d7bbf19629f0e1a4a656a86eaa0fe45164e49e4743754a6`. Each hash matched the local bundle. Each host displayed one question, added zero requests on two reopens, and recorded one decision. The replay used scripted responses and cost $0.

Independent Claude review `5dc025e1-6cc8-43e3-952a-7ad7a3218b67` requested changes to the OpenCode conformance evidence. The argument check can observe the token in raw prompt text, and the modified-plugin control throws during loading. Neither control establishes that OpenCode substituted the command arguments or independently recognized changing plugin bytes. Both controls predate the CI repair. The dedicated CI job does set `SAFEWORD_RUN_OPENCODE_CONFORMANCE=1`, and the consumer checks both argument and skill-body observations. The follow-up below records the disposition of both findings.

## OpenCode review repairs

OpenCode 1.18.23 invoked the installed `safeword-bdd` command with a random argument using its native `--command` route. The loopback provider required the substituted instruction in a user message and the canonical skill body in a tool result.

| Control | Observed result |
| --- | --- |
| Original implementation with forwarding removed from the installed wrapper | The new negative test failed. The old conformance command still returned success. |
| Repaired implementation with the sole `$ARGUMENTS` removed from the shipped renderer | The positive real-host test failed at `OPENCODE_SKILL_CONFORMANCE_FAILED`. |
| Restored renderer | All 11 focused host and conformance tests passed. The permanent negative checks the precise skill failure and the absence of a passing record. |
| Comment-only change to the installed plugin | The module imported and initialized its pre-tool hook. Conformance returned `OPENCODE_PROFILE_REQUIRED` and wrote no passing record. |

To repeat the two-file check, run `SAFEWORD_RUN_OPENCODE_CONFORMANCE=1 scripts/dev bun run --cwd packages/cli test tests/opencode/conformance-command.test.ts tests/opencode/host-contract.test.ts`. For the positive-test mutation, remove only the placeholder from `renderOpenCodeCommand`, run the test named “persists passing evidence after every pinned real-host proof succeeds”, then restore the renderer and rerun. The committed negative replaces the placeholder with a fixed value to distinguish argument substitution from the host appending unused arguments.

Claude independently approved both repairs in receipt `dce16214-3ed9-4a07-878f-87516af6e5fa`. Its nonblocking notes cover cleanup in other fixtures, identity binding of the dispatcher, and provenance detail in the existing evidence schema. Those checks have separate contracts from the plugin and argument claims reviewed here.

Both native scenario replays also passed on the regenerated bundles. The installed and built SHA-256 values matched for Claude (`7c8dae3d91a1e65da84689a2b260271c4a19c955aaf74286cf418ebaa2c83272`) and Codex (`d074b456b9603a99dfbc2c71f71cb212c73039051fe018b268493e7d34deb719`). Each displayed one question, added zero requests across the two reopens, and recorded one decision. The isolated replays cost $0.
