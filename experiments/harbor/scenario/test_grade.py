import unittest
from pathlib import Path
from unittest.mock import patch

from scenario.calibrate import calibrate_equipment
from scenario.grade import validate


class GraderTest(unittest.TestCase):
    def test_short_controls_do_not_clear_a_misgraded_full_draft(self) -> None:
        def receipt(keeps_loan: bool, failed_save: bool) -> dict[str, object]:
            return {
                "result": {
                    "probes": {
                        "keeps-other-loans": {"killed": keeps_loan},
                        "failed-save": {"killed": failed_save},
                    },
                    "invented": [],
                    "duplicates": [],
                }
            }

        grades = [receipt(False, True), receipt(True, False), receipt(True, True)]
        probes = {
            "keeps-other-loans": "overwrites a loan",
            "failed-save": "confirms a failed save",
        }
        with (
            patch("scenario.calibrate.grade", side_effect=grades),
            self.assertRaisesRegex(
                SystemExit, "archived-claude-first/keeps-other-loans"
            ),
        ):
            calibrate_equipment("approved equipment plan", probes, Path("receipts"))

    def test_equipment_calibration_rejects_credit_for_the_wrong_bug(self) -> None:
        probes = {
            "keeps-other-loans": "overwrites a loan",
            "failed-save": "confirms a failed save",
        }
        swapped = {
            "probes": {
                "keeps-other-loans": {"killed": True},
                "failed-save": {"killed": False},
            },
            "invented": [],
            "duplicates": [],
        }
        with (
            patch("scenario.calibrate.grade", return_value={"result": swapped}),
            self.assertRaisesRegex(SystemExit, "list-and-confirm"),
        ):
            calibrate_equipment("approved equipment plan", probes, Path("receipts"))

    def test_uncited_kill_is_invalid(self) -> None:
        with self.assertRaises(ValueError):
            validate(
                {
                    "probes": {
                        "persist": {
                            "killed": True,
                            "quote": "made up",
                            "reason": "Should reject a fabricated quote",
                        }
                    },
                    "invented": [],
                    "duplicates": [],
                },
                {"persist": "loses shifts"},
                "Then a shift is visible",
            )
