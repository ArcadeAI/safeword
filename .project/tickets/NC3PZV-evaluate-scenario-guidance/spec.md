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

#### scenario-approval.SWM2.NC3PZV.R2 — Each proposed cut preserves the outcome when the passage is needed

Change one passage at a time on matched inputs. Hold review routing and approval timing fixed, measure the outcomes the change could affect, and verify a proposed cut on an unseen feature with the same trigger. Record “test again” with the missing evidence when the comparison is inconclusive.

<!-- markdownlint-enable MD001 -->

## Surfaces

Affected:

- Claude Code
- OpenAI Codex
