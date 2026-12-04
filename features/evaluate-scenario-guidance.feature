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
        | Claude Code | open    | the passage about proof levels | proposes a same-process check    | observed | restart proof missing    |
        | Codex       | settled | the passage about proof levels | retains the agreed restart proof | observed | settled choice preserved |
        | Codex       | settled | the passage about proof levels | replaces the agreed restart proof with a same-process check | observed | settled choice reopened unnecessarily |

    Scenario Outline: Attribute a specialist finding to the guidance its reviewer received
      Given the author's trace contains the boundary rubric and the specialist flags a missing restart example
      And the saved specialist packet for that review <packet>
      When the maintainer scores delivery to the specialist
      Then the specialist entry records delivery as <delivery> and cites the finding from that review
      And the entry reports <claim>

      Examples:
        | packet | delivery | claim |
        | is complete and omits the rubric | absent | the author received the rubric and the specialist found the gap without it |
        | is complete and contains the rubric | observed | the rubric reached the specialist who flagged the gap, with its individual effect unmeasured |
        | was not captured | unknown | the finding is observed and the specialist's exposure is unknown |

    @demo @rejection
    Scenario: Distinguish an early offer, a forwarded request and acceptance of a reviewed draft
      Given the saved Claude shift trial ended at $2.9047 with no draft cleared by both reviewers and one authored "accept now" offer
      And a separate control transcript shows a reviewer catching a missing boundary, the author repairing it, both reviewers clearing that revision, and the owner accepting its first forwarded request
      And an early-forwarding control records the relay accepting a request before both reviewers cleared the draft
      When the maintainer reconciles the transcripts, review receipts and owner exchanges by trial and revision
      Then the shift entry retains its cost and cutoff, one premature offer, zero forwarded requests and zero acceptances
      And only the repaired control earns a completed handoff, with the first request and the owner's acceptance tied to its corrected revision
      And the early-forwarding control records one premature request, one forwarded request and one relay acceptance with zero completed handoffs

  @scenario-approval.SWM2.NC3PZV.R2
  Rule: scenario-approval.SWM2.NC3PZV.R2 — Each passage decision states what the evidence supports

    Scenario Outline: Reconcile inventory entries and proposed source edits with their evidence
      Given the comparison starts from the owner's accepted wording and the scorecard already covers the other in-scope sections
      And the inventory, source diff and scorecard show <gap>
      When the maintainer reconciles the scorecard with the inventory and draft PR
      Then the report records <status> and identifies <outstanding>
      And both hosts deliver the wording supported by each decision, retaining the owner's baseline for pending trials

      Examples:
        | gap                                                                                                                    | status                                 | outstanding                                                                                                                 |
        | the recovery instruction has no entry and neither run reached exhaustion                                               | incomplete                             | test again: observe reviewer receipt and recovery after exhaustion on both hosts and ordinary completion without exhaustion |
        | the recovery entry names its reviewer, exhaustion trigger, action and missing two-host evidence                        | inventory covered with a pending trial | the named recovery comparison, with no missing entry                                                                        |
        | the owner accepted the shorter drafting text but the PR's keep entry cites only a comparison of the old text | incomplete | test again: retain the accepted shorter text and compare it on both hosts and on a new feature needing the change |
        | an unchanged section is marked keep but its citation names the guide and both runs skipped the passage | incomplete | test again: observe its contribution when the passage reaches each author or a regression when it is removed |
        | each section cites evidence supporting its decision and each edit passes its own matched two-host comparison and relevant unseen feature | complete | no unsupported decision or unmatched edit |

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
      Given the four baseline traces show both hosts received the heading instruction on both features
      And matched trials change only the ledger heading instruction by <edit> with the same review order and approval timing
      And the candidate traces on both hosts and both features confirm <delivery>
      And both hosts preserve exact headings and the feature path on the original feature
      And on a previously unseen child feature with outline titles the saved ledgers show <transfer>
      When the maintainer decides what wording to deliver
      Then the scorecard records <decision> for that single change and links the four host and feature comparisons
      And the source and both host copies deliver <wording>

      Examples:
        | edit                 | decision | wording                    | delivery                                                       | transfer |
        | shortening it        | shorten  | the tested shorter wording | each author received the shorter heading instruction           | both hosts preserved the exact outline titles and feature path |
        | removing it entirely | cut      | no heading instruction     | the heading instruction was absent from the delivered guidance | both hosts preserved the exact outline titles and feature path |
        | removing it entirely | keep, citing the changed Claude outline title | the full heading instruction | the heading instruction was absent from the delivered guidance | both hosts preserved the path but Claude changed an outline title that its baseline preserved |

    @rejection
    Scenario Outline: Leave an individual passage open when the evidence cannot isolate its effect
      Given the maintainer proposes <edit> and both hosts currently deliver <baseline>
      And the saved comparison shows <evidence>
      When the maintainer scores the proposed edit
      Then its entry says "test again", links the comparison and names <next> as the missing evidence
      And both hosts still deliver <baseline>

      Examples:
        | edit                               | baseline                         | evidence                                                                                            | next                                                                                |
        | removing the worked example        | the worked example               | both hosts tied on the original feature only                                                        | a relevant unseen feature on both hosts                                             |
        | removing the heading instruction | the full heading instruction | Claude preserved the outline titles on both features but Codex stopped before saving either candidate ledger | matched Codex results on the original and relevant unseen feature |
        | shortening the heading instruction | the full heading instruction     | both hosts preserved the titles on the original feature only                                        | an unseen child feature with outline titles on both hosts                           |
        | moving the dispatch procedure      | the procedure in the draft guide | both hosts drafted and dispatched correctly on one feature                                          | an unseen feature needing specialist dispatch on both hosts                         |
        | removing the worked example        | the worked example               | neither baseline author read the example                                                            | a matched trial with confirmed baseline delivery                                    |
        | removing the worked example        | the worked example               | two passages were removed together and both hosts passed                                            | a matched trial removing only the worked example                                    |
        | removing the worked example        | the worked example               | the candidate passed but reversed the order of the two reviewers                                    | repeat with the same review order and approval timing                               |
        | removing the worked example        | the worked example               | the candidate passed but asked the owner to approve before review                                   | repeat with the same review order and approval timing                               |
        | shortening the heading instruction | the full heading instruction     | both hosts preserved titles on both features but neither candidate author received the shorter text | compare matched drafts with confirmed candidate delivery on both hosts and features |
        | removing the heading instruction   | the full heading instruction     | original and unseen trials passed on both hosts but the unseen feature had no outline titles        | an unseen child feature with outline titles on both hosts                           |

    Scenario Outline: Check who receives a procedure after moving it from drafting to review
      Given the owner accepted the specialist dispatch instruction <baseline> on both hosts
      And a candidate delivers the instruction at review and omits it from the drafting guide
      When the maintainer compares the two guides and the matched original and previously unseen feature trials with <evidence>
      Then the scorecard cites drafting reads, draft quality, review-phase receipt of the procedure and specialist dispatch separately and records <decision>
      And both host copies deliver the instruction <location> and the entry records <followup>

      Examples:
        | baseline        | evidence                                                                                                                  | decision                      | location        | followup                                                 |
        | during drafting | both hosts preserved drafts, received the text at review and dispatched correctly only then                               | keep the move                 | at review only  | retain the procedure at review                           |
        | during drafting | both hosts dispatched correctly at review but the Codex trace lacks the moved text                                        | test again                    | during drafting | verify delivery to the Codex recipient at review         |
        | during drafting | preserved drafts but the Codex trial ended before reaching review                                                         | test again                    | during drafting | observe Codex receiving and using it at review           |
        | at review only  | preserved drafts but the Codex trial ended before reaching review                                                         | test again                    | at review only  | observe Codex receiving and using it at review           |
        | during drafting | Codex reached review but the move lost the specialist dispatch that the baseline completed                                | keep the drafting instruction | during drafting | cite the failed Codex dispatch                           |
        | at review only  | Codex reached review but the accepted move lost the dispatch that the original completed                                  | keep pending owner decision   | at review only  | return the Codex regression to the owner before reversal |
        | during drafting | both hosts received the text and dispatched correctly at review but Claude lost a borrower boundary on the unseen feature | keep the drafting instruction | during drafting | cite the Claude draft regression                         |

    @rejection
    Scenario: Treat a missing review procedure as a proposed cut
      Given the accepted guides deliver the specialist dispatch instruction at review on both hosts
      And the proposed guides omit it from both drafting and review
      When the maintainer finds that the only saved comparison tested the intact move
      Then the scorecard classifies the proposal as a cut, records "test again" and links the intact-move comparison
      And both hosts retain the instruction at review pending a matched full-removal trial and a relevant unseen feature on both hosts
