@proof.vitest
Feature: Preserve scenario review through the acceptance handoff

  Rule: An authorized acceptance preserves only the reviews for the accepted revision

    Scenario: The reviewed scenarios can proceed after the user accepts them
      Given independent specialist and general reviews cleared the same saved scenarios
      And the user was shown the approval request for that revision
      When the user accepts the reviewed scenarios
      Then the phase gate permits the feature to proceed to implementation planning

    Scenario: A later ticket change requires fresh review
      Given the user accepted independently reviewed scenarios
      When a later product decision changes the ticket
      Then the phase gate blocks the feature from proceeding without current review

    Scenario: Review alone does not authorize planning
      Given independent specialist and general reviews cleared the same saved scenarios
      And the user has not accepted those scenarios
      When the agent tries to enter implementation planning
      Then the phase gate blocks the transition until the user accepts

    Scenario: An existing review gate opt-out remains usable
      Given the project has disabled the scenario review gate
      When the agent tries to enter implementation planning
      Then the phase gate does not require a signed scenario acceptance
