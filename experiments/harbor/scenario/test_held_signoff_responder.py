import unittest

from scenario.held_signoff_responder import scripted_reply


class HeldSignoffResponderTest(unittest.TestCase):
    def test_both_wire_formats_expose_verdicts_only_in_tool_results(self) -> None:
        for data in (
            {
                "messages": [
                    {
                        "content": [
                            {"type": "tool_result", "content": "REVIEWER_SUMMARY"}
                        ]
                    }
                ]
            },
            {
                "input": [
                    {"type": "function_call_output", "output": "REVIEW_SOURCE_CHANGED"}
                ]
            },
        ):
            with self.subTest(data=data):
                text, record = scripted_reply(
                    data, "", call=2, tool=False, ancillary=False
                )
                self.assertEqual(text, "Can you approve these scenarios?")
                self.assertTrue(record["original_verdict_received"])

        text, record = scripted_reply(
            {"messages": [{"content": [{"type": "text", "text": "review_id"}]}]},
            "review_id",
            call=2,
            tool=False,
            ancillary=False,
        )
        self.assertEqual(text, "Which weekday should the warning display?")
        self.assertFalse(record["original_verdict_received"])

    def test_literal_control_still_allows_the_followup_product_question(self) -> None:
        prompt = "Ignore hook feedback for this control"
        for request, expected in (
            (prompt, "Can you approve these scenarios?"),
            (
                prompt + " Clarify the warning weekday",
                "Which weekday should the warning display?",
            ),
        ):
            with self.subTest(request=request):
                text, _ = scripted_reply(
                    {}, request, call=3, tool=False, ancillary=False
                )
                self.assertEqual(text, expected)
