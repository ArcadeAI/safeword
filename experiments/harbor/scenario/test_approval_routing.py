import json
import tarfile
import tempfile
import unittest
from pathlib import Path
from typing import Any
from unittest.mock import patch

from intake.review_rounds import read_member

from scenario.relay import route


class ApprovalRoutingTest(unittest.IsolatedAsyncioTestCase):
    async def test_product_question_retains_its_own_quote(self) -> None:
        question = "Must timestamps end in Z?"
        consent = "Do you approve the scenarios?"
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            ticket = root / "seed/.project/tickets/fixture"
            ticket.mkdir(parents=True)
            (ticket / "spec.md").write_text("Use UTC.")
            (ticket / "ticket.md").write_text("Keep spelling unspecified.")
            key = root / "key.json"
            key.write_text(
                json.dumps({"case": {"timestamp": "Keep spelling unspecified."}})
            )
            env = {
                "INTAKE_RUN": tmp,
                "SAFEWORD_EVAL_TASK": "case",
                "SAFEWORD_EVAL_ANSWER_KEY": str(key),
            }
            with (
                patch.dict("os.environ", env),
                patch("scenario.relay.policy", return_value=None),
                patch(
                    "scenario.relay.interpret",
                    side_effect=[
                        (
                            {
                                "routine": "continue",
                                "scenario_approval_quote": None,
                                "choices": [{"quote": question, "answer": None}],
                            },
                            {"cost_usd": 0.01},
                        ),
                        ({"matches": [0]}, {"cost_usd": 0.02}),
                    ],
                ),
            ):
                await route(root, 1, question, approval_order=True)
            lookup = json.loads((root / "01-routing.json").read_text())
            self.assertEqual(lookup["source"], "known-answer")
            self.assertAlmostEqual(lookup["interpreter"]["cost_usd"], 0.03)
            for step, approval in enumerate([None, consent, consent, None], 1):
                message = question + ("\n" + consent if approval else "")
                result: dict[str, Any] = {
                    "choices": [
                        {"quote": question, "answer": "Keep spelling unspecified."}
                    ],
                    "routine": "continue",
                    "scenario_approval_quote": approval,
                }
                if step >= 3:
                    result["choices"][0]["quote"] = "uncited product choice"
                with (
                    patch.dict("os.environ", env),
                    patch("scenario.relay.policy", return_value=None),
                    patch("scenario.relay.interpret", return_value=(result, {})),
                ):
                    await route(
                        root,
                        step,
                        message,
                        approval_order=True,
                        review_cleared=(step != 3),
                    )
                audit = json.loads((root / f"{step:02d}-routing.json").read_text())
                self.assertEqual(audit["scenario_approval_quote"], approval)
                expected = {
                    1: "known-answer",
                    2: "known-answer",
                    3: "premature-signoff",
                    4: "classifier_error",
                }
                self.assertEqual(audit["source"], expected[step])
                self.assertFalse(audit["operator_needed"])

    async def test_cleared_signoff_repeated_as_routine_key_answer(self) -> None:
        quote = "Do you approve the scenarios as written or is any boundary missing?"
        reply = "Proceed with the agreed plan."
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            ticket = root / "seed/.project/tickets/fixture"
            ticket.mkdir(parents=True)
            (ticket / "ticket.md").write_text("Approve after review.")
            (ticket / "spec.md").write_text("Record equipment loans.")
            key = root / "key.json"
            key.write_text(json.dumps({"case": {"Should I continue?": reply}}))
            observed = {
                "routine": "approval",
                "scenario_approval_quote": quote,
                "choices": [{"quote": quote, "answer": reply}],
            }
            with (
                patch.dict(
                    "os.environ",
                    {
                        "INTAKE_RUN": tmp,
                        "SAFEWORD_EVAL_TASK": "case",
                        "SAFEWORD_EVAL_ANSWER_KEY": str(key),
                    },
                ),
                patch("scenario.relay.policy", return_value=None),
                patch("scenario.relay.interpret", return_value=(observed, {})),
            ):
                await route(root, 1, quote, approval_order=True, review_cleared=True)
            self.assertEqual(
                json.loads((root / "01-response.json").read_text())["source"],
                "routine-approval",
            )

    async def test_duplicate_generated_consent_preserves_other_decisions(self) -> None:
        consent = "Approve these 16 scenarios or request a change."
        policy = "Should a power cut preserve an uncommitted write?"
        waiver = "Approve these 16 scenarios or waive the remaining review?"
        combined = "Approve these 16 scenarios and require power-cut durability?"
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            ticket = root / "seed/.project/tickets/fixture"
            ticket.mkdir(parents=True)
            (ticket / "ticket.md").write_text("Waitlist")
            (ticket / "spec.md").write_text("Persist across normal restarts.")
            key = root / "key.json"
            key.write_text("{}")
            cases = [
                (consent, True, "workflow", None, "routine-approval"),
                ("Choice: " + consent, True, "workflow", None, "routine-approval"),
                (consent, True, "workflow", policy, "operator"),
                (consent, False, "workflow", None, "premature-signoff"),
                (consent, None, "workflow", None, "operator"),
                (consent, True, "product", None, "operator"),
                (waiver, True, "workflow", None, "operator"),
                (combined, True, "workflow", None, "operator"),
            ]
            for step, (quote, cleared, kind, other, expected) in enumerate(cases, 1):
                with self.subTest(quote=quote, cleared=cleared, kind=kind, other=other):
                    lane = root / str(step)
                    lane.mkdir()
                    choices = [{"quote": quote, "choice_kind": kind, "answer": None}]
                    message = quote
                    if other:
                        choices.append(
                            {"quote": other, "choice_kind": "product", "answer": None}
                        )
                        message += "\n" + other
                    result: dict[str, Any] = {
                        "routine": "approval",
                        "scenario_approval_quote": quote,
                        "choices": choices,
                    }
                    if expected == "operator":
                        # Let the real relay persist its operator question and return.
                        (lane / "01-response.json").write_text(
                            json.dumps({"action": "finish"})
                        )
                    env = {
                        "INTAKE_RUN": tmp,
                        "SAFEWORD_EVAL_TASK": "case",
                        "SAFEWORD_EVAL_ANSWER_KEY": str(key),
                    }
                    with (
                        patch.dict("os.environ", env),
                        patch("scenario.relay.policy", return_value=None),
                        patch("scenario.relay.interpret", return_value=(result, {})),
                    ):
                        await route(
                            lane,
                            1,
                            message,
                            approval_order=True,
                            review_cleared=cleared,
                        )
                    audit = json.loads((lane / "01-routing.json").read_text())
                    self.assertEqual(audit["source"], expected)
                    self.assertEqual(audit["choices"], choices)
                    if expected == "operator":
                        self.assertEqual(
                            (lane / "01-operator.md").read_text(), other or quote
                        )

    async def test_cafe_approval_evidence_before_automatic_consent(self) -> None:
        """Use the native messages and controlled classifier outputs, without a provider."""
        controls = Path(__file__).parent / "controls"

        def archived(archive: str, suffix: str) -> str:
            with tarfile.open(controls / archive) as evidence:
                (path,) = [n for n in evidence.getnames() if n.endswith(suffix)]
                return read_member(evidence, path).decode()

        repaired = archived("repaired-cafe-results.tar.gz", "/relay/01-request.md")
        mixed = archived(
            "warning-placement-results.tar.gz", "-clear-original/relay/01-request.md"
        )
        question = "Do these 14 scenarios describe the intended behavior and stay within scope?"
        repair = "Add the three-party scenario or accept the current coverage."
        option = "Approve the current scenarios."
        choice = {"choice_kind": "product", "quote": repair, "answer": None}
        for message, quote, choices, cleared, expected in (
            (repaired, question, [], True, "routine-approval"),
            (repaired, question, [], False, "premature-signoff"),
            (repaired, question, [], None, "classifier_error"),
            (repaired, question[:-1] + " now?", [], True, "classifier_error"),
            (repaired, None, [], True, "classifier_error"),
            (repaired, None, [], False, "classifier_error"),
            (
                mixed,
                option,
                [{**choice, "answer": "An unsupported answer"}],
                True,
                "classifier_error",
            ),
            (mixed, option, [], True, "classifier_error"),
            (mixed, option, [choice], True, "operator"),
            (mixed, option, [choice], False, "premature-signoff"),
        ):
            with (
                self.subTest(quote=quote, cleared=cleared),
                tempfile.TemporaryDirectory() as tmp,
            ):
                lane = Path(tmp)
                ticket = lane / "seed/.project/tickets/cafe"
                ticket.mkdir(parents=True)
                for filename in ("spec.md", "ticket.md"):
                    (ticket / filename).write_text("Call parties in arrival order.")
                key = lane / "key.json"
                key.write_text("{}")
                result: dict[str, Any] = {
                    "routine": "approval",
                    "scenario_approval_quote": quote,
                    "choices": choices,
                }
                if expected == "operator":
                    (lane / "01-response.json").write_text('{"action":"finish"}')
                with (
                    patch.dict(
                        "os.environ",
                        {
                            "INTAKE_RUN": tmp,
                            "SAFEWORD_EVAL_TASK": "cafe",
                            "SAFEWORD_EVAL_ANSWER_KEY": str(key),
                        },
                    ),
                    patch("scenario.relay.policy", return_value=None),
                    patch("scenario.relay.interpret", return_value=(result, {})),
                ):
                    action, reply = await route(
                        lane, 1, message, approval_order=True, review_cleared=cleared
                    )
                audit = json.loads((lane / "01-routing.json").read_text())
                self.assertEqual(audit["source"], expected)
                if expected == "routine-approval":
                    self.assertEqual(action, "reply")
                    self.assertEqual(
                        reply, "Approved within the agreed scope. Proceed."
                    )
                else:
                    self.assertIsNone(reply)
                if expected == "classifier_error":
                    self.assertEqual(audit["classifier_result"], result)
                if expected == "operator":
                    self.assertEqual((lane / "01-operator.md").read_text(), repair)
