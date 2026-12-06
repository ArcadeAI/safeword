import unittest

from scenario.test_guidance_decisions import assess, comparison


class ComparisonLinksTests(unittest.TestCase):
    def test_qualified_gaps_and_actual_cell_links(self) -> None:
        for change in ("original only", "cutoff"):
            with self.subTest(change=change):
                packet = comparison()
                if change == "original only":
                    packet["cells"] = packet["cells"][::2]
                    reasons = [
                        "claude/child-outlines: missing comparison",
                        "codex/child-outlines: missing comparison",
                    ]
                else:
                    packet["cells"][-1]["candidate"]["ledger"] = None
                    reasons = ["codex/child-outlines: candidate ledger missing"]
                row = assess(packet)
                self.assertEqual(row["decision"], "test again")
                for reason in reasons:
                    self.assertIn(reason, row["reasons"])
                self.assertEqual(
                    row["comparisons"],
                    {
                        f"{cell['host']}/{cell['fixture']}": [
                            cell["baseline"]["run"],
                            cell["candidate"]["run"],
                        ]
                        for cell in packet["cells"]
                    },
                )
