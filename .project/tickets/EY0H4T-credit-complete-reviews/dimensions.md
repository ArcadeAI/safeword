# Implementation review boundaries

- Coverage includes one file, exactly 64 files, more than 64 files, overlapping portions and an omitted file. The gate must identify work still needed.
- Evidence includes current approvals, an open rejection, edits after approval, missing review data, and wrong policy or provenance. Resume rechecks the source identity and the entire required set.
- Input kinds include normal source, the kinds of archived evidence in M3, additions, edits and removals. An unsupported input stays explicitly uncovered.
- A complete single-review approval remains sufficient. The regression in `packages/cli/tests/integration/implementation-coverage.test.ts` exercises the released writer and verifies that both releases accept its single approval. Keep the current single-review writer covered as well. Other review phases keep their current rules.

The review-evidence contract suite will compare receipts for the same path under the wrong ticket, repository, change identity and independence policy. It will change the reviewed context without editing the target. Packet coverage tests will pair an authenticated review of a supported archive with an unreadable archive and a removed file. The latter inputs stay uncovered until the reviewer can establish the change it actually saw.

The normal finish and resume path is exercised from a fresh maintainer session with a counting reviewer. Capture the progress the maintainer saw, submissions before and after interruption, packet sizes and user inputs. The existing manual portion commands remain available.

For an interruption during delivery, the original reviewer may already have received the work. The process-level regression “waits for the original uncertain review across three reopens without resubmission” in `packages/cli/tests/integration/coverage-rejection-continuity.test.ts` holds the local reviewer after receipt and counts actual sends. Three fresh finish processes must name the original review and leave the count at one. The interruption feature example covers the other boundary, when an approval has arrived and the next submission has yet to start.

For a merge of main into the same ticket branch, compare each change and its required context to the original reviewed inputs under the current review policy. A matching final file alone cannot establish equivalence. Use a real Git merge and capture the report before the first repeat submission. Also check added or removed paths, unavailable prior evidence, changed eligibility and unresolved rejections in the coordinator tests.
