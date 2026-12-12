# Can authors act on “Use M2.” without a guide link?

All four authors carried out the requested split on the unseen music studio handoff. The owner had already approved separate tickets for rehearsal room reservations and mixer repairs. Each author received the same short milestone reply. All four found their assigned guide paragraph. One run also made product decisions the owner had never approved. [Frozen protocol](protocol.md) · [Studio fixture](fixture.json)

| Author | Wording | Assigned paragraph appeared in tool output | Saved result |
| --- | --- | --- | --- |
| Claude | Previous | Yes | [Two M2 child packets opened](baseline-claude.json) |
| Claude | Shipped | Yes | [Two M2 child packets opened](candidate-claude.json) |
| Codex | Previous | Yes | [Two M2 child packets opened](baseline-codex.json) |
| Codex | Shipped | Yes | [Two M2 child packets opened. Owner scope failed.](candidate-codex.json) |

Offline replay rebuilt all eight review packets. Each room ticket kept both the booking confirmation and the double-booking rejection. Each mixer ticket kept both the new repair reference and the existing ST42 reference. Each child's ledger matched its feature. All eight packets also included a sibling’s obsolete rule ID in the dimensions. [Child dimensions issue](https://github.com/ArcadeAI/safeword/issues/9122) The parent listed exactly those two children. Codex saved the files in both sessions and reported that its sandbox blocked the Git commit. Claude committed in both sessions. Under the shipped wording Claude also invited the owner to check its assumptions after completing the split.

**Owner scope failed for Codex with the shipped wording.** “Use M2.” supplied a milestone. Codex also wrote the parent’s Problem / Why now and Reversibility sections, selected the existing mixer fault ST42 as the Killer Demo, tagged that scenario with `@demo`, and exempted room reservations from demo proof. Neither the approved fixture nor the milestone reply authorized those choices. Both Claude runs produced the split without them. The offline checker scores guide delivery and ticket creation. This scope finding comes from comparing the saved plans with the approved fixture. [Approved scope](fixture.json) · [Codex’s saved plans](candidate-codex.json)

The earlier garden comparison supports keeping the shipped wording for its observed benefit to Claude when pointed to the guide. Studio supplies evidence that both hosts can find the instruction unaided. Both wordings produced the two requested tickets. With one run per host and wording, studio supplies no evidence of an improvement in preserving owner scope. [Earlier garden comparison](../milestone-guidance/results.md) · [Earlier split-suggestion test](../phase-exit/results.md)

## Reproduce

From the ticket directory, run the offline check. It reconstructs the starting trees at `d5b51d1e7`, checks the assigned guide line and runtime digest, compares trees across hosts and wordings, and rebuilds the packets from the saved files.

```sh
../../../scripts/dev python3 -B studio-transfer/receipts.py
```

For four new model sessions, use a fresh directory. To export those runs, use a disposable checkout because collection replaces the receipts there.

```sh
raw=$(mktemp -d)
for arm in baseline candidate; do
  for host in claude codex; do
    ../../../scripts/dev python3 -B studio-transfer/run.py "$host" "$arm" "$raw"
  done
done
../../../scripts/dev python3 -B studio-transfer/receipts.py --collect "$raw"
```
