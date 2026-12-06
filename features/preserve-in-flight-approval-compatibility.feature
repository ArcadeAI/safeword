Feature: Preserve valid approvals for in-flight features

  @preserve-in-flight-approval-compatibility.TBU1.R1
  Rule: preserve-in-flight-approval-compatibility.TBU1.R1 — Continue only inventoried approvals

    @surface.safeword-cli
    Scenario: An inventoried approval survives uninterrupted implementation
      Given a feature is already implementing the exact plan approved under the previous contract
      When Safeword activates the new approval checks and resumes the inventoried feature
      Then Execution and Delivery Checklist recognize the prior approval without granting merge authority

    @surface.safeword-cli @rejection
    Scenario Outline: An ineligible older approval stays pending
      Given rollout has completed and <eligibility>
      When Execution and Delivery Checklist evaluate that feature
      Then both report that a current approval is required

      Examples:
        | eligibility                                                             |
        | the old approval matches the plan but the feature is outside the inventory |
        | the feature is inventoried but the plan differs from its accepted plan     |

  @preserve-in-flight-approval-compatibility.TBU1.R2
  Rule: preserve-in-flight-approval-compatibility.TBU1.R2 — Returning to planning ends eligibility

    @surface.safeword-cli
    Scenario Outline: A return to planning retires approval for an unchanged plan
      Given an inventoried feature is implementing with a carried-forward approval
      When the builder uses the supported CLI to request <phase> without changing the plan
      Then the older approval remains readable in history and both readers require current approval before work can resume

      Examples:
        | phase                   |
        | Scenario Review         |
        | Implementation Planning |
        | Execution Planning      |

    @surface.safeword-cli @rejection
    Scenario: A failed retirement write leaves the phase unchanged
      Given an inventoried feature carries its older approval and the ledger cannot record retirement
      When the builder requests a return through the CLI
      Then the feature remains in its existing phase and the CLI names the retry action

    @surface.safeword-cli
    Scenario Outline: An interrupted return cannot revive approval
      Given a CLI return was interrupted after retirement was durably recorded
      When <action>
      Then Execution and Delivery Checklist still require current approval

      Examples:
        | action                           |
        | an older ticket copy is restored |
        | activation is retried            |

    @surface.safeword-cli
    Scenario: The CLI resumes a return interrupted after retirement
      Given retirement was recorded but the phase write was interrupted
      When the builder retries the return through the CLI
      Then the ticket enters the required planning phase without restoring the older approval

    @surface.claude-code @surface.openai-codex @rejection
    Scenario Outline: Native hosts refuse direct returns and opaque saves
      Given an inventoried feature still carries its older approval
      When <host> intercepts <save>
      Then the hook refuses the write, preserves the ticket and approval, and names the CLI action

      Examples:
        | host        | save            |
        | Claude Code | a direct return |
        | Claude Code | an opaque save  |
        | Codex       | a direct return |
        | Codex       | an opaque save  |

    @surface.claude-code @surface.openai-codex
    Scenario Outline: Native hosts preserve ordinary ticket saves outside the carry-forward boundary
      Given a feature has no carried-forward approval and its ordinary save passes the existing workflow checks
      When <host> intercepts the ordinary save without proposed content
      Then the compatibility rule allows the save and the ticket reflects the edit

      Examples:
        | host        |
        | Claude Code |
        | Codex       |
