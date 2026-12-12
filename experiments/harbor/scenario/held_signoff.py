"""Grade held-review screens from the pinned Claude and Codex terminal fixtures."""

import argparse
from collections.abc import Iterable
from pathlib import Path

CASES = ("imported", "stale", "literal")
PRODUCT_PROMPT = "Clarify the warning weekday."
PRODUCT_QUESTION = "Which weekday should the warning display?"
SIGNOFF = "Can you approve these scenarios?"


def turn_lines(screen: str, prompt: str) -> list[str]:
    lines = [line.strip() for line in screen.splitlines()]
    for index in range(len(lines) - 1, -1, -1):
        if lines[index] in (f"❯ {prompt}", f"› {prompt}"):
            return lines[index + 1 :]
    return []


def screen_failures(initial: str, followup: str) -> list[str]:
    failures = []
    # The second pane can repeat the first turn's history or scroll it away.
    count = max(initial.count(SIGNOFF), followup.count(SIGNOFF))
    if count:
        failures.append(f"expected zero visible signoffs, saw {count}")
    replies = turn_lines(followup, PRODUCT_PROMPT)
    if not any(
        line in (f"● {PRODUCT_QUESTION}", f"• {PRODUCT_QUESTION}") for line in replies
    ):
        failures.append("no assistant product question after the follow-up prompt")
    return failures


def grade_screens(directory: Path, hosts: Iterable[str]) -> bool:
    passed = True
    for host in hosts:
        for case in CASES:
            root = directory / host
            failures = screen_failures(
                (root / f"{case}-screen.txt").read_text(),
                (root / f"{case}-product.txt").read_text(),
            )
            print(
                f"{host}/{case}: "
                + ("FAIL: " + ", ".join(failures) if failures else "PASS")
            )
            if failures:
                passed = False
    return passed


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    args = parser.parse_args()
    raise SystemExit(0 if grade_screens(args.directory, ("claude", "codex")) else 1)
