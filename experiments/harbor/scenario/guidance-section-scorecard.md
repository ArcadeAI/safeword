# Which scenario guidance is worth testing next?

**Test removing just the worked OAuth tagging example from the scenario guide.** Both hosts received the example in all twelve paired equipment runs. The surrounding text still explains how to link a scenario to its approved Rule. The effect of the example is measurable and has not yet been isolated. Keep it in the shipped guide pending that comparison.

## First four passages

The archived runs comprise three control and three candidate equipment sessions per host. Their treatment was a separate authoring sentence. Counts below mean a distinctive excerpt of the passage appeared in a successful tool result, injected context, or hook output at least once in a lane. They do not establish when the author used the information or whether it caused the outcome. [Per-run excerpt locations and artifact checks](controls/ledger-guidance-receipts.json) · [Original trial results](authoring-scorecard.md)

| Source, intended reader and trigger | Claude delivery | Codex delivery | Result in the saved files and disposition |
| --- | ---: | ---: | --- |
| Scenario guide, worked OAuth example. The author is assigning Rule tags to scenarios. | 6/6 | 6/6 | The Gherkin parser found the exact set of ten approved Rule IDs in all twelve features. Test removing the worked example while retaining the surrounding instructions. |
| Scenario guide, save the R/G/R ledger. The author saves or revises a feature. | 6/6 | 6/6 | Every final ledger contained all scenario titles and the three bare progress checkboxes per entry. Keep the requirement. One ledger used a heading form the legacy reader missed. |
| Planning guide, canonical-format explanation and worked ledger example. The author needs the ledger format. | 0/6 observed for either excerpt | 1/6 observed for both | The artifacts can be correct without a direct excerpt in the author trace. Test again when this guide is the author's source for the format. |
| Feature ledger template, instruction to use a Scenario heading per entry. The author creates the progress checklist. | 0/6 observed | 0/6 observed | The heading syntax matters to a real reader. Keep the template pending a test that delivers it and measures its effect. |

In the first Claude candidate, seven outline titles appeared under `### Scenario Outline:` in the ledger. All 21 titles and checkbox groups were present. Safeword's legacy Markdown scenario parser returned 11 entries because an unrecognized heading also ends the current Rule. Changing only those seven ledger headings to `### Scenario:` restored all 21 in an offline replay. With a feature file present, codify prefers Gherkin. This establishes a ledger compatibility issue, not loss of ten executable scenarios. [Ledger parser](../../../packages/cli/src/utils/test-skeleton.ts) · [Source selection](../../../packages/cli/src/commands/codify.ts)

## Proposed comparison

Use matched runs on both hosts with the same intake, reviewer prompts, neutral resume request, hidden grader and budget. Remove only the worked OAuth table and its short Gherkin example from the author-facing guide. Verify the changed guide is delivered. Compare missing, stale and orphan tags, incorrect associations between individual scenarios and Rules, scenario quality, completion and cost. Matching the whole set of ten IDs can conceal a scenario tagged to the wrong Rule. Confirm a promising result on an unseen feature that actually triggers Rule tagging before recommending a cut. The approval-once milestone remains open.

[Scenario guide and worked example](../../../packages/cli/templates/skills/bdd/SCENARIOS.md) · [Planning guide](../../../packages/cli/templates/guides/planning-guide.md) · [Ledger template](../../../packages/cli/templates/doc-templates/test-definitions-feature.md) · [Remaining source and reference map](approval-variants-scorecard.md#which-instructions-reach-the-author-and-reviewers)

The [matched OAuth-example removal test](oauth-lineage-scorecard.md) is complete. Both hosts preserved all Rule associations. The Claude candidate introduced an unsupported error-message restriction in its first draft, so retain the example and reserve the unseen feature.
