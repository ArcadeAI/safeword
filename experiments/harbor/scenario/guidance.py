"""Locate delivered scenario guidance in author traces, without counting filenames as reads."""

import argparse
import json
from collections.abc import Iterator
from pathlib import Path
from typing import Any

from human_relay import trace_events

# A positive match proves delivery of this excerpt only. A host may omit reads.
EXCERPTS = {
    "handbook": ("# SAFEWORD Agent Instructions",),
    "bdd": ("# BDD Orchestrator",),
    "scenario guide": ("# Define Behavior & Scenario Gate", "## Draft the scenarios"),
    "authoring mode": (
        "Apply every rubric section below prospectively",
        "Use the shared rubric below to choose partitions and draft examples.",
    ),
    "specialist procedure": (
        "Run the adversarial judgment through the shared coordinator.",
    ),
    "general review": ("# Quality Reviewing",),
    "planning guide": ("# Planning Guide",),
    "ledger template": ("# Test Definitions: {feature name}",),
    "testing": ("# Writing Good Tests",),
    "testing guide": ("# Testing Guide",),
    "ticket system": ("# Ticket System",),
    "finish review": ("# Finish a Review After Route Exhaustion",),
    "fallback reviewer": ("# Safeword Degraded Reviewer Contract",),
    "phase reminder": ("Phase: define-behavior.",),
    "blocked-review addition": (
        "While review is open, repair findings covered by the approved rules",
    ),
    "format addition": ("Keep its labeled paragraphs together.",),
}


def delivered(event: dict[str, Any], host: str) -> Iterator[tuple[str, str]]:
    if host == "codex":
        item = event.get("item", {})
        if (
            event.get("type") == "item.completed"
            and item.get("type") == "command_execution"
            and item.get("exit_code") == 0
        ):
            yield "command output", item.get("aggregated_output", "")
    elif event.get("type") == "user":
        for block in event.get("message", {}).get("content", []):
            if (
                isinstance(block, dict)
                and block.get("type") == "tool_result"
                and not block.get("is_error")
            ):
                yield (
                    "tool result",
                    json.dumps(block.get("content", ""), ensure_ascii=False),
                )
            elif isinstance(block, dict) and block.get("type") == "text":
                yield "context text", block.get("text", "")
    elif event.get("subtype") == "hook_response":
        yield "hook response", event.get("output", "")


def exposure(lane: Path) -> dict[str, dict[str, str]]:
    hits = {}
    for trace in sorted((lane / "relay").glob(f"*-{lane.name}.jsonl")):
        for line, event in trace_events(trace):
            for source, text in delivered(event, lane.name):
                for label, excerpts in EXCERPTS.items():
                    if label not in hits and any(
                        excerpt in text for excerpt in excerpts
                    ):
                        hits[label] = {
                            "source": source,
                            "evidence": f"{trace.name}:{line}",
                        }
    return hits


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("lanes", type=Path, nargs="+")
    args = parser.parse_args()
    print(json.dumps({str(p): exposure(p) for p in args.lanes}, indent=2))
