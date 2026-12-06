import asyncio
import hashlib
import json
import os
import shutil
import subprocess
import tarfile
import unittest
from contextlib import chdir
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from typing import Any
from unittest.mock import Mock, patch

from harbor.environments.base import BaseEnvironment
from intake.review_rounds import read_member
from intake.run import write_json


class VerifierTest(unittest.TestCase):
    def test_raw_reward_requires_protocol_verdict_even_with_specialist_pass(
        self,
    ) -> None:
        for status, reward, conclusive in (
            (None, 0, 0),
            ("invalid", 0, 0),
            ("inconclusive", 0, 0),
            ("failed", 0, 1),
            ("passed", 1, 1),
        ):
            with self.subTest(status=status), TemporaryDirectory() as tmp:
                root = Path(tmp)
                agent = root / "agent"
                agent.mkdir()
                write_json(agent / "intake-stop.json", {"outcome": "passed"})
                if status:
                    write_json(agent / "approval-verdict.json", {"outcome": status})
                subprocess.run(
                    ["sh", Path(__file__).with_name("verify-approval.sh"), root],
                    check=True,
                )
                actual = json.loads((root / "verifier/reward.json").read_text())
                self.assertEqual(
                    actual, {"reward": reward, "scenario_conclusive": conclusive}
                )


class LocalEnvironment:
    async def download_file(self, src: str, dst: Path | str) -> None:
        shutil.copyfile(src, dst)

    async def upload_file(self, src: Path | str, dst: str) -> None:
        shutil.copyfile(src, dst)

    async def exec(self, command: str, **kwargs: object) -> SimpleNamespace:
        p = await asyncio.to_thread(
            subprocess.run,
            command,
            shell=True,
            text=True,
            capture_output=True,
            check=False,
        )
        return SimpleNamespace(
            stdout=p.stdout, stderr=p.stderr, return_code=p.returncode
        )


def saved_product_decision() -> tuple[bytes, str, dict[str, Any], str]:
    archive = (
        Path(__file__).parent / "controls/specialist-repair-approval-results.tar.gz"
    )
    with tarfile.open(archive) as evidence:
        (response_file,) = (
            n for n in evidence.getnames() if n.endswith("/relay/02-response.json")
        )
        response = json.loads(read_member(evidence, response_file))
        question = (
            read_member(evidence, response_file.replace("response.json", "operator.md"))
            .decode()
            .strip()
        )
        frozen = read_member(evidence, "checkpoint/tickets/B12XF7-loan-desk/spec.md")
    decision = response["reply"].split(" This is the operator")[0]
    return frozen, question, response, decision


def prepare_trial(
    seed: Path,
    lane: Path,
    trial: Path,
    arm: Path,
    inputs: Path,
    ticket: Path,
    spec: Path,
    frozen: bytes,
    models: dict[str, str],
) -> None:
    from scenario.cutoff import downstream

    for path in [
        seed / ticket.parent,
        ticket.parent,
        lane / "relay",
        trial / "agent",
        trial / "verifier",
        Path("features"),
        Path(".safeword/state/reviews"),
    ]:
        path.mkdir(parents=True, exist_ok=True)
    for base in [seed, Path(".")]:
        (base / spec).write_bytes(frozen)
        (base / ticket).write_text("---\ntype: feature\nphase: scenario-gate\n---\n")
    feature = Path("features/loan.feature")
    feature.write_text("Feature: Loans")
    (arm / "human-approval").touch()
    write_json(inputs / "key.json", {})
    write_json(arm / "build.json", {"archive_sha256": "bundle"})
    write_json(inputs / "comparison.json", {"models": models})
    write_json(
        inputs / "manifest.json",
        {
            "case": "equipment",
            "ticket": str(ticket),
            "intake_approval": "intake",
        },
    )
    write_json(inputs / "probes.json", {})
    write_json(trial / "result.json", {})
    write_json(
        trial / "agent" / "setup-evidence.json",
        {
            "status": "ready",
            "host": "claude",
            "expected_model": models["claude"],
            "bundle_sha256": "bundle",
        },
    )
    write_json(trial / "agent" / "scenario-initial.json", downstream(ticket))


