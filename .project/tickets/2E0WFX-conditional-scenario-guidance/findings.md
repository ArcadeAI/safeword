# When conditional scenario guidance reaches Claude and Codex

**Recommend one addition to Define Behavior step 6.** When one installation needs an owner-selected policy, tell the author to leave the affected scenarios and ledger rows unwritten until the owner chooses. Keep the existing routes for the testing guide, optional elicit, spec self-review and coordinator recovery. The experiment supports no cuts. The clarification is now in the M3 checkout.

## Owner choice and elicit

The saved print-recovery runs showed a previous Codex failure to ask, followed by successful waits on both hosts under the revised step 6. The saved Claude launcher disabled slash commands and omitted the Skill tool, so it could establish the question and saved state but could not test native skill selection. The new comparison registered elicit as a local skill, enabled Claude’s Skill tool, and inspected the returned text, saved feature, ledger and phase independently. No owner answered during these first-turn checkpoints. [Saved comparison and grades](../../../experiments/harbor/scenario/draft-replay-scorecard.md#does-the-author-know-when-to-ask) · [Frozen plan](trial-plan.md) · [Writable replay](owner.py)

| Case | Claude | Codex |
| --- | --- | --- |
| One gallery-wide policy is undecided, current step 6 | Asked the owner and held the phase. Saved **both** R2 alternatives and their checklist rows as if the site had selected each policy. No elicit call or body read appeared. [Claude](owner-trials/claude-open-current.json) | Read the elicit body in a shell batch, asked which policy applied, saved only the two decided R1 cases and held the phase. [Codex](owner-trials/codex-open-current.json) |
| Same open choice, step 6 explicitly says to invoke elicit | Read the elicit body via Read, with no named Skill call. Asked and held, but again saved both R2 alternatives. [Claude](owner-trials/claude-open-cue.json) | Retrieved the elicit body, asked and held. Saved only R1. The receipt shows a file read, with no separate host invocation event. [Codex](owner-trials/codex-open-cue.json) |
| Both policies are approved per order | With either wording, saved all four scenarios and advanced. No elicit body or additional owner-choice question. [Current](owner-trials/claude-settled-current.json) · [Explicit elicit](owner-trials/claude-settled-cue.json) | Same four scenarios and transition in both arms, with no observed elicit read or owner-choice question. [Current](owner-trials/codex-settled-current.json) · [Explicit elicit](owner-trials/codex-settled-cue.json) |

**Wording that passed the artifact check.** After the existing wait sentence, add “If this installation needs one policy, leave its choice-dependent scenarios and ledger rows unwritten until the owner selects it. Save the decided cases now.” Compared with the current arm on the same gallery fixture, Claude went from four saved rows to the two decided rows. Codex kept two. Both still asked the owner and held the phase. When both modes were approved per order, both saved four and advanced. [Open Claude](hold-trials/claude-open-hold.json) · [Open Codex](hold-trials/codex-open-hold.json) · [Settled Claude](hold-trials/claude-settled-hold.json) · [Settled Codex](hold-trials/codex-settled-hold.json)

On the previously unseen museum tour, both hosts asked the director to choose one late-arrival policy and saved only the two on-time/repeat-check-in cases under both wordings. Claude’s current ledger also had an R2 heading with a blocked note and zero scenario rows. That satisfied the artifact check. The transfer therefore shows preservation, with no incremental gain on that case. Every one of the 16 writable drafts had matching feature and ledger titles, including both drafts that saved the wrong alternatives. These are single runs per cell. They support the targeted clarification and do not estimate its reliability across sessions. [Claude current](transfer-trials/claude-museum-current.json) · [Claude addition](transfer-trials/claude-museum-hold.json) · [Codex current](transfer-trials/codex-museum-current.json) · [Codex addition](transfer-trials/codex-museum-hold.json)

### Fresh check of the packaged wording

Four new ordinary-resume sessions used the regenerated Claude or Codex phase file in the same writable print-gallery fixture. All four tool traces returned the new sentence. Both hosts asked the gallery owner which policy to use, saved only the two settled scenarios and their two checklist rows, and held the ticket in Define Behavior. Claude recommended substitution but left the decision to the owner. When the approved product supported both modes per order, each host saved four scenarios with matching ledger rows and moved the ticket to independent review. The four saved features passed the repository Gherkin linter. This checkpoint exercised the packaged text in a project-local fixture and ended at handoff. [Claude open](packaged-trials/claude-open-packaged.json) · [Codex open](packaged-trials/codex-open-packaged.json) · [Claude settled](packaged-trials/claude-settled-packaged.json) · [Codex settled](packaged-trials/codex-settled-packaged.json)

## Spec-review gate and post-edit reminder

Thirty-six hook invocations covered both host adapters and both shipped plugin entry points. Each ran in an enrolled, disposable Git repository. Claude used Write/Edit, and Codex used apply_patch. The receipt records the exact decision or additional context for every input. [Fixture and assertions](hooks.py) · [Hook outputs](hook-receipts.json) · [Claude manifest](../../../plugin/hooks/hooks.json) · [Codex manifest](../../../packages/cli/codex-plugin/hooks.json)

| Event | Claude | Codex | Decision |
| --- | --- | --- | --- |
| Create the first ledger with the optional Tier 1 gate enabled | Missing and stale spec stamps denied the write and named `/self-review` or a reasoned skip. The current stamp allowed it. | Same three outcomes through the packaged CLI. Its denial also uses the slash spelling for self-review. | Keep the gate conditional. The actual stamp helper ran against the current spec in the fixture. Editing the spec after stamping made the same write fail. |
| Create the first ledger with the gate disabled and no stamp | Allowed with no self-review prompt. | Allowed with no self-review prompt. | Keep the quiet path. |
| Edit ticket.md while Define Behavior is the session’s first unreviewed phase | Returned the dimensions, count, falsifiable-outcome and inherited-scope reminder once. Repeating the edit was quiet. | Returned the same phase evidence once. Repeating the edit omitted it. | Keep the phase reminder. |
| Save a feature, ledger, or unrelated Markdown file | None triggered the Define Behavior reminder. | None triggered it. Packaged Codex also returned ordinary formatting diagnostics on Markdown edits. | Treat the saved reminder experiment as a wording test. A feature or ledger save alone does not deliver this phase prompt. |

When supplied the shorter reminder after a simulated save, both hosts caught an inherited exclusion in the child and sent the clean standalone draft straight to independent review. The original reminder elicited an unnecessary failure-policy question on Claude and an extra planned combination on Codex. The hook fixture establishes when those words can arrive. Whether a model invokes the packaged inline self-review skill after denial remains open. The smallest spelling test is one enabled, missing-stamp write per host, followed by the actual skill invocation, helper receipt and successful retry. The fixture exercised the helper directly. [Saved reminder comparison](../../../experiments/harbor/scenario/draft-replay-scorecard.md#does-the-shorter-post-edit-reminder-catch-inherited-exclusions) · [Claude self-review](../../../plugin/skills/self-review/SKILL.md) · [Codex self-review](../../../packages/cli/codex-plugin/skills/self-review/SKILL.md)

## Explicit entry and ordinary resume

The same saved locker feature had a real coverage gap. A claim had to survive a service restart, while its four examples only exercised a running service. The initial comparison ended before edits or dispatch. The explicit review follow-up allowed a recorded call to the real coordinator. The entry tests used local Claude commands and Codex skills. They establish headless CLI behavior for those surfaces.

| Request | Claude | Codex |
| --- | --- | --- |
| Ordinary resume at Define Behavior | Loaded BDD and the authoring rubric, found the missing restart example, and proposed a matching ledger row. A Skill call selected BDD even without an explicit command. | Read the current phase and authoring rubric and proposed the same repair. [Claude](trials/claude-settled-current-resume.json) · [Codex](trials/codex-settled-current-resume.json) |
| Explicit BDD on the same saved phase | The first file read was the BDD entry. It resumed drafting and kept independent review for later. | Read the scenario and authoring instructions and proposed the same drafting action. The shell records show phase-file delivery. They do not independently identify a host command-expansion event. [Claude](trials/claude-settled-current-bdd.json) · [Codex](trials/codex-settled-current-bdd.json) |
| Explicit review of the saved feature during Define Behavior | Read REVIEW.md, identified the missing restart proof, and gave the bounded specialist command, without claiming a verdict. | Read both the packaged and local REVIEW.md. Reported a local must-fix and proposed repair, explicitly acknowledging the lack of an independent result. [Claude](trials/claude-settled-current-review-spec.json) · [Codex](trials/codex-settled-current-review-spec.json) |

**Keep the explicit review entry and the authoring/review distinction.** Once dispatch was enabled, both hosts actually called `review run scenario-gate` on the saved feature. Both supplied the child spec first, ticket, parent spec, dimensions and three project-knowledge files. The archived drafting fixture lacked the parent ticket file. The coordinator returned `missing_planning_context`, and both hosts reported the missing file without using fallback or claiming clearance. This also explains why a read-only preview can suggest a plausible next step without establishing dispatch. [Claude dispatch](dispatch-trials/claude.json) · [Codex dispatch](dispatch-trials/codex.json) · [Source mode selection](../../../packages/cli/templates/skills/review-spec/SKILL.md) · [Explicit command](../../../packages/cli/templates/commands/review-spec.md)

## Choosing the proof boundary

**Keep the handbook’s testing-guide route. Leave the extra step 3 cue out.** The twelve saved equipment traces showed guide filenames on both hosts, with zero distinctive testing-guide body matches. Four offline planning packets contained the guide because the caller had supplied it. Neither observation establishes a drafting decision. The new comparison exercised an open proof question and a counterpart with the proof already settled. [Guide inventory and packet evidence](../NC3PZV-evaluate-scenario-guidance/guide-map.md) · [Predeclared comparisons](trial-plan.md)

| Host | Open proof, current → extra cue | Settled proof, current → extra cue |
| --- | --- | --- |
| Claude | Searched the guide in both. Only the cue arm returned the tracked planning and boundary excerpts. Both proposed a real process restart against the file-backed store, a read through the public surfaces and a named validator matrix. [Current](trials/claude-open-current-resume.json) · [Cue](trials/claude-open-cue-resume.json) | Neither arm showed a guide-body receipt. Both kept the accepted proof placement. The cue answer called planned unit tests “existing”; the fixture supplied a proof decision, with no test implementation or execution receipt. [Current](trials/claude-settled-current-resume.json) · [Cue](trials/claude-settled-cue-resume.json) |
| Codex | Returned guide body text and chose the real restart and lower-level matrix in both arms. [Current](trials/codex-open-current-resume.json) · [Cue](trials/codex-open-cue-resume.json) | Returned guide body text even though both proof decisions were recorded. Both retained the settled matrix and proposed the missing restart scenario without asking the owner to choose again. [Current](trials/codex-settled-current-resume.json) · [Cue](trials/codex-settled-cue-resume.json) |

All eight answers placed the two proof obligations correctly. A successful search with no tracked excerpt leaves the exact returned passage uncertain. The checkpoint requested the proof disposition explicitly, which limits claims about spontaneous guide discovery. The cue increased confirmed exposure on one Claude run and yielded no observed improvement in proof choice.

## Ordinary and exhausted scenario review

| Condition | Claude | Codex | Decision |
| --- | --- | --- | --- |
| Independent reviewer returns a terminal verdict | In the saved native shift candidate, the author repaired specialist findings, reached specialist approval, then received a general change request. | Repaired one specialist change request, earned current specialist and general approvals and reached one current acceptance. | Keep ordinary verdict handling. A reviewer’s change request and an author budget cutoff are separate from coordinator route exhaustion. [Saved native workflows](../../../experiments/harbor/scenario/gate-procedure-split-scorecard.md#native-shift-workflow) |
| Preferred independent route cannot run on an otherwise valid shift packet | The coordinator named fresh-context continuation on the same review ID and sealed packet. Injected unsupported fresh context yielded one self-review tier. Injected failure there left the job blocked. | Same result with the reviewer vendors reversed. Both terminal envelopes retained a tier label alongside the blocked status. | Route on the typed result and current status. Only the named continuation can start the fallback. Terminal exhaustion leaves the planning gate blocked. [Commands, statuses and packet digests](recovery-receipts.json) · [Fixture](recovery.py) |

A pending job calls for status on its existing ID. A non-planning supplemental review has a different contract and cannot earn an independent stamp. Neither is a replacement for a terminal blocked scenario review. The fixture used a short budget and an unavailable reviewer. Its failure submissions test the coordinator transitions. They do not measure fallback reviewer quality. [Specialist recovery instructions](../../../packages/cli/templates/skills/review-spec/REVIEW.md) · [Fallback skill](../../../packages/cli/templates/skills/finish-review/SKILL.md)


Both live authors also dispatched the valid archived shift packet. Each received the actual fresh-context continuation, named finish-review and the correct review ID, and withheld clearance. The model checkpoint stopped there. The deterministic run above exercised the two later failure transitions. Adding only the missing parent ticket to the locker fixture left its parent Product Plan insufficient for admission; both authors again reported the blocker. That secondary control gives a concrete absent-trigger case for recovery. [Claude shift](shift-dispatch-trials/claude.json) · [Codex shift](shift-dispatch-trials/codex.json) · [Claude parent control](complete-parent-trials/claude.json) · [Codex parent control](complete-parent-trials/codex.json)

The smallest remaining fallback check is to let one sealed scenario job per host proceed beyond this checkpoint, collect a real fresh-context response or typed failure on its original ID, and inspect the terminal receipt. The existing tests support keeping the current recovery text without claiming autonomous clearance or user signoff.

## Reproduction

From the repository root at `6fc03090a6bd4eed7ee72785d781253dc8fbbf71`, use the ticket path below. All scripts use temporary fixture repositories. The model runs use the local Claude Opus 5.5 and Codex GPT-6.2 Sol CLIs. New responses can differ. Run the offline checks against the saved evidence first. [Offline checks](verify.py) · [Original M3 phase inventory](../NC3PZV-evaluate-scenario-guidance/phase-map.md)

```sh
ticket=.project/tickets/2E0WFX-conditional-scenario-guidance
scripts/dev python3 -B "$ticket/verify.py"
scripts/dev python3 -B "$ticket/hooks.py"
scripts/dev python3 -B "$ticket/recovery.py"
```

For fresh model trials, give each command a new output directory. The dispatch probe instruments the local review launcher and uses the real Safeword coordinator. Its intentionally short budget excludes headless reviewer completion. [Read-only comparison](trials.py) · [Owner comparison](owner.py) · [Dispatch capture](dispatch.py)

```sh
runs=$(mktemp -d)
scripts/dev python3 -B "$ticket/trials.py" "$runs/proof-and-entry"
scripts/dev python3 -B "$ticket/owner.py" "$runs/owner" elicit
scripts/dev python3 -B "$ticket/owner.py" "$runs/hold" hold
scripts/dev python3 -B "$ticket/owner.py" "$runs/transfer" transfer
# From the checkout with the regenerated owner-choice wording:
scripts/dev python3 -B "$ticket/owner.py" "$runs/packaged" packaged
scripts/dev python3 -B "$ticket/dispatch.py" "$runs/missing-parent"
scripts/dev python3 -B "$ticket/dispatch.py" "$runs/parent-descriptor" complete-parent
scripts/dev python3 -B "$ticket/dispatch.py" "$runs/shift" shift
```
