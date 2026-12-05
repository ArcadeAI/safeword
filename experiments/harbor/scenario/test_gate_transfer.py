import unittest

from scenario import native_transfer


class TransferTests(unittest.TestCase):
    def test_unknown_destination_keeps_first_and_final_quality_separate(self):
        def artifact(labels, revision):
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

        rows = {}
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
        self.assertTrue(result["hosts"]["claude"]["first_submissions_identical_scores"])
        moved = result["attempts"]["at-review-claude"]
        self.assertEqual(moved["lost_after_submission"], 1)
        self.assertEqual(moved["review_phase_read"], "unknown")
        self.assertEqual(moved["reason"], "combined_cap")
        self.assertEqual(moved["spend_usd"], 2.9047)
        self.assertEqual(result["hosts"]["claude"]["final_delta"], -1)
        self.assertNotIn("SENTINEL", str(result))
        del rows["inline-codex"]
        with self.assertRaises(ValueError):
            native_transfer.fixture_evidence(rows)