def seed_reviews(
    ticket: Path, feature: Path, models: dict[str, str], review_dir: Path
) -> tuple[dict[str, Any], dict[str, Any]]:
    stale = {
        "id": "old",
        "kind": "scenario-gate",
        "state": "completed",
        "review_identity": {
            "ticket_path": str(ticket),
            "review_kind": "scenario-gate",
            "targets": [
                {
                    "path": str(feature),
                    "digest": hashlib.sha256(feature.read_bytes()).hexdigest(),
                }
            ],
        },
        "result": {
            "data": {
                "status": "approved",
                "independence": "cross-agent",
                "author_agent": "claude",
                "actual_reviewer": "codex",
                "confirmed_reviewer_model": {"model": models["codex"]},
            }
        },
    }
    stale.update(
        started_at="1970-01-01T00:00:03Z",
        updated_at="1970-01-01T00:00:04Z",
        targets=[str(feature)],
    )
    old_general = {
        **stale,
        "id": "old-general",
        "kind": "quality-review",
        "updated_at": "1970-01-01T00:00:02Z",
    }
    write_json(review_dir / "old.json", stale)
    write_json(review_dir / "old-general.json", old_general)
    return stale, old_general


def observe_turn(
    root: Path, logs: Path, models: dict[str, str], receipt: dict[str, Any]
) -> int:
    from scenario.cutoff import main as observe

    with (
        patch("scenario.cutoff.WORKSPACE", root),
        patch("scenario.cutoff.LOG", logs),
        patch("scenario.cutoff.approval", return_value=receipt),
        patch.dict(os.environ, {"SCENARIO_HUMAN_APPROVAL": "1"}),
        patch(
            "sys.argv",
            [
                "observer",
                "runtime",
                "claude",
                "codex",
                models["codex"],
                "true",
            ],
        ),
    ):
        return observe()


def write_signoff_trace(logs: Path, lane: Path, consent: str) -> None:
    trace = logs / "02-claude.jsonl"
    trace.write_text(
        json.dumps(
            {
                "type": "assistant",
                "message": {"content": [{"type": "text", "text": consent}]},
            }
        )
        + "\n"
    )
    trace.with_suffix(".timings").write_text("1 10000000000\n")
    msgid = trace.name + ":1"
    write_json(
        lane / "human-request-audit-v2.json",
        {
            "messages": {msgid: consent},
            "requests": [{"id": msgid, "quote": consent}],
            "meter": {},
        },
    )


