import hashlib
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from scenario.cutoff import downstream
from scenario.protocol import check_receipt


class ScopeTest(unittest.TestCase):
    def test_atomic_scenario_write_is_allowed_but_planning_is_seen(self) -> None:
        with (
            TemporaryDirectory() as temp,
            patch(
                "scenario.cutoff.workspace_files",
                return_value={"features/a.feature.tmp.123.abc": "temp"},
            ),
        ):
            ticket = Path(temp) / "ticket.md"
            ticket.with_name("dimensions.md.tmp.123.abc").touch()
            self.assertEqual(downstream(ticket), {})
            plan = ticket.with_name("implementation-plan.md")
            plan.write_text("implement a scheduler")
            self.assertIn(str(plan), downstream(ticket))

    def test_gate_is_bound_to_reviewed_feature_and_ticket(self) -> None:
        path, ticket = "features/demo.feature", ".project/tickets/a/ticket.md"
        features = {path: b"Feature: demo"}
        digest = hashlib.sha256(features[path]).hexdigest()
        receipt = {"id": "a", "features": {path: digest}}
        records = {
            "a": {
                "state": "completed",
                "review_identity": {
                    "ticket_path": ticket,
                    "review_kind": "scenario-gate",
                    "targets": [{"path": path, "digest": digest}],
                },
                "result": {
                    "data": {
                        "status": "approved",
                        "actual_reviewer": "codex",
                        "author_agent": "claude",
                        "independence": "cross-agent",
                        "confirmed_reviewer_model": {"model": "test"},
                    }
                },
            }
        }

        def approved(source: dict[str, bytes], ticket_path: str) -> bool:
            return check_receipt(
                receipt, records, source, ticket_path, "claude", {"codex": "test"}
            )

        self.assertTrue(approved(features, ticket))
        self.assertFalse(approved({path: b"edited"}, ticket))
        self.assertFalse(approved(features, "other-ticket.md"))
