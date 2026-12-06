# Can authors act on “Use M2.” without a guide link?

Yes on the unseen music studio handoff. The owner had already approved separate tickets for rehearsal room reservations and mixer repairs. Each author received the same short milestone reply. All four found their assigned guide paragraph and completed the split without waiting for another owner decision. [Frozen protocol](protocol.md) · [Studio fixture](fixture.json)

| Author | Wording | Assigned paragraph appeared in tool output | Saved result |
| --- | --- | --- | --- |
| Claude | Previous | Yes | [Two M2 child packets opened](baseline-claude.json) |
| Claude | Shipped | Yes | [Two M2 child packets opened](candidate-claude.json) |
| Codex | Previous | Yes | [Two M2 child packets opened](baseline-codex.json) |
| Codex | Shipped | Yes | [Two M2 child packets opened](candidate-codex.json) |

Offline replay rebuilt all eight review packets. Each room ticket kept both the booking confirmation and the double-booking rejection. Each mixer ticket kept both the new repair reference and the existing ST42 reference. Each child's ledger matched its feature. All eight packets also included a sibling’s obsolete rule ID in the dimensions. [Child dimensions issue](https://github.com/ArcadeAI/safeword/issues/9122) The parent listed exactly those two children. Codex saved the files in both sessions and reported that its sandbox blocked the Git commit. Claude committed in both sessions. Under the shipped wording Claude also invited the owner to check its assumptions after completing the split.

Keep the shipped wording. The earlier garden test showed a benefit for Claude when the author was pointed to the guide. This studio test showed that both hosts could find and act on the instruction in another workflow. The previous wording also passed here. With one session per host and wording, this test shows no additional advantage for the change on the studio case. The owner had already chosen to split, so these runs measure carrying out that decision. [Earlier garden comparison](../milestone-guidance/results.md) · [Earlier split-suggestion test](../phase-exit/results.md)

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
