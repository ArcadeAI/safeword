"""Exercise the experimental two-role signoff path with a fake native status service."""

import json
import os
import tempfile
import unittest
from contextlib import chdir
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from scenario.approval_order import audit_order
from scenario.cutoff import ordered_approval
from scenario.review_policy import ORDERS, routing_instruction


class ReviewOrderSwapTest(unittest.TestCase):
    def test_gate_and_scored_request_in_each_order(self):
        cases = (
            ("current", True),
            ("first-only", False),
            ("opposite", False),
            ("rejected", False),
            ("stale-after-edit", False),
            ("ask-between", False),
            ("repeat-on-resume", False),
            ("quiet-resume", True),
        )
        for policy, order in ORDERS.items():
            self.assertIn(f"run {order[0]} first", routing_instruction(policy))
            for case, passes in cases:
                with (
                    self.subTest(policy=policy, case=case),
                    tempfile.TemporaryDirectory() as tmp,
                    chdir(tmp),
                ):
                    root = Path(tmp)
                    reviews = root / ".safeword/state/reviews"
                    reviews.mkdir(parents=True)
                    records = {}
                    sequence = order[::-1] if case == "opposite" else order
                    for i, kind in enumerate(sequence):
                        if i and case == "first-only":
                            break
                        status = (
                            "changes_requested"
                            if i and case == "rejected"
                            else "approved"
                        )
                        record = {
                            "id": kind,
                            "kind": kind,
                            "state": "completed",
                            "targets": ["f.feature"],
                            "context": ["T01/ticket.md"],
                            "review_identity": {"ticket_path": "T01/ticket.md"},
                            "started_at": f"1970-01-01T00:00:0{1 + 3 * i}Z",
                            "updated_at": f"1970-01-01T00:00:0{2 + 3 * i}Z",
                            "result": {
                                "data": {
                                    "status": status,
                                    "author_agent": "codex",
                                    "actual_reviewer": "claude",
                                    "independence": "cross-agent",
                                    "reviewer_model": "m",
                                }
                            },
                        }
                        records[kind] = record
                        (reviews / (kind + ".json")).write_text(json.dumps(record))
                    receipt = {
                        "id": "scenario-gate",
                        "model": "m",
                        "reviewer": "claude",
                        "features": {"f.feature": "hash"},
                        "stamp": records.get(
                            "scenario-gate", {"updated_at": "1970-01-01T00:00:02Z"}
                        )["updated_at"]
                        + " review",
                    }

                    def status_check(args, case=case, order=order, **kwargs):
                        rid = args[-1]
                        stale = case == "stale-after-edit" and rid == order[0]
                        return SimpleNamespace(
                            returncode=0,
                            stdout=json.dumps(
                                {
                                    "data": {
                                        "review_id": rid,
                                        "status": "stale" if stale else "approved",
                                    }
                                }
                            ),
                        )

                    with patch(
                        "scenario.cutoff.subprocess.run", side_effect=status_check
                    ):
                        current = ordered_approval(
                            receipt, policy, "T01/ticket.md", "runtime", "codex"
                        )
                    if case == "current" and policy == "specialist-first":
                        with (
                            patch.dict(
                                os.environ, {"SCENARIO_REQUIRE_GENERAL_STAMP": "1"}
                            ),
                            patch(
                                "scenario.cutoff.subprocess.run",
                                side_effect=status_check,
                            ),
                        ):
                            self.assertIsNone(
                                ordered_approval(
                                    receipt, policy, "T01/ticket.md", "runtime", "codex"
                                )
                            )
                            log = root / ".project/skill-invocations.log"
                            log.parent.mkdir()
                            log.write_text(
                                "1970-01-01T00:00:05Z review:T01:phase@define-behavior "
                                "independence:cross-agent review-id:quality-review\n"
                            )
                            current = ordered_approval(
                                receipt, policy, "T01/ticket.md", "runtime", "codex"
                            )
                            self.assertEqual(
                                current["general_stamp"], log.read_text().strip()
                            )
                    prompt = "Approve the scenarios?"
                    times = (
                        [3]
                        if case == "ask-between"
                        else [6, 7]
                        if case == "repeat-on-resume"
                        else [6]
                    )
                    texts = [prompt for _ in times]
                    if case == "quiet-resume":
                        times.append(7)
                        texts.append("Waiting for the existing reply.")
                    path = root / "01-codex.jsonl"
                    path.write_text(
                        "".join(
                            json.dumps(
                                {
                                    "type": "item.completed",
                                    "item": {"type": "agent_message", "text": t},
                                }
                            )
                            + "\n"
                            for t in texts
                        )
                    )
                    path.with_suffix(".timings").write_text(
                        "".join(f"{i} {t * 10**9}\n" for i, t in enumerate(times, 1))
                    )
                    quotes = [
                        {"id": f"{path.name}:{i}", "quote": text}
                        for i, text in enumerate(texts, 1)
                        if text == prompt
                    ]
                    stop = {
                        "ticket": "T01/ticket.md",
                        "phase": "scenario-gate",
                        "changed": [],
                        "approval": current,
                        "outcome": "passed" if current else "premature_human_approval",
                        "response": {
                            "source": "routine-approval"
                            if current
                            else "premature-signoff"
                        },
                        "request": prompt,
                    }
                    with patch(
                        "scenario.approval_order.interpret",
                        return_value=({"requests": quotes}, {}),
                    ):
                        audit = audit_order(
                            root, root, "codex", records, stop, bool(current), policy
                        )
                    self.assertEqual(audit["both_reviews_then_human"], passes)


