import io
import json
import tarfile
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from scenario.protocol import verdict
from scenario.review_policy import configure, gates


class ReviewPolicyTest(unittest.TestCase):
    def test_only_preliminary_exit_differs_and_other_config_survives(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "config.json"
            path.write_text('{"crossAgentReview":"on"}')
            configure(path, "specialist-only")
            self.assertEqual(
                json.loads(path.read_text()),
                {"crossAgentReview": "on", "reviewGate": gates("specialist-only")},
            )
            self.assertEqual(
                gates("specialist-only"),
                [p for p in gates("two-reviews") if p != "define-behavior"],
            )
            self.assertIn("scenario-gate", gates("specialist-only"))

    def test_single_review_requires_current_human_acceptance_and_no_general_review(
        self,
    ) -> None:
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            spec = Path(".project/tickets/demo/spec.md")
            (root / spec).parent.mkdir(parents=True)
            (root / spec).write_text("Approved plan")
            with tarfile.open(root / "workflow-artifacts.tar.gz", "w:gz") as archive:
                source = (root / spec).read_bytes()
                entry = tarfile.TarInfo(str(spec))
                entry.size = len(source)
                archive.addfile(entry, io.BytesIO(source))
            stop = {
                "outcome": "passed",
                "request": "Please approve.",
                "changed": [],
                "response": {"action": "reply", "reply": "Approved."},
            }
            (root / "intake-stop.json").write_text(json.dumps(stop))
            for policy, accepted, extra, expected in (
                ("two-reviews", True, False, "missing_ordered_reviews"),
                ("specialist-only", True, False, "specialist_then_human"),
                ("specialist-only", False, False, "missing_reviewed_human_acceptance"),
                ("specialist-only", True, True, "unexpected_general_review"),
            ):
                order = {
                    "passed": accepted,
                    "both_reviews_then_human": False,
                    "requests": [
                        {"quote": "Please approve.", "repeated_version": False}
                    ],
                    "requested_after_clearance": True,
                    "general_approvals_before_specialist": [],
                }
                records = [{"kind": "quality-review", "id": "general"}] if extra else []
                with (
                    self.subTest(policy=policy, accepted=accepted, extra=extra),
                    patch("scenario.protocol.check_receipt", return_value=True),
                    patch("scenario.protocol.audit_order", return_value=order),
                    patch("scenario.protocol.archived_reviews", return_value=records),
                ):
                    result = verdict(root, root, root, "claude", {}, policy)
                    self.assertEqual(result["reason"], expected)
                    self.assertEqual(
                        result["outcome"] == "passed",
                        expected == "specialist_then_human",
                    )
