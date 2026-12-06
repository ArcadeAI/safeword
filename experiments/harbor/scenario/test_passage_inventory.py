"""Omitted inventory entries, pending evidence and a substantiated keep are distinct."""

import unittest

from scenario.test_guidance_decisions import assess, comparison


class InventoryTests(unittest.TestCase):
    def test_entries_and_edits_both_require_current_evidence(self) -> None:
        for condition, expected in [
            ("omitted", "incomplete"),
            ("documented", "inventory covered with a pending trial"),
            ("old wording", "incomplete"),
            ("filename only", "incomplete"),
            ("matched", "complete"),
        ]:
            with self.subTest(condition=condition):
                packet = comparison()
                accepted = packet["accepted"]
                if condition == "old wording":
                    accepted = "Owner accepted shorter text."
                item = {
                    "id": "heading",
                    "accepted": accepted,
                    "reader": "author",
                    "trigger": "writing a ledger",
                    "action": "preserve titles",
                    "needed": "two hosts on a relevant unseen feature",
                }
                recovery = {
                    "id": "recovery",
                    "accepted": "Recover the review.",
                    "reader": "reviewer",
                    "trigger": "exhaustion",
                    "action": "resume sealed review",
                    "needed": "exhausted recovery on both hosts and ordinary completion",
                }
                rows = {"heading": {"decision": "shorten", "comparison": packet}}
                if condition == "old wording":
                    rows["heading"]["decision"] = "keep"
                required = [item]
                if condition in ("documented", "omitted"):
                    required.append(recovery)
                if condition == "documented":
                    rows["recovery"] = {"decision": "test again", "needed": recovery["needed"]}
                if condition == "filename only":
                    rows["heading"] = {"decision": "keep", "reference": "planning-guide.md"}
                report = assess({"inventory": required, "entries": rows})
                self.assertEqual(report["status"], expected)
                if condition in ("omitted", "documented"):
                    self.assertEqual(
                        report["missing"], ["recovery"] if condition == "omitted" else []
                    )
                    self.assertIn(recovery["needed"], report["outstanding"])
                    self.assertEqual(
                        report["delivered"]["recovery"],
                        dict.fromkeys(["claude", "codex"], recovery["accepted"]),
                    )
                elif condition != "matched":
                    need = (
                        "compare the accepted wording on both hosts and a relevant unseen feature"
                        if condition == "old wording"
                        else "observe contribution on both hosts or a regression after removal"
                    )
                    self.assertIn("heading: " + need, report["outstanding"])
                    self.assertEqual(
                        report["delivered"]["heading"], dict.fromkeys(["claude", "codex"], accepted)
                    )
                else:
                    self.assertEqual(report["outstanding"], [])
                    self.assertEqual(
                        report["delivered"]["heading"],
                        dict.fromkeys(["claude", "codex"], "Short heading."),
                    )
