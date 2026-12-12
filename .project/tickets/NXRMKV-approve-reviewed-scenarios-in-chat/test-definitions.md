# Test Definitions: Approve reviewed scenarios in the existing chat

Feature source: `features/approve-reviewed-scenarios-in-chat.feature`

## First release

The executable feature runs the real host qualification once for each example. The report control inserts “Open the review report?” before the same reply. The targeted scenario-handoff suite also checks short reply variants, current review, chat ownership and duplicate delivery.

## Original test history

The following ledger corresponds to the [original scenarios](./original-scenarios.feature). Its unchecked entries preserve outstanding work from the earlier scope. [#9439](https://github.com/ArcadeAI/safeword/issues/9439) tracks deferred behavior.

## Rule: scenario-approval.TBU1.NXRMKV.R1 — A direct answer accepts the decision the builder just saw

### Scenario: Approve the corrected behavior in the same chat

- [x] RED a1ae7d44a
- [ ] GREEN
- [ ] REFACTOR

### Scenario: Only the prepared question can receive a decision

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: An unanswered question from an earlier installation still recognizes its full reply

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: An approval answering a different question grants no scenario decision

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: A conditional approval asks for a change

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: Recover the outstanding question in a replacement chat

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: An agent quoting the approval word cannot accept its own work

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: Opening a second chat leaves the original question with its owner

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: A failed recording tells the builder how to retry

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: Retry an approval after recording recovers

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

## Rule: scenario-approval.TBU1.NXRMKV.R2 — Ask again only when the decision needs the builder

### Scenario: Reuse an exact accepted version after a fresh review

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: A stale reply cannot authorize a broader scope

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: A change within the same scope needs a new decision

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: Planning waits for current clearance despite identical files

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: Restoring old files cannot undo the builder's later decision

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: Missing evidence requires a new decision

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: Confirming an approved behavior keeps planning open

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: A tentative change pauses planning for one focused question

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

### Scenario: Resolve a tentative change in the same conversation

- [ ] RED
- [ ] GREEN
- [ ] REFACTOR

## Feature-level cross-scenario refactor

- [ ] cross-scenario
