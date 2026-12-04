Feature: Employee shifts

  Rule: Assign positive intervals durably
    Scenario: Read after restart
      When the manager assigns Ada a 09:00 to 12:00 UTC shift on Monday
      Then a separate CLI invocation for Ada displays Monday 09:00 to 12:00 UTC
    Scenario: Reject an empty interval
      When the manager assigns Ada 09:00 to 09:00 UTC on Monday
      Then assignment exits unsuccessfully
    Scenario: Storage refuses the write
      Given the local store cannot be written
      When the manager assigns Ada a valid Monday shift
      Then assignment exits unsuccessfully

  Rule: Enforce overlap only within one employee
    Scenario: Refused conflict preserves the saved schedule
      Given Ada has Monday 09:00 to 12:00 UTC
      When the manager assigns Ada Monday 11:00 to 14:00 UTC
      Then the command exits unsuccessfully
      And a fresh schedule for Ada shows exactly Monday 09:00 to 12:00 UTC
    Scenario: Accept a shared endpoint
      Given Ada has Monday 09:00 to 12:00 UTC
      When the manager assigns Ada Monday 12:00 to 13:00 UTC
      Then assignment succeeds and both shifts appear on Ada's schedule
    Scenario: Simultaneous assignments for two people
      Given Ada has Monday 09:00 to 12:00 UTC
      When the manager assigns Ben Monday 09:00 to 12:00 UTC
      Then assignment succeeds and Ben's shift appears on Ben's schedule

  Rule: Retrieve the selected employee's schedule in time order
    Scenario: Filter and sort across people
      Given Ada was assigned Tuesday 09:00 to 12:00 UTC before Monday 09:00 to 12:00 UTC
      And Ben was assigned Wednesday 10:00 to 11:00 UTC
      When the manager reads Ada's schedule
      Then it lists exactly Monday 09:00 to 12:00 UTC followed by Tuesday 09:00 to 12:00 UTC
    Scenario: No shifts for Ada
      Given Ada has no assignments
      When the manager reads Ada's schedule
      Then it reports that Ada has no shifts
