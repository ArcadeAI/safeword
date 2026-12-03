# Feature Contribution: Identify which scenario guidance helps maintainers improve Claude and Codex workflows

<!-- safeword:product-plan-contract:v1 -->

## Parent References

- **Parent:** 4C04D5
- **Milestone:** M3
- **Parent job:** scenario-approval.SWM2
- **Killer Demo:** inherited from the parent spec

<!-- Inherited by reference; the child never restates it. To skip demo proof for
     this feature alone, append an em-dash skip clause to the Killer Demo line
     above, in the form SCENARIOS.md documents. Never record it by editing the
     parent's "## Killer Demo" — that silences every sibling. -->

## Contribution

Give maintainers an auditable decision for each scenario instruction on local Claude Code and Codex. The [phase map](phase-map.md) identifies the recipient and trigger. The [scorecard](../../../experiments/harbor/scenario/guidance-section-scorecard.md) ties observed delivery to saved work.

## Rules

<!-- markdownlint-disable MD001 -->

#### scenario-approval.SWM2.NC3PZV.R1 — Each guidance claim identifies a reader, trigger and observable result

For each host, record the returned passage, injected prompt, reviewer packet or explicit evidence gap. Cite the corresponding saved feature, ledger, review finding or user exchange. Exercise the trigger and an absent-trigger case where applicable.

#### scenario-approval.SWM2.NC3PZV.R2 — Each passage decision states what the evidence supports

Give every in-scope section a decision and cite the artifact, verdict or exchange that supports it. **Keep** a passage when the evidence shows what it contributes or removing it regresses either host. **Shorten** when the shorter wording preserves the required behavior on both hosts in the situation that needs it. **Cut** only when removal preserves the affected outcomes on both hosts and passes on an unseen feature with the same trigger. **Test again** when the evidence cannot distinguish the options. Identify the missing observation and the next comparison. A skipped passage or a single tie cannot establish that removal is safe.

Compare the original and edited passage on matched inputs on Claude Code and OpenAI Codex. For every source edit in the draft PR, including owner-requested wording, cite its comparison and an unseen feature that needs the passage, or name the outstanding test. Any reduction of guidance on the author path needs that transfer check, whether the change is called a shortening, move or cut. For a move, also check that the procedure reaches its recipient at the destination. Change one passage at a time and hold review routing and approval timing fixed. A combined trial establishes only the group's outcome. Keep an individual shortening or removal under “test again” until its own comparison supports it.

The guidance delivered to each author must match the recorded decision. Apply supported shortenings and cuts to the source and its host copies. For “keep” or “test again,” retain the accepted wording and withhold any experimental replacement. Use the owner's recorded decisions as the baseline, including the drafting changes and the move of specialist and gate procedures to their respective phases. Check a moved procedure for delivery when its trigger fires. Count removal of its instruction from the workflow as a cut. If evidence contradicts an accepted change, record the regression and return that specific change to the owner before reversing it.

<!-- markdownlint-enable MD001 -->

## Surfaces

Affected:

- Claude Code
- OpenAI Codex