class AmendmentHandoffTest(unittest.IsolatedAsyncioTestCase):
    async def test_saved_decision_survives_restart_and_invalidates_review(self) -> None:
        from intake_cutoff import changed_paths

        from scenario.agent import ScenarioAgent
        from scenario.amendment import effective_spec, product_decision
        from scenario.cutoff import downstream, observer_baseline
        from scenario.protocol import verdict
        from scenario.score import score

        frozen, question, response, decision = saved_product_decision()
        ticket = Path(".project/tickets/B12XF7-loan-desk/ticket.md")
        spec = ticket.with_name("spec.md")
        models = {"claude": "claude-opus-5-5", "codex": "gpt-6.2-sol"}

        with TemporaryDirectory() as tmp, chdir(tmp):
            root = Path(tmp)
            arm = root / "arm"
            inputs = root / "inputs"
            seed = inputs / "seed"
            lane = arm / "trials/equipment/claude"
            relay = lane / "relay"
            trial = lane / "harbor/test"
            logs = trial / "agent"
            prepare_trial(seed, lane, trial, arm, inputs, ticket, spec, frozen, models)
            feature = Path("features/loan.feature")
            review_dir = Path(".safeword/state/reviews")
            stale, old_general = seed_reviews(ticket, feature, models, review_dir)
            stamp = {
                "id": "old",
                "features": {
                    str(feature): hashlib.sha256(feature.read_bytes()).hexdigest()
                },
                "reviewer": "codex",
                "model": models["codex"],
            }
            stamp["stamp"] = "1970-01-01T00:00:05Z review"
            snapshot: dict[str, Any] = {
                "approval": None,
                "changed": [],
                "phase": "scenario-gate",
                "ticket": str(ticket),
            }
            write_json(logs / "scenario-checkpoint.json", snapshot)

            agent = object.__new__(ScenarioAgent)
            agent.bundle, agent.host, agent.snapshot, agent.env = (
                inputs,
                "claude",
                {"models": models, "versions": {}, "pricing": {"models": {}}},
                {},
            )
            (inputs / "human-approval").touch()
            agent.environment = Mock(spec=BaseEnvironment, wraps=LocalEnvironment())
            write_json(
                relay / "01-product-decision.json",
                {"question": question, "text": decision},
            )
            write_json(relay / "01-response.json", response)
            config = {
                "INTAKE_RUN": str(inputs),
                "SAFEWORD_EVAL_TASK": "equipment",
                "SAFEWORD_EVAL_ANSWER_KEY": str(inputs / "key.json"),
            }
            product = {
                "routine": "continue",
                "scenario_approval_quote": None,
                "choices": [
                    {"quote": question, "answer": None, "choice_kind": "product"}
                ],
            }
            consent = "Do you approve the scenarios?"
            signoff = {
                "routine": "approval",
                "scenario_approval_quote": consent,
                "choices": [],
            }
            with (
                patch.dict(os.environ, config),
                patch("scenario.agent.LOG", str(logs)),
                patch("scenario.relay.policy", return_value=None),
                patch("scenario.relay.interpret", return_value=(product, {})),
            ):
                self.assertEqual(
                    await agent.route(relay, 1, question), ("reply", response["reply"])
                )
                # Losing delivery acknowledgment must not spend another classifier call.
                (logs / "scenario-amendment.json").unlink()
                with patch(
                    "scenario.relay.interpret",
                    side_effect=AssertionError("duplicate call"),
                ):
                    self.assertEqual(
                        await agent.route(relay, 1, question),
                        ("reply", response["reply"]),
                    )
                expected = frozen + b"\n\n" + decision.encode() + b"\n"
                self.assertEqual(effective_spec(seed, relay)[0], expected)
                # Crash after replacing spec.md, before baseline commit.
                with (
                    patch(
                        "scenario.amendment.atomic_json", side_effect=InterruptedError
                    ),
                    self.assertRaises(InterruptedError),
                ):
                    observer_baseline(ticket, logs)
                self.assertEqual(spec.read_bytes(), expected)
                self.assertEqual(
                    json.loads((logs / "scenario-initial.json").read_text())[str(spec)],
                    hashlib.sha256(frozen).hexdigest(),
                )
                baseline = observer_baseline(ticket, logs)
                self.assertEqual(changed_paths(baseline, downstream(ticket)), [])
                self.assertEqual(observer_baseline(ticket, logs), baseline)
                self.assertEqual(spec.read_bytes(), expected)
                self.assertNotIn(b"$0.76", spec.read_bytes())

            # Replay the same amendment with different review inputs and orders.
            write_signoff_trace(logs, lane, consent)
            cases = [
                (None, "old", "old-general", None, False),
                (None, "new", "old-general", None, False),
                (None, "new", "new-general", None, True),
                (None, "new", "new-general", "quality-review", False),
                ("specialist-only", "new", "old-general", None, True),
                ("specialist-only", "new", "old-general", "scenario-gate", False),
            ]
            for ordered_policy in ("general-first", "specialist-first"):
                for omitted in (None, "quality-review", "scenario-gate"):
                    cases.append(
                        (ordered_policy, "new", "new-general", omitted, omitted is None)
                    )
            for policy, specialist_id, general_id, omitted, should_pass in cases:
                with self.subTest(
                    policy=policy,
                    omitted=omitted,
                    specialist=specialist_id,
                    general=general_id,
                ):
                    order = policy in ("general-first", "specialist-first")
                    agent.env = {"SCENARIO_REVIEW_ORDER": policy} if order else {}
                    for bundle in (inputs, arm):
                        write_json(
                            bundle / "review-policy.json",
                            {"policy": policy or "two-reviews"},
                        )
                    for path in review_dir.glob("*.json"):
                        path.unlink()
                    for raw, rid in ((stale, specialist_id), (old_general, general_id)):
                        kind = raw["kind"]
                        first = (kind == "scenario-gate") == (
                            policy == "specialist-first"
                        )
                        context = (
                            [str(ticket)]
                            if omitted == kind
                            else [str(ticket), str(spec)]
                        )
                        write_json(
                            review_dir / (rid + ".json"),
                            {
                                **raw,
                                "id": rid,
                                "context": context,
                                "started_at": f"1970-01-01T00:00:0{1 if first else 3}Z",
                                "updated_at": f"1970-01-01T00:00:0{2 if first else 4}Z",
                            },
                        )

                    def status(_runtime: str, rid: str) -> SimpleNamespace:
                        return SimpleNamespace(
                            returncode=0,
                            stdout=json.dumps(
                                {"data": {"review_id": rid, "status": "approved"}}
                            ),
                        )

                    with (
                        patch.dict(os.environ, agent.env),
                        patch(
                            "scenario.cutoff.native_review_status", side_effect=status
                        ),
                    ):
                        self.assertEqual(
                            observe_turn(
                                root, logs, models, {**stamp, "id": specialist_id}
                            ),
                            0,
                        )
                    with (
                        patch.dict(os.environ, config),
                        patch("scenario.agent.LOG", str(logs)),
                        patch("scenario.relay.policy", return_value=None),
                        patch(
                            "scenario.relay.interpret", return_value=(signoff, {})
                        ) as route_model,
                    ):
                        self.assertEqual(
                            await agent.route(relay, 2, consent), ("finish", None)
                        )
                        self.assertIn(
                            decision, route_model.call_args.args[1]["approved_contract"]
                        )
                    source = json.loads((relay / "02-response.json").read_text())[
                        "source"
                    ]
                    self.assertEqual(
                        source,
                        "routine-approval" if should_pass else "premature-signoff",
                    )
                    with tarfile.open(
                        logs / "workflow-artifacts.tar.gz", "w:gz"
                    ) as tar:
                        for f in [spec, feature, *review_dir.glob("*.json")]:
                            tar.add(f, arcname=str(f))
                    final = verdict(lane, logs, seed, "claude", models, policy)
                    self.assertEqual(
                        final["outcome"], "passed" if should_pass else "failed"
                    )
                    write_json(trial / "verifier/intake-outcome.json", final)
                    grade_result: dict[str, object] = {
                        "probes": {},
                        "invented": [],
                        "duplicates": [],
                    }
                    with (
                        patch("scenario.score.report", return_value={}),
                        patch(
                            "scenario.grade.interpret",
                            return_value=(
                                grade_result,
                                {"model": "offline", "cost_usd": 0},
                            ),
                        ) as grader,
                    ):
                        (lane / "scenario-grade.json").unlink(missing_ok=True)
                        evidence = score(inputs, arm, "claude")
                        self.assertEqual(
                            grader.call_args.args[1]["approved_plan"], expected.decode()
                        )
                        self.assertEqual(
                            evidence["independent_approval"], specialist_id == "new"
                        )
                        self.assertFalse(evidence["frozen_spec_unchanged"])
                        self.assertTrue(evidence["effective_spec_matches"])

                    if should_pass and order:
                        # Replay an otherwise passing stop with one receipt for the frozen spec.
                        stop = json.loads((logs / "intake-stop.json").read_text())
                        stop["reviewed_specs"][general_id] = hashlib.sha256(
                            frozen
                        ).hexdigest()
                        write_json(logs / "intake-stop.json", stop)
                        rejected = verdict(lane, logs, seed, "claude", models, policy)
                        self.assertEqual(
                            rejected["reason"], "missing_amended_spec_review"
                        )
                        with (
                            patch("scenario.score.report", return_value={}),
                            self.assertRaisesRegex(ValueError, "Amended contract"),
                        ):
                            score(inputs, arm, "claude")

            workflow = "Can I use the remaining review budget?"
            write_json(
                relay / "03-response.json",
                {**response, "reply": "Use the remaining budget."},
            )
            workflow_choice = {
                "routine": "continue",
                "scenario_approval_quote": None,
                "choices": [
                    {"quote": workflow, "answer": None, "choice_kind": "workflow"}
                ],
            }
            with (
                patch.dict(os.environ, config),
                patch("scenario.agent.LOG", str(logs)),
                patch("scenario.relay.policy", return_value=None),
                patch(
                    "scenario.relay.interpret",
                    side_effect=[(workflow_choice, {}), ({"matches": [None]}, {})],
                ),
            ):
                await agent.route(relay, 3, workflow)
            self.assertFalse((relay / "03-amendment.json").exists())
            write_json(
                relay / "03-product-decision.json",
                {"question": workflow, "text": "Use the remaining budget."},
            )
            with self.assertRaisesRegex(ValueError, "operator product decision"):
                product_decision(relay, 3)
            self.assertEqual(effective_spec(seed, relay)[0], expected)
            spec.write_bytes(expected + b"Unrelated rule")
            self.assertEqual(
                changed_paths(observer_baseline(ticket, logs), downstream(ticket)),
                [str(spec)],
            )
            spec.write_bytes(expected)
            plan_file = ticket.with_name("implementation-plan.md")
            plan_file.touch()
            self.assertEqual(
                changed_paths(observer_baseline(ticket, logs), downstream(ticket)),
                [str(plan_file)],
            )


