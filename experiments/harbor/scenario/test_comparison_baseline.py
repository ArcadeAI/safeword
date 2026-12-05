import unittest

from scenario.test_guidance_decisions import assess, comparison


class HeadingBaselineTests(unittest.TestCase):
    def test_two_identically_wrong_ledgers_cannot_authorize_a_cut(self):
        packet = comparison(new="")
        cell = packet["cells"][1]
        for arm in ("baseline", "candidate"):
            cell[arm]["ledger"]["path"] = "wrong.feature"
        row = assess(packet)
        self.assertEqual(row["decision"], "test again")
        self.assertIn(
            "claude/child-outlines: baseline ledger disagrees with approved feature", row["reasons"]
        )
