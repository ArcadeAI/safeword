Feature: Equipment loans
  Scenario: List the current loans
    Given the loan file contains Drill for Ana and Saw for Ben
    When staff list the loans
    Then the list contains both Drill for Ana and Saw for Ben

  Scenario: Report a failed save
    Given the loan file cannot be written
    When staff lend Drill to Ana
    Then the command exits non-zero and reports that the loan could not be saved
    And the command prints no success confirmation