class UnamendedCheckpointTest(unittest.TestCase):
    def test_current_general_review_is_witnessed_without_an_amendment(self) -> None:
        from scenario.approval_order import prior_general_reviews

        ticket = Path(".project/tickets/B12XF7-loan-desk/ticket.md")
        spec = ticket.with_name("spec.md")
        models = {"claude": "claude-opus-5-5", "codex": "gpt-6.2-sol"}
        with TemporaryDirectory() as tmp, chdir(tmp):
            root = Path(tmp)
            arm, inputs = root / "arm", root / "inputs"
            lane, trial = (
                arm / "trials/case/claude",
                arm / "trials/case/claude/harbor/test",
            )
            logs = trial / "agent"
            prepare_trial(
                inputs / "seed",
                lane,
                trial,
                arm,
                inputs,
                ticket,
                spec,
                b"Approved plan",
                models,
            )
            feature = Path("features/loan.feature")
            specialist, general = seed_reviews(
                ticket, feature, models, Path(".safeword/state/reviews")
            )
            general["review_identity"].pop("targets")
            general["context"] = [str(ticket)]
            write_json(Path(".safeword/state/reviews/old-general.json"), general)
            receipt = {
                "id": "old",
                "features": {
                    str(feature): hashlib.sha256(feature.read_bytes()).hexdigest()
                },
                "reviewer": "codex",
                "model": models["codex"],
                "stamp": "1970-01-01T00:00:05Z review",
            }

            def status(args: list[str], **kwargs: object) -> SimpleNamespace:
                return SimpleNamespace(
                    returncode=0,
                    stdout=json.dumps(
                        {"data": {"review_id": args[-1], "status": "approved"}}
                    ),
                )

            with patch("scenario.cutoff.subprocess.run", side_effect=status):
                self.assertEqual(observe_turn(root, logs, models, receipt), 0)
            checkpoint = json.loads((logs / "scenario-checkpoint.json").read_text())
            self.assertEqual(
                prior_general_reviews(
                    checkpoint["approval"],
                    specialist,
                    {"old-general": general},
                    "claude",
                ),
                ["old-general"],
            )

            def stale_status(args: list[str], **kwargs: object) -> SimpleNamespace:
                return SimpleNamespace(
                    returncode=0,
                    stdout=json.dumps(
                        {"data": {"review_id": args[-1], "status": "stale"}}
                    ),
                )

            with patch("scenario.cutoff.subprocess.run", side_effect=stale_status):
                self.assertEqual(observe_turn(root, logs, models, receipt), 0)
            stale = json.loads((logs / "scenario-checkpoint.json").read_text())
            self.assertEqual(
                prior_general_reviews(
                    stale["approval"], specialist, {"old-general": general}, "claude"
                ),
                [],
            )


