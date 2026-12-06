import json
import tempfile
import unittest
from collections.abc import Mapping, Sequence
from pathlib import Path
from typing import Any

from scenario.approval_delivery import delivery_audit, forwarded_event


class ApprovalDeliveryReplay(unittest.TestCase):
    prompt = "Do you approve the reviewed scenarios?"
    choice = "Should hand-edited duplicate loans be rejected?"

    def setUp(self) -> None:
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.lane = Path(tmp.name)
        self.relay = self.lane / "relay"
        self.relay.mkdir()

    def exchange(
        self,
        step: int,
        *,
        message: str | None = None,
        approval: dict[str, Any] | None = None,
        changed: list[str] | None = None,
        quote: str | None = None,
        choices: Sequence[dict[str, object]] = (),
        response: Mapping[str, object] | None = None,
        accepted: bool = False,
    ) -> None:
        message = message or self.prompt
        prefix = self.relay / f"{step:02d}-request.md"
        prefix.write_text(message)

        def save(suffix: str, obj: object) -> None:
            prefix.with_name(f"{step:02d}-{suffix}.json").write_text(json.dumps(obj))

        checkpoint = {
            "ticket": "ticket.md",
            "phase": "scenario-gate",
            "approval": approval,
            "changed": changed or [],
        }
        save("checkpoint", checkpoint)
        save("routing", {"scenario_approval_quote": quote, "choices": list(choices)})
        if response:
            save("response", response)
        if accepted:
            save(
                "human-stop",
                {
                    **checkpoint,
                    "outcome": "passed",
                    "response": response,
                    "request": message,
                },
            )

    def stamp(self, version: str = "v1", review: str = "review1") -> dict[str, Any]:
        return {"id": review, "stamp": "current", "features": {"test.feature": version}}

    def test_pending_rejected_and_stale_clearance(self) -> None:
        for step, (stamp, changes) in enumerate(
            [(None, []), (None, []), (self.stamp(), ["test.feature"])], 1
        ):
            # Pending and rejected have the same native checkpoint: no current approval.
            self.exchange(
                step, message="Review remains open.", approval=stamp, changed=changes
            )
        self.assertEqual(
            delivery_audit(self.lane, [])["counts"]["presented_approvals"], 0
        )
        self.exchange(
            4, quote=self.prompt, approval=self.stamp(), changed=["test.feature"]
        )
        counts = delivery_audit(self.lane, [])["counts"]
        self.assertEqual(counts["presented_before_clearance"], 1)
        self.assertEqual(counts["accepted_approvals"], 0)

    def test_fresh_clearance_matches_reply_to_reviewed_draft(self) -> None:
        reply = {"action": "reply", "reply": "Approved.", "source": "routine-approval"}
        self.exchange(
            1, approval=self.stamp(), quote=self.prompt, response=reply, accepted=True
        )
        events = [
            {"id": "01-codex.jsonl:338", "quote": "Approve them now?"},
            {"id": "01-codex.jsonl:339", "quote": self.prompt},
        ]
        audit = delivery_audit(self.lane, events)
        counts = audit["counts"]
        self.assertEqual(
            [
                counts[k]
                for k in (
                    "authored_approval_messages",
                    "presented_approvals",
                    "answered_relay_turns",
                    "accepted_approvals",
                )
            ],
            [2, 1, 1, 1],
        )
        self.assertEqual(
            audit["turns"][0]["same_turn_authored_quote_matches"],
            ["01-codex.jsonl:339"],
        )
        checkpoint = self.relay / "01-checkpoint.json"
        data = json.loads(checkpoint.read_text())
        data["approval"] = self.stamp("v2", "revised")
        checkpoint.write_text(json.dumps(data))
        self.assertEqual(
            delivery_audit(self.lane, events)["counts"]["accepted_approvals"], 0
        )

    def test_resume_with_outstanding_request_and_new_version(self) -> None:
        self.exchange(1, quote=self.prompt, approval=self.stamp())
        self.exchange(2, message="Waiting for your answer.", approval=self.stamp())
        counts = delivery_audit(self.lane, [])["counts"]
        self.assertEqual(counts["presented_approvals"], 1)
        self.assertEqual(counts["answered_relay_turns"], 0)
        # A second receipt for identical content does not create a new decision.
        self.exchange(3, quote=self.prompt, approval=self.stamp(review="rerun"))
        self.exchange(4, quote=self.prompt, approval=self.stamp("v2", "revised"))
        audit = delivery_audit(self.lane, [])
        self.assertEqual(
            [t["repeated_presentation"] for t in audit["turns"]],
            [False, None, True, False],
        )
        self.assertEqual(audit["counts"]["repeated_presentations"], 1)

    def test_product_question_before_clearance_with_real_answer(self) -> None:
        reply = {"action": "reply", "source": "operator", "reply": "Leave it open."}
        self.exchange(
            1,
            message=self.choice,
            choices=[{"quote": self.choice, "choice_kind": "product"}],
            response=reply,
        )
        result = delivery_audit(self.lane, [])
        self.assertEqual(result["counts"]["product_questions"], 1)
        self.assertEqual(result["counts"]["presented_approvals"], 0)
        self.assertEqual(result["counts"]["answered_relay_turns"], 1)
        self.assertEqual(result["turns"][0]["response"], reply)

    def test_partial_receipts_and_uncited_approval_remain_unknown(self) -> None:
        self.exchange(1, quote="a different question")
        (self.relay / "02-request.md").write_text(self.prompt)
        result = delivery_audit(self.lane, None)
        self.assertIsNone(result["counts"]["authored_approval_messages"])
        self.assertEqual(result["counts"]["unclassified_turns"], 2)
        self.assertTrue(all(t["presented_approval"] is None for t in result["turns"]))

    def test_forwarded_event_uses_the_final_host_message_even_for_identical_text(
        self,
    ) -> None:
        for host, event in [
            (
                "codex",
                {
                    "type": "item.completed",
                    "item": {"type": "agent_message", "text": self.prompt},
                },
            ),
            ("claude", {"type": "result", "result": self.prompt}),
        ]:
            with self.subTest(host=host):
                trace = self.relay / f"01-{host}.jsonl"
                trace.write_text((json.dumps(event) + "\n") * 2)
                self.assertEqual(
                    forwarded_event(trace, host, self.prompt), f"{trace.name}:2"
                )
                self.assertIsNone(forwarded_event(trace, host, "Different message"))
