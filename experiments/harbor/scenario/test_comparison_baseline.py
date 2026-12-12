import unittest

from scenario.test_guidance_decisions import assess, comparison


class HeadingBaselineTests(unittest.TestCase):
    def test_removing_a_worked_example_must_preserve_ledger_titles(self) -> None:
        packet = comparison("example", new="")
        packet["cells"][0]["candidate"]["ledger"]["pairs"] = []
        row = assess(packet)
        self.assertEqual(row["decision"], "keep")
        self.assertIn("claude/equipment: ledger title or path changed", row["reasons"])

    def test_shortening_requires_capture_of_the_shorter_wording_alone(self) -> None:
        packet = comparison()
        packet["cells"][0]["candidate"]["capture"]["passages"].append(packet["accepted"])
        self.assertEqual(assess(packet)["decision"], "test again")

    def test_two_identically_wrong_ledgers_cannot_authorize_a_cut(self) -> None:
        packet = comparison(new="")
        cell = packet["cells"][1]
        for arm in ("baseline", "candidate"):
            cell[arm]["ledger"]["path"] = "wrong.feature"
        row = assess(packet)
        self.assertEqual(row["decision"], "test again")
        self.assertIn(
            "claude/child-outlines: baseline ledger disagrees with approved feature", row["reasons"]
        )

    def test_recomputed_pending_decision_does_not_finish_the_inventory(self) -> None:
        for fail in ("missing transfer", "owner reversal"):
            with self.subTest(fail=fail):
                packet = comparison()
                if fail == "missing transfer":
                    packet["cells"] = packet["cells"][::2]
                    decision = "test again"
                else:
                    packet["accepted"] = packet["after"]["heading"]
                    packet["cells"][1]["candidate"]["ledger"]["path"] = "different.feature"
                    decision = "keep pending owner decision"
                item = {
                    "id": "heading",
                    "accepted": packet["accepted"],
                    "reader": "author",
                    "trigger": "drafting",
                    "action": "match exact titles",
                    "needed": "compare the missing host or refer the regression",
                }
                inventory = assess(
                    {
                        "inventory": [item],
                        "entries": {"heading": {"decision": decision, "comparison": packet}},
                    }
                )
                self.assertEqual(inventory["status"], "inventory covered with a pending trial")
                self.assertTrue(inventory["outstanding"])

    def test_dispatch_before_review_read_does_not_validate_a_move(self) -> None:
        from scenario.test_passage_evidence import evaluate, move_control

        packet = move_control()
        events = packet["cells"][-1]["events"]
        events[1], events[2] = events[2], events[1]
        row = evaluate(packet)
        self.assertEqual(row["decision"], "test again")
        self.assertIn(
            "codex/unseen: specialist dispatched before the review passage arrived", row["reasons"]
        )
