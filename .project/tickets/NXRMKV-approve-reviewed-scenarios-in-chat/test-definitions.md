# Test Definitions: Approve reviewed scenarios in the existing chat

Feature source: `features/approve-reviewed-scenarios-in-chat.feature`

## First release

The executable feature runs the real host qualification once for each example. The report control inserts “Open the review report?” before the same reply. The targeted scenario-handoff suite also checks short reply variants, current review, chat ownership and duplicate delivery.

### Scenario: A direct answer approves only the reviewed question

- [x] RED a1ae7d44a
- [x] GREEN 309ed7cdb
- [x] REFACTOR skip: Both host adapters use the same authenticated decision writer.

## Feature-level cross-scenario refactor

- [x] cross-scenario skip: The four examples use one shared native qualification runner.

## Original test history

The [original ledger](./original-test-definitions.md) and [original scenarios](./original-scenarios.feature)
retain the broader scope and its unchecked entries. [#9439](https://github.com/ArcadeAI/safeword/issues/9439)
tracks deferred behavior.
