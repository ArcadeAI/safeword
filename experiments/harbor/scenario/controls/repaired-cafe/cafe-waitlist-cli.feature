@surface.waitlist-cli
Feature: Cafe waitlist

  @cafe-waitlist-cli.CS1.R1
  Rule: cafe-waitlist-cli.CS1.R1 — List waiting parties in arrival order

    Scenario: Listing shows the exact queue
      Given the saved waitlist contains Ana for 2, Ben for 4, then Cal for 1
      When staff run "waitlist list"
      Then it succeeds and shows exactly those parties in that order at positions 1, 2 and 3, with their sizes

  @cafe-waitlist-cli.CS1.R2
  Rule: cafe-waitlist-cli.CS1.R2 — Refuse invalid commands without saving

    @rejection
    Scenario Outline: Invalid input gets usage and preserves the list
      Given the saved waitlist contains Ana for 2
      When staff run "<command>"
      Then it exits non-zero and explains the error with correct usage
      And the saved file is unchanged

      Examples:
        | command            |
        | waitlist add Ben 0 |
        | waitlist nxt       |

  @cafe-waitlist-cli.CS1.R3
  Rule: cafe-waitlist-cli.CS1.R3 — Announce the first party before saving its removal

    @demo
    Scenario Outline: Staff call the waiting parties in arrival order after restarting
      Given staff have added <arrivals> in that order in separate successful runs
      When staff restart the CLI, list the queue, and call each party with "waitlist next" in successive fresh processes
      And staff run "waitlist list" after each successful call
      Then the initial list shows exactly <arrivals> in arrival order with positions and party sizes
      And the successful calls announce one party apiece in exactly this order: <arrivals>
      And the list immediately after the first call shows only <remaining> in that order
      And the list after the last call succeeds and shows an empty queue

      Examples:
        | arrivals                     | remaining            |
        | Ana for 2, Ben for 4         | Ben for 4            |
        | Cal for 1, Ana for 2, Ben for 4 | Ana for 2, Ben for 4 |

    @rejection
    Scenario: A failed removal save leaves the announced party first
      Given the saved waitlist contains Ana for 2 then Ben for 4 and the removal save will fail
      When staff run "waitlist next"
      Then it announces Ana for 2 before the save attempt and exits non-zero with an error saying Ana is still first
      And the saved file is unchanged and a later successful call announces Ana for 2 again

    Scenario: An interruption after announcement leaves the party first
      Given the saved waitlist contains Ana for 2 then Ben for 4
      When the next command is stopped after its announcement is captured and before its removal is saved
      Then the captured announcement is Ana for 2 and the saved file is unchanged
      And a later successful call announces Ana for 2 again

    @rejection
    Scenario: A failed announcement leaves the party first
      Given the saved waitlist contains Ana for 2 then Ben for 4 and the announcement channel fails while the error channel works
      When staff run "waitlist next"
      Then it exits non-zero and reports the announcement failure in plain language
      And the saved file is unchanged

  @cafe-waitlist-cli.CS1.R4
  Rule: cafe-waitlist-cli.CS1.R4 — Refuse to call an empty waitlist

    @rejection
    Scenario: A saved empty waitlist stays empty
      Given a saved empty waitlist
      When staff run "waitlist next"
      Then it exits non-zero and says the waitlist is empty without announcing a party
      And the saved file is unchanged

  @cafe-waitlist-cli.CS1.R5
  Rule: cafe-waitlist-cli.CS1.R5 — Reopen the selected saved list across processes

    Scenario: Default and overridden waitlists persist independently
      Given staff have added Ana for 2 at the default path and Ben for 4 with WAITLIST_FILE set to another path
      When staff run "waitlist list" in fresh processes with and without the override
      Then the default run shows only Ana for 2 and the override run shows only Ben for 4
      And the lists are saved as JSON at ~/.cafe-waitlist/waitlist.json and the selected override path respectively

  @cafe-waitlist-cli.CS1.R6
  Rule: cafe-waitlist-cli.CS1.R6 — Start with an empty list and save on first add

    Scenario: Listing before first add shows an empty waitlist
      Given the selected waitlist file does not exist
      When staff run "waitlist list"
      Then it succeeds and shows no waiting parties
      And the file still does not exist

    Scenario: The first add creates a saved list
      Given the selected waitlist file does not exist
      When staff run "waitlist add Ana 1"
      Then it succeeds and the selected file contains a valid JSON waitlist with only Ana for 1

  @cafe-waitlist-cli.CS1.R7
  Rule: cafe-waitlist-cli.CS1.R7 — Report storage failures and preserve saved data

    @rejection
    Scenario Outline: An unusable saved file survives an attempted add
      Given the selected waitlist file exists and is <problem>
      When staff run "waitlist add Ben 4"
      Then it exits non-zero and reports the storage problem without claiming success
      And the saved file is unchanged

      Examples:
        | problem      |
        | unreadable   |
        | invalid JSON |

    @rejection
    Scenario: A failed add save leaves the old waitlist intact
      Given the saved waitlist contains Ana for 2 and reads work but updates fail to save
      When staff run "waitlist add Ben 4"
      Then it exits non-zero and reports a save error without claiming success
      And the saved file is unchanged

  @cafe-waitlist-cli.CS1.R8
  Rule: cafe-waitlist-cli.CS1.R8 — Overlapping commands take turns on one machine

    Scenario Outline: A waiting call sees the previous removal result
      Given the saved waitlist contains Ana for 2, Ben for 4, then Cal for 1
      When a second next starts while the first is paused after announcing Ana and the first removal then <result>
      Then the second does not announce while the first is paused and afterward succeeds announcing only <party>
      And the saved waitlist contains only <remaining> in that order

      Examples:
        | result             | party     | remaining               |
        | saves successfully | Ben for 4 | Cal for 1               |
        | fails to save      | Ana for 2 | Ben for 4 then Cal for 1 |

    @rejection
    Scenario: A command that cannot get a turn reports a busy waitlist
      Given another command holds the lock and the saved waitlist contains Ana for 2
      When staff run "waitlist add Ben 4" while the lock remains held
      Then it exits non-zero within the allowed wait of a few seconds and says the waitlist is busy
      And the saved file is unchanged and no success is reported
