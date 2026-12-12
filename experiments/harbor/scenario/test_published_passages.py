"""Check the public scorecard against separately recorded Harbor observations."""

import json
import subprocess
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch


class PublishedPassagesTests(unittest.TestCase):
    def test_published_gate_move_keeps_all_shift_attempts(self) -> None:
        run = subprocess.run(
            [sys.executable, "-m", "scenario.passage_evidence", "--check"],
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(run.returncode, 0, f"publication check failed: {run.stderr}")
        report = json.loads(run.stdout)
        attempts = report["archived_shift"]
        self.assertEqual(
            set(attempts),
            {
                "baseline-native-claude",
                "candidate-native-claude",
                "baseline-native-codex",
                "candidate-native-codex",
            },
        )
        for arm in ("baseline", "candidate"):
            row = attempts[f"{arm}-native-claude"]
            self.assertEqual(row["cutoff"]["budget_usd"], 2.87)
            self.assertGreater(row["cutoff"]["estimated_cost_usd"], 2.87)
            self.assertFalse(row["independent_current_approval"])
            self.assertEqual(row["quality"]["caught"], 10)
        self.assertTrue(attempts["candidate-native-codex"]["independent_current_approval"])
        self.assertEqual(attempts["baseline-native-codex"]["outcome"], "premature_request")
        self.assertIn(
            report["rendered"], Path("scenario/guidance-section-scorecard.md").read_text()
        )

    def test_published_read_count_follows_the_saved_placement_evidence(self) -> None:
        from scenario.archived_passages import CONTROLS, report
        from scenario.native_transfer import transfer_results

        saved = transfer_results(CONTROLS / "gate-placement-transfer.tar.gz")
        saved["cafe"]["attempts"]["at-review-claude"]["review_phase_read"] = "observed"
        with patch("scenario.archived_passages.transfer_results", return_value=saved):
            self.assertIn("1 of 4 review-guide runs recorded a read", report()["rendered"])

    def test_missing_published_comparison_cannot_report_an_empty_study(self) -> None:
        from scenario.native_transfer import transfer_results

        with TemporaryDirectory() as directory, self.assertRaises(FileNotFoundError):
            transfer_results(Path(directory) / "missing.tar.gz")

    def test_omitted_recovery_entry_is_incomplete(self) -> None:
        from scenario.passage_inventory import inventory_report, required_sections

        sections = required_sections()
        recovery = next(
            name for name in sections["conditional handoffs"] if "named continuation" in name
        )
        sections["conditional handoffs"].remove(recovery)
        with (
            patch("scenario.passage_inventory.required_sections", return_value=sections),
            self.assertRaisesRegex(ValueError, "inventory differs"),
        ):
            inventory_report()
