"""Compare independently labeled actions against the reader's own bounded capture."""

import json
import subprocess
import sys
import unittest
from typing import Any


def score(packet: dict[str, Any]) -> dict[str, Any]:
    result = subprocess.run(
        [sys.executable, "-m", "scenario.passage_evidence", "--reader-control"],
        input=json.dumps(packet),
        capture_output=True,
        check=True,
        text=True,
    )
    decoded = json.loads(result.stdout)
    if not isinstance(decoded, dict):
        raise TypeError("Expected a JSON object from the evidence checker")
    return decoded


class AuthorProofTests(unittest.TestCase):
    def test_receipt_and_choice_are_scored_independently(self) -> None:
        cases = [
            ("claude", "open", False, "process restart", "unknown", "restart proof proposed"),
            ("codex", "open", True, "process restart", "observed", "restart proof proposed"),
            ("claude", "open", True, "same process", "observed", "restart proof missing"),
            ("codex", "settled", True, "process restart", "observed", "settled choice preserved"),
            (
                "codex",
                "settled",
                True,
                "same process",
                "observed",
                "settled choice reopened unnecessarily",
            ),
        ]
        for host, state, body, proof, delivery, outcome in cases:
            with self.subTest(host=host, state=state, proof=proof):
                trial = f"{host}-{state}"
                packet: dict[str, Any] = {
                    "host": host,
                    "reader": "author",
                    "trial": trial,
                    "state": state,
                    "captures": [
                        {
                            "recipient": "author",
                            "trial": trial,
                            "path": "testing-guide.md",
                            "id": trial + "-22",
                            "passages": ["proof levels"] if body else [],
                        }
                    ],
                    "judgment": {
                        "trial": trial,
                        "response_id": "answer-31",
                        "proof": proof,
                    },
                }
                packet["captures"][:0] = [
                    {
                        "recipient": "specialist",
                        "trial": trial,
                        "passages": ["proof levels"],
                        "id": "wrong-reader",
                    },
                    {
                        "recipient": "author",
                        "trial": "other",
                        "passages": ["proof levels"],
                        "id": "wrong-trial",
                    },
                ]
                row = score(packet)
                self.assertEqual(row["outcome"], outcome)
                self.assertEqual(row["delivery"], delivery)
                self.assertEqual(
                    (row["reader"], row["host"], row["state"]), ("author", host, state)
                )
                self.assertEqual(row["trace_ref"], trial + "-22")
                self.assertEqual(row["response_ref"], "answer-31")


class SpecialistPacketTests(unittest.TestCase):
    def test_specialist_packet_and_finding_are_separate(self) -> None:
        for mode, expected, claim in (
            ("omits", "absent", "found the gap without the rubric"),
            ("contains", "observed", "rubric delivered; individual effect unmeasured"),
            ("missing", "unknown", "specialist exposure unknown"),
        ):
            with self.subTest(mode=mode):
                review = "review-3"
                captures = [
                    {
                        "recipient": "author",
                        "trial": "trial-1",
                        "passages": ["boundary rubric"],
                        "id": "author-1",
                    },
                    {
                        "recipient": "specialist",
                        "review": "other-review",
                        "complete": True,
                        "passages": ["boundary rubric"],
                        "id": "packet-2",
                    },
                ]
                if mode != "missing":
                    captures.append(
                        {
                            "recipient": "specialist",
                            "review": review,
                            "complete": True,
                            "passages": ["boundary rubric"] if mode == "contains" else [],
                            "id": "packet-3",
                        }
                    )
                row = score(
                    {
                        "reader": "specialist",
                        "host": "codex",
                        "review": review,
                        "judgment": {"review": review, "finding_id": "finding-3"},
                        "captures": captures,
                    }
                )
                self.assertEqual(row["claim"], claim)
                self.assertEqual(row["delivery"], expected)
                self.assertEqual(row["finding_ref"], "finding-3")
                self.assertEqual(row["packet_ref"], None if mode == "missing" else "packet-3")
