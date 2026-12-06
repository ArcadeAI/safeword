# What the shift time-zone grades establish

The saved shift grader gave the UTC display point to every first draft, first submission and final draft. The defect it graded was displaying a shift in a different time zone. If a program mistakenly displays terminal-local time and the terminal runs in UTC, the incorrect and correct programs print the same time. An expected UTC value alone cannot distinguish them.

I compared the twelve saved features with their paired grades. None of the four first drafts or four first submissions specifies a non-UTC terminal zone. Both final Claude features do. The review-guide final uses Asia/Kolkata and America/New_York, and the drafting-guide final uses Asia/Tokyo and America/Los_Angeles. Both still require UTC output when listing shifts. Neither final Codex feature establishes a non-UTC terminal. The saved records grade scenario text. They do not demonstrate a run of a faulty CLI under a particular terminal zone.

| Measure | Four first drafts | Four first submissions | Both final Claude drafts | Both final Codex drafts |
| --- | --- | --- | --- | --- |
| Saved grader | 9/10 | 9/10 | 9/10 | 9/10 |
| Require a non-UTC terminal to credit the UTC point, hold all other grades fixed | 8/10 | 8/10 | 9/10 | 8/10 |

The stricter reading changes the absolute scores and distinguishes the hosts' final drafts. Within each host the two guide placements still tie on this check. None of the four shift runs recorded a reviewed human acceptance. The café results are a separate comparison. [Placement results and stopping reasons](../../../experiments/harbor/scenario/gate-procedure-split-scorecard.md)

To inspect the evidence, open `shift/probes.json` and the `first-observed`, `first-submitted` and `final` feature and grade pairs under each `shift/<placement>-<host>/` directory. The grade is at `result.probes.utc`. [Saved archive](../../../experiments/harbor/scenario/controls/gate-placement-transfer.tar.gz)
