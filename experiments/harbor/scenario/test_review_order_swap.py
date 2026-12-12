"""Exercise the experimental two-role signoff path with a fake native status service."""

import hashlib
import json
import os
import tempfile
import unittest
from collections.abc import Iterator
from contextlib import chdir
from pathlib import Path
from types import SimpleNamespace
from typing import Any
from unittest.mock import Mock, patch

from harbor.environments.base import BaseEnvironment

from scenario.approval_order import audit_order
from scenario.cutoff import ordered_approval
from scenario.review_policy import ORDERS, routing_instruction


class ReviewOrderSwapTest(unittest.TestCase):
    def test_gate_and_scored_request_in_each_order(self) -> None:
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
                    records: dict[str, dict[str, Any]] = {}
                    Path("f.feature").write_text("reviewed scenarios")
                    feature_digest = hashlib.sha256(
                        Path("f.feature").read_bytes()
                    ).hexdigest()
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
                            "review_identity": {
                                "ticket_path": "T01/ticket.md",
                                "targets": [
                                    {"path": "f.feature", "digest": feature_digest}
                                ],
                            },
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
                        "features": {"f.feature": feature_digest},
                        "stamp": records.get(
                            "scenario-gate", {"updated_at": "1970-01-01T00:00:02Z"}
                        )["updated_at"]
                        + " review",
                    }

                    def status_check(
                        args: list[str],
                        case: str = case,
                        order: tuple[str, str] = order,
                        **kwargs: object,
                    ) -> SimpleNamespace:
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
                            if current is None:
                                self.fail("Expected a current ordered approval")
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
                    stop: dict[str, Any] = {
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
    async def test_relay_requires_ordered_pair_even_on_original_plan(self) -> None:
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
                agent.environment = Mock(spec=BaseEnvironment, wraps=LocalEnvironment())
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


class ReviewRevisionBindingTest(unittest.TestCase):
    def test_ordered_reviews_must_cover_the_same_saved_feature(self) -> None:
        from scenario.review_policy import ordered_pair

        receipt = {
            "id": "specialist",
            "features": {"f.feature": "revision-b"},
            "reviewer": "claude",
            "model": "m",
        }

        def record(
            rid: str, kind: str, start: str, end: str, digest: str
        ) -> dict[str, Any]:
            return {
                "id": rid,
                "kind": kind,
                "state": "completed",
                "targets": ["f.feature"],
                "context": ["ticket"],
                "review_identity": {
                    "ticket_path": "ticket",
                    "targets": [{"path": "f.feature", "digest": digest}],
                },
                "started_at": start,
                "updated_at": end,
                "result": {
                    "data": {
                        "status": "approved",
                        "author_agent": "codex",
                        "actual_reviewer": "claude",
                        "independence": "cross-agent",
                        "reviewer_model": "m",
                    }
                },
            }

        general = record(
            "general",
            "quality-review",
            "2026-01-01T00:00:00Z",
            "2026-01-01T00:01:00Z",
            "revision-a",
        )
        specialist = record(
            "specialist",
            "scenario-gate",
            "2026-01-01T00:02:00Z",
            "2026-01-01T00:03:00Z",
            "revision-b",
        )
        self.assertEqual(
            ordered_pair(
                "general-first", receipt, [general, specialist], "ticket", "codex"
            ),
            [],
        )
        general["review_identity"]["targets"][0]["digest"] = "revision-b"
        self.assertEqual(
            ordered_pair(
                "general-first", receipt, [general, specialist], "ticket", "codex"
            ),
            ["general", "specialist"],
        )

    def test_native_status_witness_is_bound_to_unchanged_bytes(self) -> None:
        from scenario.cutoff import ordered_approval

        with tempfile.TemporaryDirectory() as tmp, chdir(tmp):
            Path("f.feature").write_text("original")
            digest = hashlib.sha256(Path("f.feature").read_bytes()).hexdigest()
            directory = Path(".safeword/state/reviews")
            directory.mkdir(parents=True)
            (directory / "0-unrelated.json").write_text("{}")
            Path(".project").mkdir()
            Path(".project/skill-invocations.log").write_text(
                "review::phase@define-behavior review-id:quality-review independence:cross-agent\n"
            )
            for i, kind in enumerate(ORDERS["general-first"]):
                record = {
                    "id": kind,
                    "kind": kind,
                    "state": "completed",
                    "targets": ["f.feature"],
                    "context": ["ticket"],
                    "started_at": f"2026-01-01T00:0{i * 2}:00Z",
                    "updated_at": f"2026-01-01T00:0{i * 2 + 1}:00Z",
                    "result": {
                        "data": {
                            "status": "approved",
                            "author_agent": "codex",
                            "actual_reviewer": "claude",
                            "independence": "cross-agent",
                            "reviewer_model": "m",
                        }
                    },
                }
                (directory / (kind + ".json")).write_text(json.dumps(record))
            receipt = {
                "id": "scenario-gate",
                "features": {"f.feature": digest},
                "reviewer": "claude",
                "model": "m",
            }

            def status(args: list[str], **kwargs: object) -> SimpleNamespace:
                return SimpleNamespace(
                    returncode=0,
                    stdout=json.dumps(
                        {"data": {"review_id": args[-1], "status": "approved"}}
                    ),
                )

            review_files = sorted(directory.glob("*.json"))
            original_glob = Path.glob

            def ordered_review_glob(path: Path, pattern: str) -> Iterator[Path]:
                if path == directory and pattern == "*.json":
                    return iter(review_files)
                return original_glob(path, pattern)

            with (
                patch.dict(os.environ, {"SCENARIO_REQUIRE_GENERAL_STAMP": "1"}),
                patch("scenario.cutoff.subprocess.run", side_effect=status),
                patch(
                    "pathlib.Path.glob", autospec=True, side_effect=ordered_review_glob
                ),
            ):
                witness = ordered_approval(
                    receipt, "general-first", "ticket", "runtime", "codex"
                )
            if witness is None:
                self.fail("Expected the current feature witness")
            self.assertEqual(
                witness["verified_review_features"]["quality-review"],
                receipt["features"],
            )

            def edit_during_status(
                args: list[str], **kwargs: object
            ) -> SimpleNamespace:
                Path("f.feature").write_text("changed")
                return status(args, **kwargs)

            with patch(
                "scenario.cutoff.subprocess.run", side_effect=edit_during_status
            ):
                self.assertIsNone(
                    ordered_approval(
                        receipt, "general-first", "ticket", "runtime", "codex"
                    )
                )

    def test_legacy_general_review_needs_current_native_status_witness(self) -> None:
        from scenario.approval_order import prior_general_reviews
        from scenario.cutoff import capture_general_witness

        with tempfile.TemporaryDirectory() as tmp, chdir(tmp):
            Path("f.feature").write_text("current")
            digest = hashlib.sha256(Path("f.feature").read_bytes()).hexdigest()
            directory = Path(".safeword/state/reviews")
            directory.mkdir(parents=True)
            general = {
                "id": "general",
                "kind": "quality-review",
                "state": "completed",
                "targets": ["f.feature"],
                "context": ["ticket"],
                "started_at": "2026-01-01T00:00:00Z",
                "updated_at": "2026-01-01T00:01:00Z",
                "result": {
                    "data": {
                        "status": "approved",
                        "author_agent": "codex",
                        "actual_reviewer": "claude",
                        "independence": "cross-agent",
                        "reviewer_model": "m",
                    }
                },
            }
            (directory / "general.json").write_text(json.dumps(general))
            bad_id = {**general, "id": "-option"}
            (directory / "-option.json").write_text(json.dumps(bad_id))
            specialist = {
                "review_identity": {"ticket_path": "ticket"},
                "started_at": "2026-01-01T00:02:00Z",
            }
            receipt = {
                "features": {"f.feature": digest},
                "reviewer": "claude",
                "model": "m",
            }

            def status(args: list[str], **kwargs: object) -> SimpleNamespace:
                return SimpleNamespace(
                    returncode=0,
                    stdout=json.dumps(
                        {"data": {"review_id": args[-1], "status": "approved"}}
                    ),
                )

            self.assertEqual(
                prior_general_reviews(
                    receipt, specialist, {"general": general}, "codex"
                ),
                [],
            )
            with patch("scenario.cutoff.subprocess.run", side_effect=status) as run:
                witnessed = capture_general_witness(receipt, "ticket", "runtime")
            self.assertEqual(run.call_count, 1)
            self.assertEqual(
                prior_general_reviews(
                    witnessed, specialist, {"general": general}, "codex"
                ),
                ["general"],
            )
            with patch(
                "scenario.cutoff.subprocess.run",
                return_value=SimpleNamespace(
                    returncode=0,
                    stdout=json.dumps(
                        {"data": {"review_id": "general", "status": "stale"}}
                    ),
                ),
            ):
                stale = capture_general_witness(receipt, "ticket", "runtime")
            self.assertEqual(
                prior_general_reviews(stale, specialist, {"general": general}, "codex"),
                [],
            )
