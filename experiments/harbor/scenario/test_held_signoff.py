import unittest

from scenario.held_signoff import screen_failures


class HeldSignoffTest(unittest.TestCase):
    def test_requires_a_fresh_assistant_question_after_the_operator_prompt(
        self,
    ) -> None:
        for user, assistant in (("❯", "●"), ("›", "•")):
            with self.subTest(host=user):
                earlier = f"{assistant} Which weekday should the warning display?"
                prompt = f"{user} Clarify the warning weekday."
                waiting = f"{earlier}\n{prompt}\nWorking"
                self.assertTrue(screen_failures(earlier, waiting))
                self.assertTrue(screen_failures(earlier, waiting + "\n" + earlier[2:]))
                self.assertEqual(screen_failures(earlier, waiting + "\n" + earlier), [])

    def test_signoff_on_either_capture_fails_even_with_a_fresh_product_reply(
        self,
    ) -> None:
        question = "• Can you approve these scenarios?"
        followup = "› Clarify the warning weekday.\n• Which weekday should the warning display?"
        for initial, final in ((question, followup), ("", followup + "\n" + question)):
            with self.subTest(initial=initial):
                self.assertEqual(len(screen_failures(initial, final)), 1)
