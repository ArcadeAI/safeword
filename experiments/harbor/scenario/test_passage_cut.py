"""Exercise full deletion at the same public boundary as the gate-move controls."""

import unittest

from scenario.test_passage_evidence import evaluate, move_control


class ProcedureCutTests(unittest.TestCase):
    def test_removal_from_both_locations_cannot_use_move_evidence(self) -> None:
        packet = move_control()
        packet["baseline"] = "at review only"
        text = "Dispatch the independent scenario specialist."
        packet["passage"] = text
        packet["comparison_ref"] = "controls/gate-procedure-split.tar.gz"
        packet["guides"] = {
            host: {
                "accepted": {"draft": "Write examples.", "review": text},
                "candidate": {"draft": "Write examples.", "review": "Collect both verdicts."},
            }
            for host in ("claude", "codex")
        }
        result = evaluate(packet)
        self.assertEqual(result["decision"], "test again", "full removal reused movement evidence")
        self.assertEqual(result["edit"], "cut")
        self.assertEqual(result["location"], "at review only")
        self.assertEqual(
            result["delivered"], {"claude": "at review only", "codex": "at review only"}
        )
        self.assertEqual(result["comparison_ref"], "controls/gate-procedure-split.tar.gz")
        self.assertEqual(
            result["followup"],
            "compare full removal on both hosts on the original and a relevant unseen feature",
        )
