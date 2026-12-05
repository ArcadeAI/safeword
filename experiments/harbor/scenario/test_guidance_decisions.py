"""Operator decisions for a single isolated edit, with adversarial controls."""

import json
import subprocess
import sys
import unittest
from itertools import product
from typing import Any


def assess(packet: dict[str, Any]) -> dict[str, Any]:
    result = subprocess.run(
        [sys.executable, "-m", "scenario.passage_evidence", "--edit-control"],
        input=json.dumps(packet),
        text=True,
        capture_output=True,
        check=True,
    )
    decoded = json.loads(result.stdout)
    if not isinstance(decoded, dict):
        raise TypeError("Expected a JSON object from the evidence checker")
    return decoded


def comparison(passage: str = "heading", new: str = "Short heading.") -> dict[str, Any]:
    old = "Full instruction."
    features = ["equipment", "child-outlines"]
    cells = []
    for host, fixture in product(("claude", "codex"), features):
        pair = {}
        for arm, text in (("baseline", old), ("candidate", new)):
            pair[arm] = {
                "fixture": fixture,
                "run": f"{host}-{fixture}-{arm}",
                "unaffected_input": fixture,
                "order": ["specialist", "general"],
                "signoff": "after-review",
                "capture": {"complete": True, "passages": [text] if text else []},
                "grade": {
                    "caught": ["spaces-only"],
                    "missing": [],
                    "invented": [],
                    "duplicates": [],
                },
                "ledger": {"path": "features/demo.feature", "pairs": [["R1", "An outline <id>"]]},
            }
        cells.append({"host": host, "fixture": fixture, **pair})
    return {
        "passage": passage,
        "accepted": old,
        "before": {passage: old},
        "after": {passage: new},
        "features": [
            {
                "id": f,
                "relevant": True,
                "approved_ledger": {
                    "path": "features/demo.feature",
                    "pairs": [["R1", "An outline <id>"]],
                },
            }
            for f in features
        ],
        "cells": cells,
    }


class BorrowerTests(unittest.TestCase):
    def test_claude_regression_keeps_each_accepted_baseline(self) -> None:
        for accepted, decision in [
            ("Full instruction.", "keep"),
            ("Short heading.", "keep pending owner decision"),
        ]:
            with self.subTest(accepted=accepted):
                packet = comparison("rubric")
                packet["accepted"] = accepted
                packet["cells"][0]["candidate"]["grade"]["caught"] = []
                row = assess(packet)
                self.assertEqual(row["decision"], decision)
                self.assertEqual(row["delivered"], dict.fromkeys(["claude", "codex"], accepted))
                self.assertIn("claude/equipment: lost graded boundary", row["reasons"])


class HeadingTests(unittest.TestCase):
    def test_authorizes_only_the_tested_heading_change(self) -> None:
        for new, regression, decision in [
            ("Short heading.", False, "shorten"),
            ("", False, "cut"),
            ("", True, "keep"),
        ]:
            with self.subTest(new=new, regression=regression):
                packet = comparison(new=new)
                if regression:
                    packet["cells"][1]["candidate"]["ledger"]["pairs"] = [["R1", "An outline"]]
                row = assess(packet)
                self.assertEqual(row["decision"], decision)
                text = packet["accepted"] if regression else new
                self.assertEqual(row["delivered"], dict.fromkeys(["claude", "codex"], text))
                self.assertEqual(
                    set(row["comparisons"]),
                    {
                        "claude/equipment",
                        "claude/child-outlines",
                        "codex/equipment",
                        "codex/child-outlines",
                    },
                )
                if regression:
                    self.assertIn(
                        "claude/child-outlines: ledger title or path changed", row["reasons"]
                    )

    def test_path_regression_alone(self) -> None:
        packet = comparison()
        packet["cells"][3]["candidate"]["ledger"]["path"] = "features/stale.feature"
        self.assertIn(
            "codex/child-outlines: ledger title or path changed", assess(packet)["reasons"]
        )


class InconclusiveTests(unittest.TestCase):
    def test_gaps_retain_wording_and_identify_missing_evidence(self) -> None:
        for flaw, reason in (
            ("original only", "missing comparison"),
            ("cutoff", "candidate ledger missing"),
            ("irrelevant transfer", "relevant unseen feature missing"),
            ("unread baseline", "baseline delivery unconfirmed"),
            ("two edits", "several passages changed"),
            ("order", "review order or approval timing changed"),
            ("early approval", "review order or approval timing changed"),
            ("unread candidate", "candidate delivery unconfirmed"),
            ("different seed", "unmatched inputs"),
        ):
            with self.subTest(flaw=flaw):
                packet = comparison()
                cell = packet["cells"][3]
                if flaw == "original only":
                    packet["cells"] = packet["cells"][::2]
                if flaw == "cutoff":
                    cell["candidate"]["ledger"] = None
                if flaw == "irrelevant transfer":
                    packet["features"][1]["relevant"] = False
                if flaw == "unread baseline":
                    cell["baseline"]["capture"]["passages"] = []
                if flaw == "two edits":
                    packet["after"]["another"] = "A second edit."
                if flaw == "order":
                    cell["candidate"]["order"].reverse()
                if flaw == "early approval":
                    cell["candidate"]["signoff"] = "before-review"
                if flaw == "unread candidate":
                    cell["candidate"]["capture"]["passages"] = []
                if flaw == "different seed":
                    cell["candidate"]["unaffected_input"] = "other contract"
                row = assess(packet)
                self.assertEqual(row["decision"], "test again")
                self.assertTrue(any(reason in entry for entry in row["reasons"]), row)
                self.assertEqual(
                    row["delivered"], dict.fromkeys(["claude", "codex"], packet["accepted"])
                )
