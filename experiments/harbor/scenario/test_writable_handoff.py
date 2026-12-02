"""Regression controls for the writable Claude handoff candidate."""

import json
import subprocess
import sys
import tarfile
import tempfile
import unittest
from contextlib import chdir
from pathlib import Path
from typing import Any, cast
from unittest.mock import patch

from scenario import writable_handoff as handoff

ARCHIVE = Path(__file__).parent / "controls/m1-claude-queue-repair.tar.gz"


class WritableHandoffTest(unittest.TestCase):
    def setUp(self) -> None:
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.enterContext(chdir(tmp.name))
        with tarfile.open(ARCHIVE) as files:

            def read_member(name: str) -> bytes:
                member = files.extractfile(name)
                if member is None:
                    raise ValueError(f"Missing capture file {name}")
                return member.read()

            def load(name: str) -> Any:
                return json.loads(read_member(name))

            self.archived = load("accepted.json")
            folder = self.archived["clearance"]["stamp"].split()[2].split(":")[1]
            self.ticket = Path(".project/tickets") / folder / "ticket.md"
            self.ids = self.archived["clearance"]["ordered_reviews"]
            for target in self.archived["hashes"]:
                path = Path(target)
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(read_member("reviewed/" + target))
            reviews = Path(".safeword/state/reviews")
            reviews.mkdir(parents=True)
            for row in load("reviews.json"):
                (reviews / (row["id"] + ".json")).write_text(json.dumps(row))
            self.stale_status = load("stale/quality-review.json")["data"]["status"]
            self.assertEqual(self.stale_status, "stale")
            self.assertIn("internal signal", read_member("stop.jsonl").decode())
        self.current = self.enterContext(
            patch.object(handoff, "current", return_value=self.ids)
        )
        self.session = "session-1"
        self.store = Path(".safeword/state/test-handoff.json")

    def action(
        self, op: str, text: str = "", session: str | None = None
    ) -> dict[str, str]:
        return handoff.transition(
            self.store, self.ticket, session or self.session, op, text
        )

    def presented(self) -> handoff.DecisionState:
        self.assertEqual(self.action("prepare")["status"], "ready")
        state = json.loads(self.store.read_text())
        self.assertEqual(self.action("stop", state["question"])["status"], "defer")
        return cast(handoff.DecisionState, state)

    def test_stale_review_cannot_offer_or_defer_feedback(self) -> None:
        self.current.return_value = None
        self.assertEqual(self.action("prepare")["status"], "review-needed")
        self.assertEqual(self.action("stop", "Do you approve?")["status"], "ordinary")

    def test_prepared_is_not_presented_and_product_questions_pass(self) -> None:
        self.action("prepare")
        state = json.loads(self.store.read_text())
        self.assertEqual(self.action("reply", state["reply"])["status"], "ordinary")
        self.assertEqual(self.action("prepare")["status"], "ready")
        self.assertEqual(
            self.action("stop", "Should depth 10 count as full?")["status"], "ordinary"
        )
        self.assertEqual(
            self.action("reply", "Only if the limit changes")["status"], "ordinary"
        )

    def test_only_current_visible_request_defers_then_accepts_once(self) -> None:
        state = self.presented()
        self.assertEqual(self.action("prepare")["status"], "outstanding")
        self.assertEqual(
            self.action("stop", state["question"], "other")["status"], "ordinary"
        )
        self.assertEqual(self.action("reply", state["reply"])["status"], "accepted")
        self.current.return_value = None  # native general status after the log append
        self.assertEqual(self.action("reply", state["reply"])["status"], "accepted")
        self.assertEqual(
            self.ticket.read_text().count("Human decision: operator approved"), 1
        )
        self.assertEqual(self.action("prepare")["status"], "accepted")
        self.assertEqual(self.action("stop", state["question"])["status"], "ordinary")
        self.ticket.write_text(
            self.ticket.read_text() + "\nOperator changed the product scope.\n"
        )
        self.assertEqual(self.action("prepare")["status"], "review-needed")

    def test_review_becomes_stale_after_preparation(self) -> None:
        self.action("prepare")
        question = json.loads(self.store.read_text())["question"]
        self.current.return_value = None
        self.assertEqual(self.action("stop", question)["status"], "ordinary")
        self.assertEqual(self.action("prepare")["status"], "review-needed")

    def test_conditional_consent_and_unrelated_reply_do_not_log_acceptance(
        self,
    ) -> None:
        state = self.presented()
        answer = state["reply"] + " if depth 10 stays open"
        before = self.ticket.read_bytes()
        self.assertEqual(self.action("reply", answer)["status"], "ordinary")
        self.assertEqual(self.action("reply", state["reply"])["status"], "ordinary")
        self.assertEqual(self.ticket.read_bytes(), before)

    def test_new_review_job_invalidates_logged_decision(self) -> None:
        state = self.presented()
        self.action("reply", state["reply"])
        latest = json.loads((handoff.REVIEWS / (self.ids[-1] + ".json")).read_bytes())
        latest["id"] = "later-general-review"
        latest["result"]["data"]["status"] = "changes_requested"
        (handoff.REVIEWS / "later-general-review.json").write_text(json.dumps(latest))
        self.current.return_value = None
        self.assertEqual(self.action("prepare")["status"], "review-needed")

    def test_native_prompt_boundary_blocks_an_unbound_token_and_passes_product_text(
        self,
    ) -> None:
        self.action("prepare")
        # Exercise the actual UserPromptSubmit adapter against a prepared-only request.
        state = json.loads(self.store.read_bytes())
        path = Path(".safeword/state/scenario-handoff") / (
            self.ticket.parent.name + ".json"
        )
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(self.store.read_bytes())
        for prompt, code in [(state["reply"], 2), ("Should 10 count as full?", 0)]:
            event = {
                "cwd": str(Path.cwd()),
                "session_id": self.session,
                "prompt": prompt,
                "hook_event_name": "UserPromptSubmit",
            }
            result = subprocess.run(
                [sys.executable, handoff.__file__, "reply"],
                input=json.dumps(event),
                text=True,
                capture_output=True,
                check=False,
            )
            self.assertEqual(result.returncode, code, result.stderr)
            self.assertNotIn(
                "Human decision: operator approved", self.ticket.read_text()
            )

    def test_feature_change_or_later_objection_invalidates_acceptance(self) -> None:
        for defect in ["feature", "review"]:
            with self.subTest(defect=defect):
                self.current.return_value = self.ids
                state = self.presented()
                self.action("reply", state["reply"])
                path = (
                    next(Path("features").glob("*.feature"))
                    if defect == "feature"
                    else Path(".safeword/state/reviews") / (self.ids[-1] + ".json")
                )
                before = path.read_bytes()
                if defect == "feature":
                    path.write_bytes(
                        before.replace(b"| 10    | full", b"| 10    | open")
                    )
                else:
                    record = json.loads(before)
                    record["result"]["data"]["status"] = "changes_requested"
                    path.write_text(json.dumps(record))
                self.current.return_value = None
                self.assertEqual(self.action("prepare")["status"], "review-needed")
                path.write_bytes(before)
                self.store.unlink()
                self.ticket.write_text(
                    self.ticket.read_text().split(
                        "\n- Human decision: operator approved"
                    )[0]
                )

    def test_retry_after_ticket_write_recovers_without_second_append(self) -> None:
        state = self.presented()
        original = handoff.save

        def crash(path: Path, value: handoff.DecisionState) -> None:
            if value["stage"] == "accepted":
                raise InterruptedError()
            original(path, value)

        with (
            patch.object(handoff, "save", side_effect=crash),
            self.assertRaises(InterruptedError),
        ):
            self.action("reply", state["reply"])
        self.current.return_value = None
        self.assertEqual(self.action("reply", state["reply"])["status"], "accepted")
        self.assertEqual(
            self.ticket.read_text().count("Human decision: operator approved"), 1
        )
