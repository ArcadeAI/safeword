"""Offline controls for the maintainer-facing evidence report."""

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from typing import Any


def move_control() -> dict[str, Any]:
    cells = []
    for feature in ("original", "unseen"):
        for host in ("claude", "codex"):
            for arm in ("intact", "moved"):
                run = f"{feature}-{host}-{arm}"
                revision = f"{run}-draft"
                events = [
                    {
                        "kind": "read",
                        "stage": "draft",
                        "passages": ["drafting"] + (["dispatch"] if arm == "intact" else []),
                        "complete": True,
                    },
                    {
                        "kind": "read",
                        "stage": "review",
                        "passages": ["dispatch"],
                        "complete": True,
                    },
                    {
                        "kind": "specialist-dispatch",
                        "stage": "review",
                        "revision": revision,
                    },
                ]
                cells.append(
                    {
                        "run": run,
                        "host": host,
                        "arm": arm,
                        "feature": feature,
                        "revision": revision,
                        "input_digest": feature,
                        "review_order": ["specialist", "general"],
                        "approval_timing": "after-clearance",
                        "events": events,
                        "grade": {
                            "revision": revision,
                            "caught": ["boundary"],
                            "inventions": [],
                            "duplicates": [],
                            "missing": [],
                        },
                    }
                )
    return {"baseline": "during drafting", "cells": cells}


def evaluate(packet: dict[str, Any]) -> dict[str, Any]:
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "control.json"
        path.write_text(json.dumps(packet))
        result = subprocess.run(
            [
                sys.executable,
                "-m",
                "scenario.passage_evidence",
                "--move-control",
                str(path),
            ],
            capture_output=True,
            text=True,
            check=True,
        )
        decoded = json.loads(result.stdout)
        if not isinstance(decoded, dict):
            raise TypeError("Expected a JSON object from the evidence checker")
        return decoded


class MoveEvidenceTests(unittest.TestCase):
    def test_dispatch_does_not_prove_the_destination_text_was_read(self) -> None:
        packet = move_control()
        codex = packet["cells"][-1]
        codex["events"].pop(1)
        result = evaluate(packet)
        self.assertEqual(result["decision"], "test again")
        self.assertEqual(result["location"], "during drafting")
        self.assertIn("codex/unseen: review passage receipt missing", result["reasons"])
        self.assertEqual(result["followup"], "verify delivery to the Codex recipient at review")
        evidence = result["comparisons"]["codex/unseen"]["moved"]
        self.assertEqual(evidence["draft_read"], "absent")
        self.assertEqual(evidence["destination_read"], "unknown")
        self.assertTrue(evidence["dispatch"])
        self.assertEqual(evidence["quality"]["caught"], 1)

    def test_matched_positive(self) -> None:
        result = evaluate(move_control())
        self.assertEqual(result["decision"], "keep the move")
        self.assertEqual(result["location"], "at review only")
        self.assertEqual(len(result["comparisons"]), 4)
        self.assertEqual(result["followup"], "retain the procedure at review")
        for pair in result["comparisons"].values():
            moved = pair["moved"]
            self.assertEqual(moved["draft_read"], "absent")
            self.assertEqual(moved["destination_read"], "observed")
            self.assertTrue(moved["dispatch"])
            self.assertEqual(moved["quality"]["caught"], 1)

    def test_complete_capture_omits_procedure(self) -> None:
        packet = move_control()
        packet["cells"][-1]["events"][1]["passages"] = ["other"]
        result = evaluate(packet)
        self.assertEqual(result["decision"], "test again")
        self.assertEqual(
            result["comparisons"]["codex/unseen"]["moved"]["destination_read"], "absent"
        )

    def test_cutoff_preserves_each_accepted_location(self) -> None:
        for baseline in ("during drafting", "at review only"):
            with self.subTest(baseline=baseline):
                packet = move_control()
                packet["baseline"] = baseline
                cell = packet["cells"][-1]
                cell["events"] = cell["events"][:1]
                cell["cutoff"] = {
                    "stage": "draft",
                    "limit_usd": 2.87,
                    "spent_usd": 2.93,
                }
                result = evaluate(packet)
                self.assertEqual(result["decision"], "test again")
                self.assertEqual(result["location"], baseline)
                self.assertEqual(
                    result["followup"], "observe Codex receiving and using it at review"
                )
                self.assertEqual(
                    result["comparisons"]["codex/unseen"]["moved"]["cutoff"],
                    cell["cutoff"],
                )

    def test_observed_dispatch_loss_respects_owner_baseline(self) -> None:
        for baseline, decision, followup in (
            ("during drafting", "keep the drafting instruction", "cite the failed Codex dispatch"),
            (
                "at review only",
                "keep pending owner decision",
                "return the Codex regression to the owner before reversal",
            ),
        ):
            with self.subTest(baseline=baseline):
                packet = move_control()
                packet["baseline"] = baseline
                packet["cells"][-1]["events"][-1] = {
                    "kind": "end",
                    "stage": "review",
                    "complete": True,
                }
                result = evaluate(packet)
                self.assertEqual(result["decision"], decision)
                self.assertEqual(result["location"], baseline)
                self.assertEqual(result["followup"], followup)
                self.assertIn("codex/unseen: failed dispatch", result["reasons"])
                self.assertIs(result["comparisons"]["codex/unseen"]["moved"]["dispatch"], False)

    def test_claude_loses_unseen_boundary(self) -> None:
        packet = move_control()
        packet["cells"][5]["grade"]["caught"] = []
        result = evaluate(packet)
        self.assertEqual(result["decision"], "keep the drafting instruction")
        self.assertIn("claude/unseen: draft regression", result["reasons"])
        self.assertEqual(result["location"], "during drafting")
        self.assertEqual(result["followup"], "cite the Claude draft regression")
        evidence = result["comparisons"]["claude/unseen"]["moved"]
        self.assertEqual(evidence["quality"]["caught"], 0)
        self.assertTrue(evidence["dispatch"])
        self.assertEqual(evidence["destination_read"], "observed")
