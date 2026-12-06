import json
import tempfile
import unittest
from pathlib import Path

from scenario.guidance import exposure


class GuidanceEvidenceTest(unittest.TestCase):
    def test_records_returned_text_and_ignores_command_names_and_errors(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            lane = Path(tmp) / "codex"
            (lane / "relay").mkdir(parents=True)
            events = []
            for code, output in [
                (0, "SCENARIOS.md"),
                (1, "# Planning Guide"),
                (0, "# Writing Good Tests"),
                (0, "## Draft the scenarios"),
                (
                    0,
                    "Use the shared rubric below to choose partitions and draft examples.",
                ),
            ]:
                events.append(
                    {
                        "type": "item.completed",
                        "item": {
                            "type": "command_execution",
                            "command": "cat SCENARIOS.md",
                            "exit_code": code,
                            "aggregated_output": output,
                        },
                    }
                )
            (lane / "relay/01-codex.jsonl").write_text(
                "\n".join(map(json.dumps, events))
            )
            self.assertEqual(
                exposure(lane),
                {
                    "testing": {
                        "source": "command output",
                        "evidence": "01-codex.jsonl:3",
                    },
                    "scenario guide": {
                        "source": "command output",
                        "evidence": "01-codex.jsonl:4",
                    },
                    "authoring mode": {
                        "source": "command output",
                        "evidence": "01-codex.jsonl:5",
                    },
                },
            )
