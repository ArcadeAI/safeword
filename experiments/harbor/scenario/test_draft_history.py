"""Quality must remain observable even when a delivery claim cannot be made."""

import unittest

from scenario.test_passage_evidence import evaluate, move_control


class DraftHistoryTests(unittest.TestCase):
    def test_unknown_read_does_not_hide_quality_changes_or_assign_cause(self) -> None:
        packet = move_control()
        packet["baseline"] = "at review only"
        moved = packet["cells"][5]
        moved["events"].pop(1)
        moved["grade"]["caught"] = []
        moved["first_grade"] = {
            "revision": "first-revision",
            "caught": ["boundary"],
            "missing": [],
            "inventions": [],
            "duplicates": [],
        }
        moved["lower_level"] = {"revision": moved["revision"], "covered": ["boundary"]}
        result = evaluate(packet)
        self.assertEqual(result["decision"], "test again")
        row = result["comparisons"]["claude/unseen"]["moved"]
        self.assertEqual(row["destination_read"], "unknown")
        self.assertEqual(
            row["draft_history"],
            {
                "first_revision": "first-revision",
                "final_revision": moved["revision"],
                "lost_from_gherkin": 1,
                "lost_with_lower_level_coverage": 1,
            },
        )
        self.assertIn("claude/unseen: draft regression", result["quality_differences"])
        self.assertEqual(result["quality_attribution"], "unestablished")
