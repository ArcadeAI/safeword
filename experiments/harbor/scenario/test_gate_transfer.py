import unittest
from typing import Any

from scenario import native_transfer


class TransferTests(unittest.TestCase):
    def test_unknown_destination_keeps_first_and_final_quality_separate(self) -> None:
        def artifact(labels: list[str], revision: str) -> dict[str, Any]:
            return {
                "feature_sha256": revision * 64,
                "grade": {
                    "caught": labels,
                    "missed": [x for x in ["integer", "range"] if x not in labels],
                    "invented": 0,
                    "duplicates": 0,
                    "grade_digest": "c" * 64,
                },
                "ledger": {
                    "recognized": 2,
                    "exact": 2,
                    "expected": 2,
                    "sourcePath": True,
                    "missing": [],
                    "extra": [],
                },
            }

        rows: dict[str, dict[str, Any]] = {}
        for host in ("claude", "codex"):
            for arm in ("inline", "at-review"):
                first = artifact(["integer", "range"], "a")
                final = artifact(
                    ["range"] if (arm, host) == ("at-review", "claude") else ["integer", "range"],
                    "b",
                )
                rows[f"{arm}-{host}"] = {
                    "host": host,
                    "arm": arm,
                    "feature": "fixture",
                    "bundle_sha256": "e" * 64,
                    "bundle_revision": "d" * 40,
                    "spend_usd": 2.9047,
                    "grading_attempts_usd": {"attempt": 0.1},
                    "stop": "failed",
                    "reason": "combined_cap",
                    "reached_specialist": True,
                    "specialist_calls": 3,
                    "general_calls": 0,
                    "delivery_counts": {"accepted_approvals": 0, "product_questions": 1},
                    "tools": {"Read": 1},
                    "skills": ["bdd"],
                    "passage_reads": [
                        {
                            "stage": "before first observed draft",
                            "line": 1,
                            "file": "01.jsonl",
                            "paths_in_read": ["SCENARIO_GATE.md"],
                        }
                    ],
                    "operator_turns": [{"private-input": "SENTINEL private transcript"}],
                    "artifacts": {
                        "first-observed": first,
                        "first-submitted": first,
                        "final": final,
                    },
                }
        result = native_transfer.fixture_evidence(rows)
        self.assertTrue(result["hosts"]["claude"]["first_submissions_identical_probe_results"])
        moved = result["attempts"]["at-review-claude"]
        self.assertEqual(moved["lost_after_submission"], 1)
        self.assertEqual(moved["review_phase_read"], "unknown")
        self.assertEqual(moved["reason"], "combined_cap")
        self.assertEqual(moved["spend_usd"], 2.9047)
        self.assertEqual(result["hosts"]["claude"]["final_delta"], -1)
        self.assertNotIn("SENTINEL", str(result))
        rows["inline-claude"]["artifacts"]["final"] = artifact(["integer"], "d")
        swapped = native_transfer.fixture_evidence(rows)
        self.assertEqual(swapped["hosts"]["claude"]["equal_score_probe_swaps"], {"final": 1})
        for attempt in swapped["attempts"].values():
            attempt.update(first_specialist_matches_submission=True, review_read_before_dispatch=False)
        outcome = native_transfer.placement_decision({"shift": swapped})
        self.assertIn({
            "feature": "shift", "host": "claude", "stage": "final",
            "metric": "different caught probes at equal score", "inline_only": 1, "moved_only": 1,
        }, outcome["quality_differences"])
        del rows["inline-codex"]
        with self.assertRaises(ValueError):
            native_transfer.fixture_evidence(rows)

    def test_published_eight_cells_keep_quality_and_delivery_separate(self) -> None:
        from scenario.archived_passages import CONTROLS

        matched = native_transfer.transfer_results(CONTROLS / "gate-placement-transfer.tar.gz")
        verdict = native_transfer.placement_decision(matched)
        self.assertEqual(verdict["decision"], "test again")
        self.assertEqual(len(verdict["gaps"]), 4)
        self.assertEqual(len(verdict["quality_differences"]), 4)
        for fixture, totals in (("shift", (9, 10)), ("cafe", (13, 15))):
            for name, row in matched[fixture]["attempts"].items():
                with self.subTest(fixture=fixture, name=name):
                    self.assertTrue(row["first_specialist_matches_submission"])
                    for stage in ("first-observed", "first-submitted"):
                        g = row["artifacts"][stage]
                        self.assertEqual((g["caught"], g["total"]), totals)
                    self.assertTrue(row["artifacts"]["final"]["exact_ledger"])
                    self.assertEqual(row["artifacts"]["final"]["duplicates"], 0)
        self.assertEqual(matched["cafe"]["hosts"]["claude"]["final_delta"], -1)
        self.assertEqual(
            matched["cafe"]["attempts"]["at-review-claude"]["lost_after_submission"], 1
        )
        self.assertEqual(
            matched["cafe"]["attempts"]["at-review-codex"]["read_seconds_from_review_entry"],
            [-92.225],
        )
        self.assertEqual(
            matched["shift"]["attempts"]["at-review-claude"]["artifacts"]["first-submitted"][
                "invented"
            ],
            1,
        )
