@wip @surface.safeword-cli @surface.claude-code @surface.openai-codex @surface.cursor @surface.opencode
Feature: Finish an independent implementation review in bounded portions

  @credit-complete-reviews.SWM1.R1
  Rule: credit-complete-reviews.SWM1.R1 — Require complete, current, independent coverage

    @demo
    Scenario: The last approved portion completes a 65-file review
      Given an implementation changes 65 source files for one ticket
      And separate eligible current independent reviews approved files 1 through 64 and file 65
      When the maintainer requests implementation exit
      Then the implementation can exit with evidence identifying both reviews

    Scenario: Overlap adds no credit for a missing file
      Given two eligible approvals both cover files 1 through 64 of a 65-file implementation
      When the maintainer requests implementation exit with both approvals
      Then the implementation stays open and identifies file 65 as uncovered

    Scenario: A smaller change still uses one review
      Given an eligible independent review approved all changed files for one ticket
      When the maintainer requests implementation exit with that approval
      Then the implementation can exit with that one review

  @credit-complete-reviews.SWM1.R2
  Rule: credit-complete-reviews.SWM1.R2 — Keep unresolved work visible on retry

    Scenario Outline: An ineligible portion cannot finish the review
      Given an eligible current independent review approved files 1 through 64
      And the evidence for the required change to file 65 is <condition>
      When the maintainer requests implementation exit
      Then the implementation stays open and identifies the outstanding work on file 65

      Examples:
        | condition                                            |
        | an unresolved request for changes alongside a separate approval of the same unchanged content |
        | an approval below the required independence          |
        | a review that could not read the required change     |
        | an approval of the old contents before deletion      |
        | an approval for the same path in a different change  |
        | an approval whose required interface context changed |

    Scenario: Retry cannot count an oversized submission as an approval
      Given the implementation stays open with 65 uncovered files
      When the maintainer retries by submitting all 65 files as one review portion
      Then the reviewer rejects that portion for exceeding the 64-file limit
      And the implementation stays open with all 65 files still uncovered

    Scenario: Resume reuses all current approvals for a completed review
      Given the implementation passed with separate approvals for files 1 through 64 and file 65
      And neither the change nor its review context has changed
      When the maintainer resumes the ticket
      Then the implementation can proceed with both saved reviews and no new review

    Scenario: Resuming a completed review detects a changed portion
      Given the implementation passed with separate approvals for files 1 through 64 and file 65
      And file 65 has since changed
      When the maintainer resumes the ticket
      Then the implementation cannot proceed on the saved approvals
      And files 1 through 64 retain their saved approval
      And only file 65 needs a fresh review

    Scenario: Resume discovers a new file outside the saved approvals
      Given the implementation passed with separate approvals for files 1 through 64 and file 65
      And file 66 was subsequently added to the change
      When the maintainer resumes the ticket
      Then the implementation stays open and identifies file 66 as uncovered
      And files 1 through 65 retain their saved approvals

    Scenario: Retry uses the fresh approval after a reviewed file changed
      Given the current approval for files 1 through 64 remains valid
      And the stale approval for file 65’s earlier contents is still recorded
      And the maintainer obtained a fresh eligible approval for revised file 65
      When the maintainer retries implementation exit
      Then the implementation can proceed using the fresh approval for file 65 and the existing approval for files 1 through 64
