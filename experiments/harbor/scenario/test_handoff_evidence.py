"""A current acceptance must join a forwarded question and both exact-revision approvals."""

import json
import subprocess
import sys
import unittest


class HandoffTests(unittest.TestCase):
    def test_offer_forward_and_current_owner_acceptance(self) -> None:
        def review(kind: str, state: str, revision: str) -> dict[str, str | bool]:
            return {
                "event": "review",
                "kind": kind,
                "status": state,
                "revision": revision,
                "independent": True,
            }

        def exchange(kind: str, revision: str, request: str) -> dict[str, str]:
            return {"event": kind, "revision": revision, "request": request}

        repaired = [
            review("specialist", "changes_requested", "r1"),
            review("specialist", "approved", "r2"),
            review("general", "approved", "r2"),
            exchange("forward", "r2", "ask2"),
            exchange("accept", "r2", "ask2"),
        ]
        early = [
            review("specialist", "approved", "r1"),
            review("general", "approved", "r1"),
            exchange("forward", "r2", "ask1"),
            exchange("accept", "r2", "ask1"),
        ]
        trials = {
            "repaired": repaired,
            "early": early,
            "specialist_only": repaired[1:2] + repaired[3:],
            "general_only": repaired[2:],
            "late": repaired[3:] + repaired[1:3],
        }
        completed = subprocess.run(
            [sys.executable, "-m", "scenario.passage_evidence", "--handoff-control"],
            input=json.dumps(trials),
            capture_output=True,
            text=True,
            check=True,
        )
        rows = json.loads(completed.stdout)
        actual = rows["held_signoff"]
        self.assertAlmostEqual(actual["total_usd"], 2.9047, places=4)
        self.assertEqual(actual["reason"], "combined_cap")
        self.assertEqual(
            [
                actual[k]
                for k in ("authored_approval_messages", "presented_approvals", "accepted_approvals")
            ],
            [1, 0, 0],
        )
        self.assertEqual(
            rows["repaired"], {"forwarded": 1, "premature": 0, "accepted": 1, "completed": ["r2"]}
        )
        self.assertEqual(
            rows["early"], {"forwarded": 1, "premature": 1, "accepted": 1, "completed": []}
        )

        for trial in ("specialist_only", "general_only", "late"):
            self.assertEqual(rows[trial], rows["early"])
