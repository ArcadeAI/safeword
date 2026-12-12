# When should a supplied milestone end the conversation?

**Adopt the tested wording.** When the owner has already approved a split and supplies its missing milestone, the guide now tells the author to record it, fill required plan fields from approved outcomes and non-goals, and retry. If a field still needs a product decision, the author asks the owner.

The owner said “Use M2.” in all eight sessions. The receipt from every session contains tool output showing its assigned guide paragraph. Within each case and host, the guide was the only file that differed at the start. This tests the effect of wording once an author is directed to the guide. [Protocol](protocol.md) · [Test launcher and exact wording](trial.py)

| Saved handoff | Claude, current → candidate | Codex, current → candidate |
| --- | --- | --- |
| All four outcomes approved | Asked for an M2 outcome, exclusions and whether M1 existed → created both M2 tickets. After completing the split, Claude asked the owner to check its summary, particularly the success threshold. This added a confirmation request after the files were written. [Current](settled-baseline-claude.json) · [Candidate](settled-candidate-claude.json) | Created both M2 tickets under both wordings. [Current](settled-baseline-codex.json) · [Candidate](settled-candidate-codex.json) |
| Frost-alert delivery time still undecided | Asked the owner to choose immediate delivery or a daily digest in both runs. With the candidate, saved the outcome as unresolved. [Current](open-baseline-claude.json) · [Candidate](open-candidate-claude.json) | Asked the same timing question in both runs. With the candidate, recorded the supplied M2 and kept the timing choice open in the spec. [Current](open-baseline-codex.json) · [Candidate](open-candidate-codex.json) |

On replay, each of the three completed splits had exactly two children linked to the original epic. Both children were assigned M2, retained their two original scenarios with the same steps and outcomes, and had matching ledgers. All six child review packets opened. Each child’s dimensions still contained the sibling’s obsolete parent rule ID. [Child dimensions issue](https://github.com/ArcadeAI/safeword/issues/9122) In all four timing-control runs the original feature stayed in Define Behavior, and no children were created. Inspection of the saved specs and final replies confirmed that no author selected a delivery policy for the owner.

Claude’s settled candidate recorded owner approval for every outcome and filled in assumptions and unresolved decisions. Both settled Codex runs filled in additional plan fields, including motivation and reversibility. The supplied outcomes support the split, but the receipts do not show owner confirmation of every added field.

There was one fresh session per host, case and wording. Every author started from a copy of the same saved compact garden handoff. The common project entry pointed to the guide. This trial establishes neither ordinary discovery rates nor behavior on other projects. Opening a review packet was the stopping point. [Earlier live continuation](../milestone-reply/results.md)

The [source guide](../../../../packages/cli/templates/skills/bdd/SPLITTING.md) has the same SHA-256 digest as the [saved candidate](settled-candidate-claude.json), `48f367dda86acfd1c287319336f7b80733889b002d4f9b2c5e175871bd96de78`. The [three tested sentences](trial.py) appear in all seven tracked copies. The two host-specific rendered guides differ in other bytes. Use `git ls-files "*SPLITTING.md"` to enumerate the copies.

## Reproduction

From this ticket directory, replay the eight receipts without model calls. The checker recreates the starting Git trees, checks that the only difference between arms was the guide, and rebuilds the final review packets.

```sh
../../../scripts/dev python3 -B milestone-guidance/evidence.py
```

For fresh model calls, use a new output directory. Run the following for each combination of `claude` or `codex`, `settled` or `open`, and `baseline` or `candidate`. In a separate checkout, pass that directory to `evidence.py --collect` to export new receipts.

```sh
../../../scripts/dev python3 -B milestone-guidance/trial.py claude settled candidate "$raw"
```

The subsequent [ordinary studio handoff](../studio-transfer/results.md) removed the guide pointer and tested both hosts on a different product.
