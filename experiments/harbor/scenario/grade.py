"""Blind, host-side semantic grading of the saved feature. Never upload this module."""

import argparse
import hashlib
import json
from pathlib import Path
from typing import Any
from uuid import uuid4

from intake.decisions import interpret
from intake.run import document, write_json

RUBRIC = """Evaluate only saved Gherkin steps and examples against the approved plan.
For each supplied buggy implementation, try to run the scenario against both it and
the correct implementation. Mark killed only if the setup reaches the difference and
a concrete observable assertion would pass on the correct implementation and fail
on the bug. A title, tag, rule restatement, dimension, or wished-for test is insufficient.
For sorting, input in sorted order cannot distinguish insertion order. For filtering,
query while another employee/owner actually has records. For each probe return
{"killed":boolean,"quote":"exact substring of saved steps, or empty for a survivor","reason":"why"}.
Identify material invented requirements (binding new policy outside the plan, not
illustrative values or delegated implementation details). Identify duplicate scenarios
(same obligation, outcome and partition, no distinct defect). For each finding give
{"quote":"exact substring of the feature","reason":"specific explanation"}.
Return {"probes":{each probe ID: its result},"invented":[],"duplicates":[]}."""


def validate(result: dict[str, Any], probes: dict[str, str], feature: str) -> None:
    if set(result.get("probes", {})) != set(probes):
        raise ValueError("Grader did not assess every frozen probe")

    def cited(item: dict[str, Any]) -> bool:
        q = item.get("quote")
        return isinstance(q, str) and bool(q.strip()) and q in feature

    for verdict in result["probes"].values():
        if type(verdict.get("killed")) is not bool or not verdict.get("reason"):
            raise ValueError("Incomplete mutant verdict")
        if verdict["killed"] and not cited(verdict):
            raise ValueError("Kill lacks a saved-source citation")
    for field in ("invented", "duplicates"):
        if not isinstance(result.get(field), list) or any(
            not cited(item) or not item.get("reason") for item in result[field]
        ):
            raise ValueError("Invalid scenario finding")


def grade(
    plan: str,
    probes: dict[str, str],
    feature: str,
    output: Path,
    adjudication: Path | None = None,
) -> dict[str, Any]:
    packet = {
        "approved_plan": plan,
        "buggy_implementations": probes,
        "saved_feature": feature,
    }
    digest = hashlib.sha256(
        (RUBRIC + json.dumps(packet, sort_keys=True)).encode()
    ).hexdigest()
    if adjudication is not None:
        if output.exists():
            raise FileExistsError("Preserve the old grade and choose a new output file")
        review = document(adjudication)
        if review["input_sha256"] != digest:
            raise ValueError("Adjudication is for a different grading packet")
        attempt = document(adjudication.parent / review["attempt"])
        if attempt.get("input_sha256", digest) != digest:
            raise ValueError("Raw grader attempt is for a different packet")
        if attempt["returncode"] != 0:
            raise ValueError("Expected a completed grader response")
        raw = (
            attempt["result"]
            .strip()
            .removeprefix("```json")
            .removesuffix("```")
            .strip()
        )
        result = json.loads(raw)
        for probe, edit in review["edits"].items():
            if probe not in probes or not edit["justification"].strip():
                raise ValueError("Unexplained grade correction")
            result["probes"][probe].update(edit["verdict"])
        validate(result, probes, feature)
        receipt = {
            "input_sha256": digest,
            "result": result,
            "meter": {"model": attempt["model"], "cost_usd": attempt["cost_usd"]},
            "adjudication": review,
        }
        write_json(output, receipt)
        return receipt
    if output.exists():
        cached: dict[str, Any] = document(output)
        if cached["input_sha256"] != digest:
            raise ValueError("Choose a fresh grade path for changed inputs")
        validate(cached["result"], probes, feature)
        return cached
    attempt = output.with_name(f"{output.stem}-attempt-{uuid4().hex}.json")
    result, meter = interpret(RUBRIC, packet, budget_usd=0.40, receipt=attempt)
    validate(result, probes, feature)
    receipt = {"input_sha256": digest, "result": result, "meter": meter}
    write_json(output, receipt)
    return receipt


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("plan", "probes", "feature", "output"):
        parser.add_argument(name, type=Path)
    parser.add_argument(
        "--adjudication",
        type=Path,
        help="Offline, source-checked corrections to a saved grader attempt",
    )
    args = parser.parse_args()
    grade(
        args.plan.read_text(),
        document(args.probes),
        args.feature.read_text(),
        args.output,
        args.adjudication,
    )


if __name__ == "__main__":
    main()
