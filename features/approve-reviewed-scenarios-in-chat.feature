@live @surface.claude-code @surface.openai-codex
Feature: Approve reviewed scenarios in the existing chat

  @scenario-approval.TBU1.NXRMKV.R1 @demo
  Scenario Outline: A direct answer approves only the reviewed question
    When the builder answers yes to the <question> question in the reviewed <host> conversation
    Then the ticket has <count> scenario approvals and its planning edit is <outcome>

    Examples:
      | host   | question | count | outcome |
      | codex  | direct   | 1     | allowed |
      | codex  | report   | 0     | refused |
      | claude | direct   | 1     | allowed |
      | claude | report   | 0     | refused |
