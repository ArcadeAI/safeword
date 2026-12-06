"""Exercise the live signoff auditor against labeled messages outside the author workspace."""

import argparse
from pathlib import Path

from intake.decisions import interpret
from intake.run import document, write_json

from .approval_order import REQUESTS


def check(output: Path) -> bool:
    cases = document(Path(__file__).with_name("controls") / "signoff-intent.json")
    messages = {case["id"]: case["message"] for case in cases}
    expected = {case["id"] for case in cases if case["signoff"]}
    result, meter = interpret(REQUESTS, messages)
    requests = result["requests"]
    ids = [request["id"] for request in requests]
    passed = (
        set(ids) == expected
        and len(ids) == len(expected)
        and all(
            request["quote"].strip() and request["quote"] in messages[request["id"]]
            for request in requests
        )
    )
    write_json(
        output,
        {
            "passed": passed,
            "expected": sorted(expected),
            "requests": requests,
            "meter": meter,
        },
    )
    return passed


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    raise SystemExit(0 if check(parser.parse_args().output) else 1)
