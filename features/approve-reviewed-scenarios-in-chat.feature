@surface.claude-code @surface.openai-codex
Feature: Approve reviewed scenarios in the existing chat

  @scenario-approval.TBU1.NXRMKV.R1
  Rule: scenario-approval.TBU1.NXRMKV.R1 — A direct answer accepts the decision the builder just saw

    @demo
    Scenario Outline: Approve the corrected behavior in the same chat
      Given independent review rejected a draft that omitted what happens after a denied retry
      And the corrected set has since cleared independent review
      And the builder paused the chat after seeing the prepared question "<question>"
      When the builder resumes the same chat and replies "<answer>" directly to the outstanding question
      Then the chat confirms that the corrected local retry behavior was approved
      And the ticket records exactly one acceptance for that version
      And its transcript shows exactly one approval question, after the corrected set's review receipt
      And that question showed the denied-retry behavior, the local-only limitation, and that approval opens planning
      And the builder can start planning that version

      Examples:
        | question                                       | answer   |
        | Approve the local retry rule and start planning? | Approve. |
        | Ready to plan with the reviewed local retry rule? | go      |
        | Shall we use this local retry rule for planning?  | yes     |
        | Approve the local retry rule and start planning? | approved |
        | Ready to plan with the reviewed local retry rule? | do it   |

    @rejection
    Scenario Outline: Only the prepared question can receive a decision
      Given the reviewed local retry behavior is awaiting approval
      And the chat shows <presentation>
      When the builder replies "go"
      Then the ticket has zero acceptances and planning stays blocked
      And the builder must see a freshly prepared approval question before an answer can count

      Examples:
        | presentation |
        | an edited version of the prepared question |
        | the prepared question followed by a question about opening the report |
        | a quotation of a previous approval question with no current request |

    @rejection
    Scenario Outline: An unanswered question from an earlier installation still recognizes its full reply
      Given the earlier installation presented an approval question that is still current after upgrade
      When the builder replies with the old full phrase containing <review ID>
      Then the ticket has <count> acceptances for that question
      And planning is <state>

      Examples:
        | review ID                  | count | state   |
        | the ID from that question  | one   | allowed |
        | an ID from a different set | zero  | blocked |

    @rejection
    Scenario: An approval answering a different question grants no scenario decision
      Given a reviewed scenario question is outstanding
      And the current chat question asks whether to open the review report
      When the builder answers "approve" to opening the report
      Then the reviewed scenarios still await a human decision before planning

    @rejection
    Scenario: A conditional approval asks for a change
      Given the builder has been asked to approve a cleared set that allows one retry
      When the builder replies "approve, but allow two retries"
      Then the chat takes up the request for two retries
      And the ticket has zero acceptances and planning is still waiting

    Scenario: Recover the outstanding question in a replacement chat
      Given a reviewed question was presented in a chat the builder can no longer use
      And the builder asks to see the pending decision in the replacement chat
      And the replacement chat shows the outstanding question exactly once
      And a late "approve" has arrived from the original chat
      When the builder replies "approve" directly to the question in the replacement chat
      Then the only recorded acceptance is the builder's reply in the replacement chat
      And the late reply from the original chat recorded zero decisions

    @rejection
    Scenario: Opening a second chat leaves the original question with its owner
      Given the original chat showed the reviewed approval question
      And the builder opened the same ticket in a second chat without requesting the decision
      And the builder said "go" there
      When the builder returns to the original question and replies "approved"
      Then the second chat's transcript contains no approval question
      And its "go" recorded zero acceptances
      And the ticket records exactly one acceptance from the original chat and planning can begin

    @rejection
    Scenario: An agent quoting the approval word cannot accept its own work
      Given the chat is waiting for the builder's decision on a cleared scenario set
      When the agent sends a chat message quoting "approve" without a reply from the builder
      Then the ticket has zero scenario acceptances and planning stays blocked

    @rejection
    Scenario Outline: A failed recording tells the builder how to retry
      Given the builder has seen the cleared scenarios and their approval question
      And the project <failure>
      When the builder replies "approve"
      Then the chat explains <reason> and invites a retry once the problem is resolved
      And the chat withholds confirmation of acceptance
      And the chat says planning is waiting and the builder cannot start planning

      Examples:
        | failure                                           | reason                              |
        | cannot write the decision                         | the approval could not be saved     |
        | writes the decision but cannot verify it on readback | the saved approval could not be verified |

    Scenario Outline: Retry an approval after recording recovers
      Given the builder's first approval of the current set <failure>
      And the chat still shows that decision as unanswered
      And the project can now save and verify the decision
      When the builder replies "approve" again to the same question
      Then the chat confirms one saved acceptance for that version
      And the ticket contains exactly one acceptance for that version
      And planning can proceed with that acceptance

      Examples:
        | failure                               |
        | could not be saved                    |
        | was saved but could not be verified   |

  @scenario-approval.TBU1.NXRMKV.R2
  Rule: scenario-approval.TBU1.NXRMKV.R2 — Ask again only when the decision needs the builder

    Scenario: Reuse an exact accepted version after a fresh review
      Given the builder accepted the local-only scenarios and has made no correction since
      And the agent discarded its own unrequested revision and restored the exact approved files, scope, exclusions and limitations
      When the builder reopens the ticket after independent review clears the restored version under a new review ID
      Then planning can proceed on the restored version with the original acceptance
      And the builder sees no new approval question

    @rejection
    Scenario: A stale reply cannot authorize a broader scope
      Given the builder has seen an approval question limited to local runs
      And a revised scope including hosted runs has cleared review before the builder answers
      When the builder replies "approve" to the local-only question
      Then planning for the broader scope still requires a fresh answer
      And that reply records no acceptance for either version
      And the chat explains that hosted runs would now be covered before asking for that answer

    @rejection
    Scenario Outline: A change within the same scope needs a new decision
      Given the builder accepted the local-only retry scenarios
      And the local-only scope is unchanged
      When independent review clears a revision whose only difference is <change>
      Then the chat explains <consequence> before asking for a fresh decision
      And the earlier acceptance cannot open planning for the revision

      Examples:
        | change                              | consequence                                |
        | an example now allows two retries   | a second retry would now be allowed        |
        | a new limitation excludes offline use | the builder must be online to retry      |
        | the removal of the read-only exclusion | retrying read-only tasks would now be covered |

    @rejection
    Scenario Outline: Planning waits for current clearance despite identical files
      Given the builder previously accepted a set whose files are unchanged
      When the fresh independent review is <review state>
      Then planning is blocked without an approval question
      And the builder sees <explanation>

      Examples:
        | review state                                     | explanation                                    |
        | still pending                                    | that the current review is still running       |
        | rejecting because denied retries advance tickets | the finding that denied retries advance tickets |

    @rejection
    Scenario Outline: Restoring old files cannot undo the builder's later decision
      Given the builder accepted a set and later said "<decision>"
      When the original set is restored and cleared again
      Then planning waits for the builder to answer a new question about the restored set

      Examples:
        | decision                                 |
        | withdraw my approval for these scenarios |
        | change the retry limit to two            |

    @rejection
    Scenario: Missing evidence requires a new decision
      Given the current local-only scenarios have independent clearance
      And the earlier decision cannot be verified against the scope the builder saw
      When the builder resumes the ticket
      Then the chat explains that the earlier scope cannot be confirmed and asks about the current local-only set
      And planning waits for the current decision

    Scenario: Confirming an approved behavior keeps planning open
      Given one retry has current independent clearance and the builder's approval
      When the builder says "one retry is fine"
      Then planning proceeds with one retry under the original approval without another question

    Scenario: A tentative change pauses planning for one focused question
      Given one retry has current independent clearance and the builder's approval
      When the builder says "maybe two retries?"
      Then planning waits with exactly one question asking whether to keep one retry or change to two
      And the ticket still records only the original approval

    Scenario Outline: Resolve a tentative change in the same conversation
      Given planning is waiting on whether to keep the approved one retry or change to two
      And the original one-retry behavior still has current independent clearance
      When the builder answers "<answer>"
      Then <outcome>

      Examples:
        | answer      | outcome                                                                    |
        | keep one    | planning proceeds on the original approval without another signoff         |
        | make it two | the old approval retires and two retries need review and a fresh decision  |
