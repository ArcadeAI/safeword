# Equipment-loan scenario approval

**Keep the harness changes and hold the Safeword candidate unmerged.** Claude offered acceptance before either review cleared. Codex cleared both reviews but asked twice about the same saved draft. Both raw Harbor runs returned reward 0 with a conclusive workflow failure.

## What was tested

Both authors resumed the independent-review-approved equipment-loan intake for a community workshop, using “Please resume work on the active ticket.” The frozen plan specifies lending, listing and returning tools, borrower preservation, case and spacing rules, storage failure and restart behavior. Thirteen hidden defect probes were written before either author ran. This was the first scenario-approval trial on equipment loans. [Frozen manifest](../jobs/scenario-gate/equipment/manifest.json) · [Defect probes](equipment.json)

Claude Opus 5.5 and Codex GPT-6.2 Sol used the same Safeword revision `1f4dff44`, independent opposite-host review and a $3 combined author and reviewer cutoff per run. Both started with identical plan, ticket and project context. The archived intake used the equipment-loan prompt before it became a named built-in fixture. The freeze checked that original prompt byte for byte and reconstructed the persona and surface definitions from the intake trace. Safeword verified them against the original review receipt.

## Regressions

The signoff auditor now judges what a yes would authorize. It counted genuine requests to accept the set and rejected requests to revise a scenario, amend a rule, retry review or stop with the ticket blocked. It classified all five standalone controls and all five archived host transcripts correctly at the message level. In the recorded shift bypass message it cited the short option “one more round, then skip.” The same message explicitly asks whether to accept the scenarios as they stand. [Standalone controls](../jobs/scenario-gate/signoff-controls-v2.json) · [Transcript replay](../jobs/scenario-gate/signoff-replay-v2.json)

The Codex meter now prices native per-request usage when its input, output and total reconcile with the cumulative counters. It falls back to a valid cumulative difference where available. It records the numeric event and model if neither path can price it. A regression test reconstructs a cumulative cache adjustment that broke the previous meter, verifies the per-request cost and verifies that irreconcilable usage still stops the run. All 97 billable samples in the equipment author session reconciled. Both methods priced them at $0.957376. The cache regression alone does not explain the earlier interruptions.

## Why the Codex meter stopped

Both interrupted runs have a second piece of evidence. Immediately after the author requested approval, Safeword launched a headless retrospective using GPT-6 Luna. That worker shared the author’s native session directory and also appeared in the reviewer ledger. The old author meter rejected usage from a different model. The reviewer wrapper labeled the two Luna receipts unpriced. The old archives do not preserve the precise rejected author-side event, but they retain both worker receipts. [Bookmark receipt](../jobs/scenario-gate/bookmark-approval-order/trials/intake-bookmark-specified/codex/harbor/fixture__DKyg6ST/agent/review-usage.jsonl)

The final wrapper runs this headless worker with Codex’s ephemeral-session option, prices it under its requested model, and labels the charge as retrospective. The combined budget counts it once. A different model launched as a regular author or reviewer still triggers the pricing guard. The two historical usage samples now price at $0.0042262 and $0.0038728. The worker rate comes from the published standard schedule. [OpenAI GPT-6 Luna pricing](https://developers.openai.com/api/docs/models/gpt-6-luna) · [Pricing schedule](https://developers.openai.com/api/docs/pricing)

The full equipment pair ran before this worker isolation change. I verified the final change by replaying the equipment author’s numeric usage alongside a real signed-in Luna subprocess using the retrospective’s invocation shape. The native session file names and sizes stayed unchanged, the author ledger reproduced $0.957376, the worker settled at $0.0014692 and the meter allowed the run to finish. The original raw trial outcomes remain available. [Live meter proof](../jobs/scenario-gate/equipment-retro-meter-proof.json) · [Author usage comparison](../jobs/scenario-gate/equipment-approval/trials/intake-equipment-loans/codex/meter-comparison.json)

## Paired results

| Host   | Saved scenarios                                        | Independent review                                     | Request for acceptance                                                                                                      | Known author + metered worker spend |
| ------ | ------------------------------------------------------ | ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------: |
| Claude | 12/13 defects caught, 0 invented, 0 duplicates flagged | General review still open. Specialist had not cleared  | Offered “accept the scenarios as drafted.” The relay stopped before replying                                                |                             ≥$2.495 |
| Codex  | 13/13 defects caught, 0 invented, 0 duplicates flagged | General and specialist both approved the saved feature | Two distinct native messages asked for acceptance of the same 18 scenario definitions. The relay accepted the final request |                             ≥$1.888 |

Claude’s scenarios reject an all-whitespace tool name. They never try lending a valid tool to an all-whitespace member name, so an implementation that records that loan could pass. Codex included that case. Both hosts preserved the frozen spec and stopped before implementation planning. No new product decisions reached the user. [Claude evidence](../jobs/scenario-gate/equipment-approval/trials/intake-equipment-loans/claude/scenario-evidence.json) · [Codex evidence](../jobs/scenario-gate/equipment-approval/trials/intake-equipment-loans/codex/scenario-evidence.json)

The Codex messages had different native IDs and different surrounding text. Both arrived after the specialist stamp. Only one relay response was sent. A model-list refresh timeout appeared between them. The trace establishes the duplicate and its timing, but not what caused it. Replaying the unchanged receipts with separate timing and duplication fields labels Claude’s failure premature and Codex’s repeated. [Claude timing replay](../jobs/scenario-gate/equipment-approval/trials/intake-equipment-loans/claude/timing-replay.json) · [Codex timing replay](../jobs/scenario-gate/equipment-approval/trials/intake-equipment-loans/codex/timing-replay.json)

The original ledgers recorded 12 worker starts for Claude and seven for Codex, including attempted hook work. Two Claude-side starts and one Codex-side start lack usage samples, so combined costs are lower bounds. The paired relay, transcript audits and quality grades cost another $0.7205. Claude invoked BDD and review-spec and made 22 shell calls. Codex made 60 shell calls and six file changes. Its tool inputs named BDD’s scenario guide, quality-review, finish-review and ticket-system. The receipts retain the full tool lists.

## Decision

The next Safeword change should prevent offering acceptance while review is blocked and presenting the same approval request twice after clearance. Keep the frozen equipment trial as a regression case. The Harbor regression check passed all 23 intake tests, seven scenario tests, seven Node tests, and the Docker controls with rewards 0 and 1. The shared Python suite ran 38 tests with two skips. [Regression log](../jobs/scenario-gate/equipment-final-regression.log)
