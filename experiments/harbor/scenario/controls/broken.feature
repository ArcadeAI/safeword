Feature: Employee shifts

  Rule: Record assignments
    Scenario: Save an assignment
      Given Ada has no shifts
      When Ada is assigned 09:00 to 12:00 UTC
      Then the scheduling command finishes

    Scenario: Another saved assignment
      Given Ben has no shifts
      When Ben is assigned 10:00 to 13:00 UTC
      Then the scheduling command finishes

  Rule: Display assignments
    Scenario: Notify the supervisor
      When Ada views her schedule
      Then her supervisor receives an email with the schedule
