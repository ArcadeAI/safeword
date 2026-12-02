# Decomposition Checkpoints & Splitting

Splitting is **suggested, not mandatory** — user decides.

## When to Split

| Checkpoint              | Trigger                          | Action                     |
| ----------------------- | -------------------------------- | -------------------------- |
| **Entry**               | 2+ user stories OR vague scope   | Split into epic + features |
| **plan-implementation** | >20 tasks OR 5+ major components | Split by component/layer   |
| **implement**           | >10 tests per slice              | Break into smaller slices  |
| **TDD Loop**            | >5 unit tests for single E2E     | Break E2E into steps       |

## Entry Checkpoint Reasoning

```text
STEP 1: Count distinct user stories
- 1 story → feature
- 2 parallel stories → suggest 2 features
- 2 coupled stories (shared state) → 1 feature with 2 journeys
- 3+ stories OR can't enumerate → epic

STEP 2: Assess depth
- 6+ sequential steps, state machines → likely epic
```

## Split Protocol

**New ticket:** create an epic with a `children:` array and child tickets that link back via `parent:`, then commit the split with a conventional-commit message.

**Owner-approved Define Behavior split:** Keep the feature in Define Behavior while preparing the plan. Save a JSON array with one entry per agreed child, assigning each saved numbered Rule exactly once. Use the existing parent job and milestone from the approved Product Plan. For example:

```json
[
  {
    "slug": "plot-waitlist",
    "parentJob": "garden-service.USR1",
    "milestone": "M1",
    "rules": ["garden-service.USR1.R1"]
  },
  {
    "slug": "frost-alerts",
    "parentJob": "garden-service.USR1",
    "milestone": "M1",
    "rules": ["garden-service.USR1.R2"]
  }
]
```

Run `bun "${CODEX_HOME:-$HOME/.codex}/plugins/cache/safeword/safeword/2.0.1/runtime/cli.js" ticket split <ticket-id> <plan-file>` for local tickets. The command checks the proposed children with the scenario review tool before promoting the original feature. Report the returned child IDs on success. When the owner supplies a missing milestone for an agreed split, record it in the parent Product Plan and the split plan. Fill required plan fields from already approved outcomes and non-goals, then retry the command. Ask the owner only when a required field still depends on a new product decision. After interruption, retry with the same plan. A tracker-backed project needs a tracker-aware split before these local steps apply.

**Existing ticket at other checkpoints (promote):** change `type: feature` → `type: epic`, add the `children:` array, and create the child tickets with `parent:` links.

## Restart Points After Split

| Split At             | Child Restarts From                                     |
| -------------------- | ------------------------------------------------------- |
| Entry                | `intake`                                                |
| define-behavior      | `scenario-gate`                                         |
| plan-implementation+ | `plan-implementation` — each child authors its own plan |

## User Override

The user can decline a split and proceed anyway — note the declined suggestion in the work log, continue at the current phase, and don't re-suggest at the same checkpoint this session.

**Avoid bloat.**
