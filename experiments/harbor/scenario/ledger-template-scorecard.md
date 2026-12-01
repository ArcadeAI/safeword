# Which instructions should a feature ledger template carry?

**Keep the heading instruction, shorten it, and put the feature source in the scaffold.** A directly supplied copy of the new template produced a correct source declaration and every literal Rule/scenario pair on both hosts, on the existing equipment feature and an unseen child feature. The original template told the author to delete the comment containing its only source declaration. All four original-template outputs deleted that declaration. [Templates, prompts, saved ledgers, graders and usage receipts](controls/ledger-template-comparison.tar.gz)

| Template | Outputs with correct source path | Exact pairs on equipment, Claude / Codex (21 expected each) | Exact pairs on child, Claude / Codex (3 expected each) |
| --- | ---: | ---: | ---: |
| Original | 0/4 | 21 / 21 | 3 / 3 |
| Only the heading instruction removed | 0/4 | 21 / 21 | 3 / 1 |
| Shorter prototype, visible source line and explicit outline instructions | 4/4 | 21 / 21 | 3 / 3 |
| Confirmation, retaining the ledger identity sentence | 4/4 | 21 / 21 | 3 / 3 |
| Shipping version, explicitly keeping Given/When/Then steps in the feature | 4/4 | 21 / 21 | 3 / 3 |

Safeword's Markdown reader counted all entries in all 20 ledgers. In the deletion arm Codex changed both child outline titles, so counting headings alone would have missed the regression. All 20 outputs kept the correct three bare rows for each entry and the cross-scenario row, included zero copied Given/When/Then steps, and let the production TDD reader find the first marked RED row on replay. The child used a nested package path, child-owned Rule IDs and literal angle brackets. [Markdown reader](../../../packages/cli/src/utils/test-skeleton.ts) · [TDD reader](../../../packages/cli/templates/hooks/lib/active-ticket.ts)

The shipping template has 162 whitespace-delimited words, down from 264. The original-versus-deletion comparison isolates the sentence about Rule and scenario headings. The shorter template combines changes to the comment, the visible source declaration and implement-exit prose, so that comparison establishes their joint behavior. Each cell is one fresh tool-disabled CLI session, separately on Claude Opus 5.5 and GPT-6.2 Sol. Combined metered or estimated author cost was $0.917. This checks direct template use and file compatibility. Normal discovery, scenario selection and independent review require separate evidence. [Shipping template](../../../packages/cli/templates/doc-templates/test-definitions-feature.md)
