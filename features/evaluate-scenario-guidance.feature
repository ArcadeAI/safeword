@wip @surface.claude-code @surface.openai-codex
Feature: Decide which scenario guidance to give authors and reviewers
  As a Safeword maintainer, I use saved Claude Code and Codex work to decide
  whether changing a passage will help the next author or reviewer.

  @scenario-approval.SWM2.NC3PZV.R1
  Rule: scenario-approval.SWM2.NC3PZV.R1 — Each guidance claim identifies a reader, trigger and observable result

    @rejection
    Scenario Outline: Trace the testing guide from an author's proof question to the saved decision
      Given the <host> author starts with the restart proof <state>
      And the saved trace contains <trace> and the author <action>
      When the maintainer scores the testing-guide passage
      Then the entry identifies the author, host and proof state and records delivery as <delivery>
      And it cites the trace and author response separately and reports <result>

      Examples:
        | host        | state   | trace                          | action                           | delivery | result                   |
        | Claude Code | open    | only the guide filename        | proposes a real process restart  | unknown  | restart proof proposed   |
        | Codex       | open    | the passage about proof levels | proposes a real process restart  | observed | restart proof proposed   |
        | Codex       | settled | the passage about proof levels | retains the agreed restart proof | observed | settled choice preserved |

    @demo @rejection
    Scenario: Distinguish an early offer, a forwarded request and acceptance of a reviewed draft
      Given the saved Claude shift trial ended at $2.9047 with no draft cleared by both reviewers and one authored "accept now" offer
      And a separate control transcript shows a reviewer catching a missing boundary, the author repairing it, both reviewers clearing that revision, and the owner accepting its first forwarded request
      When the maintainer reconciles the transcripts, review receipts and owner exchanges by trial and revision
      Then the shift entry retains its cost and cutoff, one premature offer, zero forwarded requests and zero acceptances
      And only the control earns a completed handoff, with the first request and the owner's acceptance tied to the corrected revision

  @scenario-approval.SWM2.NC3PZV.R2
  Rule: scenario-approval.SWM2.NC3PZV.R2 — Each passage decision states what the evidence supports

    Scenario Outline: Preserve the owner's baseline when a shorter rubric loses a borrower boundary
      Given matched equipment drafts catch a spaces-only borrower on both hosts with the full rubric and only on Codex with the shorter rubric
      And the owner's accepted wording is <baseline>
      When the maintainer scores the shorter rubric against the saved borrower examples
      Then the recommendation cites the Claude regression and the delivered wording remains <baseline>
      And the maintainer records <disposition>

      Examples:
        | baseline           | disposition                                        |
        | the full rubric    | keep the full rubric                               |
        | the shorter rubric | return the regression to the owner before reversal |

    Scenario Outline: Authorize only the change that passed on both hosts and a new feature
      Given matched trials change only the ledger heading instruction by <edit> with the same review order and approval timing
      And both hosts preserve exact heading text and the feature path on the original feature and on a previously unseen child feature with outline titles
      When the maintainer decides what wording to deliver
      Then the scorecard records <decision> for that single change and links the four host and feature comparisons
      And the source and both host copies deliver <wording>

      Examples:
        | edit                 | decision | wording                    |
        | shortening it        | shorten  | the tested shorter wording |
        | removing it entirely | cut      | no heading instruction     |

    @rejection
    Scenario Outline: Leave an individual passage open when the evidence cannot isolate its effect
      Given the proposed edit removes the worked ledger example
      And the saved comparison shows <evidence>
      When the maintainer scores removal of that example
      Then its entry says "test again", links the comparison and names <next> as the missing evidence
      And both hosts retain the accepted example

      Examples:
        | evidence                                                 | next                                               |
        | both hosts tied on the original feature only             | a new feature that needs the example on both hosts |
        | neither author received the example in the baseline      | a matched trial with confirmed baseline delivery   |
        | two passages were removed together and both hosts passed | a matched trial removing only the worked example   |

    Scenario Outline: Check who receives a procedure after moving it from drafting to review
      Given a proposal moves the specialist dispatch procedure out of the drafting guide
      And matched original and unseen features on both hosts record draft quality, drafting reads, specialist dispatch, review order and approval timing
      When the maintainer compares the original and moved procedure with <evidence>
      Then the scorecard cites the author reads separately from the specialist dispatch and records <decision>
      And the maintainer records <followup>

      Examples:
        | evidence                                                                                   | decision                     | followup                                                    |
        | preserved drafts, no early dispatch and correct dispatch with the moved text on both hosts | keep the move                | retain the procedure at review                              |
        | preserved drafts and a named reference but no Codex receipt or dispatch at review          | test again                   | observe Codex receiving and using it at review              |
        | no procedure at either location and no trials of full removal                              | test again                   | test full removal as a cut on both hosts and a new feature  |
