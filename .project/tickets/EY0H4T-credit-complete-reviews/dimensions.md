# Implementation review boundaries

- Coverage includes one file, exactly 64 files, more than 64 files, overlapping portions and an omitted file. The gate must identify work still needed.
- Evidence includes current approvals, an open rejection, edits after approval, missing review data, and wrong policy or provenance. Resume rechecks the source identity and the entire required set.
- Input kinds include normal source, the kinds of archived evidence in M3, additions, edits and removals. An unsupported input stays explicitly uncovered.
- A complete single-review approval remains sufficient. The regression in `packages/cli/tests/integration/implementation-coverage.test.ts` exercises the released writer and verifies that both releases accept its single approval. Keep the current single-review writer covered as well. Other review phases keep their current rules.

The review-evidence contract suite will compare receipts for the same path under the wrong ticket, repository, change identity and independence policy. It will change the reviewed context without editing the target. Packet coverage tests will pair an authenticated review of a supported archive with an unreadable archive and a removed file. The latter inputs stay uncovered until the reviewer can establish the change it actually saw.