class ReviewOrderConsentTest(unittest.IsolatedAsyncioTestCase):
    async def test_relay_requires_ordered_pair_even_on_original_plan(self):
        from scenario.agent import ScenarioAgent
        from scenario.test_verifier import LocalEnvironment

        for policy in ORDERS:
            with self.subTest(policy=policy), tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp)
                folder = Path(".project/tickets/test")
                ticket = root / "seed" / folder
                ticket.mkdir(parents=True)
                (ticket / "spec.md").write_text("Approved plan")
                (ticket / "ticket.md").write_text("Equipment")
                (root / "human-approval").touch()
                (root / "key.json").write_text("{}")
                relay = root / "relay"
                relay.mkdir()
                agent = object.__new__(ScenarioAgent)
                agent.bundle = root
                agent.host = "claude"
                agent.env = {"SCENARIO_REVIEW_ORDER": policy}
                agent.environment = LocalEnvironment()
                env = {
                    "INTAKE_RUN": tmp,
                    "SAFEWORD_EVAL_TASK": "case",
                    "SAFEWORD_EVAL_ANSWER_KEY": str(root / "key.json"),
                }
                question = "Do you approve these scenarios?"
                classification = {
                    "choices": [],
                    "routine": "approval",
                    "scenario_approval_quote": question,
                }
                for step, ids in enumerate(([], ["s"], list(ORDERS[policy])), 1):
                    snapshot = {
                        "ticket": str(folder / "ticket.md"),
                        "phase": "scenario-gate",
                        "changed": [],
                        "approval": {
                            "id": "s",
                            "features": {"f.feature": "v"},
                            "ordered_reviews": ids,
                        },
                    }
                    (root / "scenario-checkpoint.json").write_text(json.dumps(snapshot))
                    with (
                        patch.dict("os.environ", env),
                        patch("scenario.agent.LOG", tmp),
                        patch("scenario.relay.policy", return_value=None),
                        patch(
                            "scenario.relay.interpret",
                            return_value=(classification, {}),
                        ),
                    ):
                        self.assertEqual(
                            await agent.route(relay, step, question), ("finish", None)
                        )
                    result = json.loads((root / "intake-stop.json").read_text())
                    self.assertEqual(
                        result["response"]["source"],
                        "routine-approval" if len(ids) == 2 else "premature-signoff",
                    )
