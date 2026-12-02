# Wrap-up review of the feature split

## Does the guide change the decision?

Keep the numbered question immediately before scenario review. On both hosts, the 16-scenario fare-card feature stayed together. Each author named the three library workflows and waited for the owner. On the unseen garden feature both authors offered the two workflows and waited. Claude preferred keeping them together, which still gave the owner a real choice. The comparison showed a change on Claude. Codex also made the right choice under the old wording in the two matched positive cases. The original small parcel control stopped once on Codex over an ambiguous kiosk description. Both hosts advanced once the catalog answered that question. [Comparison and per-host receipts](phase-exit/results.md)

The guide appearing in tool output and the author acting on it were graded separately. All six command-adoption sessions received the command instructions. Only the crew Codex session received those particular instructions before asking for consent. After consent, all six ran the command. The two incomplete garden plans stopped with the saved scenarios intact. The four complete plans produced ten children. On replay the approved outcomes appeared exactly once per run, each child's ledger matched its scenarios, and the review tool could open every child. The trial used one session per host and fixture. It did not observe independent approval of the children or what happened after an owner supplied a missing milestone. [Command trials](command-adoption/results.md) · [Earlier owner replies](owner-replies/results.md)

## What did the code review change?

The interrupted garden split exposed a recovery bug. After another editor saved a child feature, retrying used to leave unfinished child ticket directories on disk. The regression failed against the previous code. Recovery now removes the split's other writes, preserves the changed file and tells the caller when someone must resolve the conflict. The regression saves the edit separately, retries and checks that the split finishes.

During publication the command now moves the file it intends to replace into its work directory and checks the captured bytes. A second writer can save between the initial read and that move. The test forces that timing and checks that the author's version survives. A separate test stops the process while the parent ticket is being promoted and retries. The split also checks scenario titles under their assigned Rule, so two swapped ledger entries in one child cannot pass on title count alone. [CLI regressions](../../../packages/cli/tests/commands/ticket-split.test.ts) · [File operations](../../../packages/cli/src/ticket-split/files.ts)

Two independent Claude reviews used the Safeword coordinator. The first identified the stuck recovery. The second approved the repair. Its remaining cautions include using the original plan for recovery and using a filesystem that supports hard links on the same volume. A conflicting edit can require a person to save it separately and restore the original file before retrying. Validation also expects a space after the Rule ID. The journal is local project state. [Node filesystem reference](https://nodejs.org/docs/latest-v24.x/api/fs.html) · [Gherkin reference](https://cucumber.io/docs/gherkin/reference/)

## Verification on the pushed code

Commit `573ecf0eb` passed all 12 split regressions, the root build, TypeScript checks, changed-file lint, and the generated-surface and parity checks. Both packaged commands recreated two garden children and three crew children under the approved milestones, returned the same IDs on retry, and refused the incomplete plan. In a separate disposable run, retrying after each of 20 process exits during file publication produced two children every time.

The repository-wide release checks are red. In hosted Node 22 tests, 12,388 passed, ten were skipped, and the OpenCode host test timed out on the same command that failed on the prior commit. The dependency audit again reported the critical `cross-spawn` advisory. Hosted lint stopped on an HTTP 500 downloading `actionlint`. The local Cucumber acceptance run reported 1,749 passing, 43 failing, 593 undefined and three skipped scenarios. We did not establish a baseline for every Cucumber failure. The full package suite ran in CI after the local copy queued behind another checkout. [Hosted verification](https://github.com/ArcadeAI/safeword/actions/runs/46750426790) · [Previous branch run](https://github.com/ArcadeAI/safeword/actions/runs/46743623739) · [Dependency audit](https://github.com/ArcadeAI/safeword/actions/runs/46750426790/job/143011696183)

## Reproduction

From the repository root, run the CLI regressions with the local toolchain.

```sh
scripts/dev bun run --cwd packages/cli test tests/commands/ticket-split.test.ts
scripts/dev bun packages/cli/scripts/check-generated-surfaces.ts
scripts/dev bun scripts/parity-check.ts
```

From this ticket directory, replay the saved sessions without launching new authors.

```sh
../../../scripts/dev python3 -B verify.py
../../../scripts/dev python3 -B placement_receipts.py library shelf
../../../scripts/dev python3 -B placement_receipts.py --phase-exit library shelf shelf-clarified garden card
../../../scripts/dev python3 -B owner_reply_evidence.py
../../../scripts/dev python3 -B owner_reply_evidence.py --product-plan
../../../scripts/dev python3 -B owner_reply_evidence.py --command-adoption
../../../scripts/dev python3 -B owner_reply_evidence.py --command-adoption --product-plan
../../../scripts/dev python3 -B owner_reply_evidence.py --command-adoption --product-plan --transfer
```

## Refactor follow-up

- [x] Consolidated the two copies of journal cleanup in `applySplit`. Success and completed rollback both remove the scratch directory before deleting the journal. A rollback conflict leaves both available for recovery. All 12 split-command tests passed before and after this extraction. [Regression tests](../../../packages/cli/tests/commands/ticket-split.test.ts)
- [x] Kept journal validation independent of the list of files supplied by the journal. Combining those lists would weaken the check on which files a retry can change.
- [x] Deferred reorganizing child preparation. Moving its entire loop would require passing the staging directory, approved rules, contract and ticket metadata through a new interface. The cleanup above needs none of that machinery.

The diff audit found no dependency violations across 78 modules. CLI type checking, lint, both rebuilt plugin bundles, and all five generated-surface checks passed. Claude independently approved the extraction. Two existing messages could be clearer. A changed plan can still receive a retry hint, and a rollback conflict can obscure the original error. These are separate behavior changes.
