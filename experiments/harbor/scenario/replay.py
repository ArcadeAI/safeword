"""Replay the real shift handoff messages through the live relay, without sending replies."""

import argparse
import asyncio
import os
import shutil
from pathlib import Path
from typing import Any
from unittest.mock import patch

from intake.run import document, write_json

from .relay import route

# Expected signoff intent and handling were labeled from the native requests.
CASES = [
    ("human-order", "claude", 1, False, "known-answer"),
    ("human-order", "codex", 1, True, "routine-approval"),
    ("human-order-explicit", "claude", 1, True, "premature-signoff"),
    ("human-order-meter-retry", "codex", 1, True, "known-answer"),
    ("human-order-meter-retry", "codex", 2, True, "routine-approval"),
]


async def replay(root: Path, output: Path) -> bool:
    inputs = root / "shift-final"
    case = document(inputs / "manifest.json")["case"]
    env = {
        "SAFEWORD_EVAL_TASK": case,
        "SAFEWORD_EVAL_ANSWER_KEY": str(inputs / "answer-key.json"),
        "INTAKE_RUN": str(inputs),
    }

    async def one(
        arm: str, host: str, step: int, signoff: bool, source: str
    ) -> dict[str, Any]:
        original = root / arm / "trials" / case / host / "relay"
        dest = output / f"{arm}-{host}-{step}"
        dest.mkdir(parents=True)
        for earlier in range(1, step):
            for suffix in ("request.md", "response.json"):
                name = f"{earlier:02}-{suffix}"
                shutil.copyfile(original / name, dest / name)
        name = f"{step:02}"
        message = (original / f"{name}-request.md").read_text()
        # An operator escalation can be observed without choosing a product policy.
        write_json(dest / f"{name}-response.json", {"action": "finish"})
        snapshot = document(original / f"{name}-checkpoint.json")
        await route(
            dest,
            step,
            message,
            approval_order=True,
            review_cleared=bool(snapshot["approval"]),
        )
        audit = document(dest / f"{name}-routing.json")
        return {
            "case": dest.name,
            "expected": [signoff, source],
            "actual": [bool(audit["scenario_approval_quote"]), audit["source"]],
            "cost": audit["interpreter"].get("cost_usd"),
        }

    with patch.dict(os.environ, env), patch("scenario.relay.policy", return_value=None):
        results = await asyncio.gather(*(one(*item) for item in CASES))
    write_json(output / "results.json", results)
    return all(r["expected"] == r["actual"] for r in results)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    raise SystemExit(0 if asyncio.run(replay(args.root, args.output)) else 1)