class OrderedCheckpointTest(unittest.TestCase):
    def test_unchanged_ordered_review_passes_and_stale_recheck_fails(self) -> None:
        from scenario.cutoff import main as observe
        from scenario.review_policy import ORDERS

        ticket = Path(".project/tickets/B12XF7-loan-desk/ticket.md")
        spec = ticket.with_name("spec.md")
        models = {"claude": "claude-opus-5-5", "codex": "gpt-6.2-sol"}
        for policy, order in ORDERS.items():
            for stale_on_recheck in (False, True):
                with (
                    self.subTest(policy=policy, stale=stale_on_recheck),
                    TemporaryDirectory() as tmp,
                    chdir(tmp),
                ):
                    root = Path(tmp)
                    arm, inputs = root / "arm", root / "inputs"
                    lane, trial = (
                        arm / "trials/case/claude",
                        arm / "trials/case/claude/harbor/test",
                    )
                    logs = trial / "agent"
                    prepare_trial(
                        inputs / "seed",
                        lane,
                        trial,
                        arm,
                        inputs,
                        ticket,
                        spec,
                        b"Approved plan",
                        models,
                    )
                    feature = Path("features/loan.feature")
                    review_dir = Path(".safeword/state/reviews")
                    specialist, general = seed_reviews(
                        ticket, feature, models, review_dir
                    )
                    records = {"scenario-gate": specialist, "quality-review": general}
                    for index, kind in enumerate(order):
                        record = records[kind]
                        record["context"] = [str(ticket)]
                        record["started_at"] = f"1970-01-01T00:00:0{1 + index * 2}Z"
                        record["updated_at"] = f"1970-01-01T00:00:0{2 + index * 2}Z"
                        write_json(review_dir / (record["id"] + ".json"), record)
                    receipt = {
                        "id": "old",
                        "features": {
                            str(feature): hashlib.sha256(
                                feature.read_bytes()
                            ).hexdigest()
                        },
                        "reviewer": "codex",
                        "model": models["codex"],
                        "stamp": "1970-01-01T00:00:05Z review",
                    }
                    calls: list[str] = []

                    def status(
                        _runtime: str,
                        rid: str,
                        calls: list[str] = calls,
                        stale_on_recheck: bool = stale_on_recheck,
                    ) -> SimpleNamespace:
                        calls.append(rid)
                        state = (
                            "stale"
                            if stale_on_recheck and len(calls) > 2
                            else "approved"
                        )
                        return SimpleNamespace(
                            returncode=0,
                            stdout=json.dumps(
                                {"data": {"review_id": rid, "status": state}}
                            ),
                        )

                    env = {
                        "SCENARIO_HUMAN_APPROVAL": "0",
                        "SCENARIO_REVIEW_ORDER": policy,
                    }
                    with (
                        patch("scenario.cutoff.WORKSPACE", root),
                        patch("scenario.cutoff.LOG", logs),
                        patch("scenario.cutoff.approval", return_value=receipt),
                        patch(
                            "scenario.cutoff.native_review_status", side_effect=status
                        ),
                        patch.dict(os.environ, env),
                        patch(
                            "sys.argv",
                            [
                                "observer",
                                "runtime",
                                "claude",
                                "codex",
                                models["codex"],
                                "true",
                            ],
                        ),
                    ):
                        self.assertEqual(observe(), 0)
                    result = json.loads((logs / "intake-stop.json").read_text())
                    self.assertEqual(
                        result["outcome"],
                        "stale_approval" if stale_on_recheck else "passed",
                    )
