import json
import tempfile
import unittest
from pathlib import Path
from typing import Any
from unittest.mock import patch

from scenario.approval_order import audit_order


class ApprovalOrderTest(unittest.TestCase):
    def test_same_signed_off_draft_requires_one_request_after_clearance(self) -> None:
        prompt = "Do you approve these scenarios?"
        stop = {
            "outcome": "passed",
            "phase": "scenario-gate",
            "approval": {
                "id": "current",
                "model": "review-model",
                "reviewer": "claude",
                "stamp": "1970-01-01T00:00:02+00:00 review",
                "features": {"f.feature": "new"},
            },
            "request": prompt,
            "response": {"source": "routine-approval"},
        }
        records = {
            "current": {
                "review_identity": {"ticket_path": "ticket"},
                "started_at": "1970-01-01T00:00:01+00:00",
                "updated_at": "1970-01-01T00:00:02+00:00",
            },
            "old": {
                "kind": "scenario-gate",
                "id": "old",
                "updated_at": "1970-01-01T00:00:01+00:00",
                "review_identity": {
                    "targets": [{"path": "f.feature", "digest": "old"}]
                },
                "result": {"data": {"status": "changes_requested"}},
            },
        }
        for times, expected in [
            ([3], True),
            ([1], False),
            ([1, 3], False),
            ([3, 4], False),
            ([], False),
        ]:
            with self.subTest(times=times), tempfile.TemporaryDirectory() as directory:
                lane = Path(directory)
                path = lane / "01-codex.jsonl"
                event = {
                    "type": "item.completed",
                    "item": {"type": "agent_message", "text": prompt},
                }
                path.write_text((json.dumps(event) + "\n") * len(times))
                path.with_suffix(".timings").write_text(
                    "".join(f"{i} {t * 10**9}\n" for i, t in enumerate(times, 1))
                )
                quotes = [
                    {"id": f"{path.name}:{i}", "quote": prompt}
                    for i in range(1, len(times) + 1)
                ]
                with patch(
                    "scenario.approval_order.interpret",
                    return_value=({"requests": quotes}, {}),
                ):
                    result = audit_order(lane, lane, "codex", records, stop, True)
                self.assertFalse(result["both_reviews_then_human"])
                with_general = {
                    **records,
                    "general": {
                        "kind": "quality-review",
                        "id": "general",
                        "state": "completed",
                        "review_identity": {
                            "ticket_path": "ticket",
                            "targets": [{"path": "f.feature", "digest": "new"}],
                        },
                        "updated_at": "1970-01-01T00:00:00+00:00",
                        "targets": ["f.feature"],
                        "result": {
                            "data": {
                                "status": "approved",
                                "independence": "cross-agent",
                                "author_agent": "codex",
                                "actual_reviewer": "claude",
                                "confirmed_reviewer_model": {"model": "review-model"},
                            }
                        },
                    },
                }
                full = audit_order(lane, lane, "codex", with_general, stop, True)
                self.assertEqual(full["both_reviews_then_human"], expected)
                self.assertEqual(result["passed"], expected)
                self.assertEqual(result["specialist_rejected_earlier_version"], ["old"])

    def test_product_feedback_can_lead_to_approval_of_a_new_reviewed_set(self) -> None:
        from scenario.approval_order import reviewed_when_asked

        with tempfile.TemporaryDirectory() as directory:
            lane = Path(directory)
            relay = lane / "relay"
            relay.mkdir()
            stamp = "1970-01-01T00:00:01+00:00"
            records = {rid: {"updated_at": stamp} for rid in ("first", "revised")}
            requests = []
            for step, rid in enumerate(records, 1):
                trace = lane / f"{step:02d}-codex.jsonl"
                trace.touch()
                snapshot: dict[str, Any] = {
                    "approval": {
                        "id": rid,
                        "features": {"f.feature": rid},
                        "stamp": stamp + " review",
                    },
                    "phase": "scenario-gate",
                    "changed": [],
                }
                (relay / f"{step:02d}-checkpoint.json").write_text(json.dumps(snapshot))
                requests.append({"id": trace.name + ":1", "observed_ns": step * 10**9})
            self.assertTrue(
                reviewed_when_asked(requests, lane, lane, "codex", snapshot, records)
            )
            snapshot["approval"]["features"] = {"f.feature": "first"}
            (relay / "02-checkpoint.json").write_text(json.dumps(snapshot))
            self.assertTrue(
                reviewed_when_asked(requests, lane, lane, "codex", snapshot, records)
            )
            self.assertTrue(requests[1]["repeated_version"])


class PriorReviewRevisionTest(unittest.TestCase):
    def test_general_review_must_match_saved_revision_and_ticket(self) -> None:
        from scenario.approval_order import prior_general_reviews

        receipt = {
            "features": {"f.feature": "revision-b"},
            "reviewer": "claude",
            "model": "m",
        }
        specialist = {
            "review_identity": {"ticket_path": "ticket"},
            "started_at": "2026-01-01T02:00:00Z",
        }
        general: dict[str, Any] = {
            "id": "general",
            "kind": "quality-review",
            "state": "completed",
            "targets": ["f.feature"],
            "review_identity": {
                "ticket_path": "ticket",
                "targets": [{"path": "f.feature", "digest": "revision-a"}],
            },
            "updated_at": "2026-01-01T01:00:00Z",
            "result": {
                "data": {
                    "status": "approved",
                    "independence": "cross-agent",
                    "author_agent": "codex",
                    "actual_reviewer": "claude",
                    "reviewer_model": "m",
                }
            },
        }
        self.assertEqual(
            prior_general_reviews(receipt, specialist, {"general": general}, "codex"),
            [],
        )
        general["review_identity"]["targets"][0]["digest"] = "revision-b"
        self.assertEqual(
            prior_general_reviews(receipt, specialist, {"general": general}, "codex"),
            ["general"],
        )
        del general["review_identity"]["ticket_path"]
        self.assertEqual(
            prior_general_reviews(receipt, specialist, {"general": general}, "codex"),
            [],
        )
