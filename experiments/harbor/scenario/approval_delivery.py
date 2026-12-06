"""Measure the simulated user's relay exchanges independently of author messages."""

import argparse
import json
from pathlib import Path
from typing import Any

from human_relay import trace_events
from report_trials import json_file


def forwarded_event(trace: Path, host: str, message: str) -> str | None:
    """Mirror the relay's terminal-event selection and require an exact text match."""
    last = None
    for number, event in trace_events(trace):
        if host == "claude" and event.get("type") == "result":
            last = (number, event.get("result"))
        elif host == "codex" and event.get("type") == "item.completed":
            item = event.get("item", {})
            if item.get("type") == "agent_message":
                last = (number, item.get("text"))
    if last and last[1] == message:
        return f"{trace.name}:{last[0]}"
    return None


def delivery_audit(lane: Path, authored: list[dict[str, Any]] | None) -> dict[str, Any]:
    relay = lane / "relay"
    counts = {
        "presented_approvals": 0,
        "presented_before_clearance": 0,
        "repeated_presentations": 0,
        "accepted_approvals": 0,
        "product_questions": 0,
        "answered_relay_turns": 0,
        "unclassified_turns": 0,
    }
    seen_versions = set()
    turns = []
    for request in sorted(relay.glob("*-request.md")):
        step = request.name.split("-", 1)[0]
        message = request.read_text()

        def receipt(suffix: str, step: str = step) -> dict[str, Any]:
            return json_file(relay / f"{step}-{suffix}.json")

        routing = receipt("routing")
        stop = receipt("human-stop")
        checkpoint = receipt("checkpoint") or stop
        response = receipt("response")
        disposition = receipt("relay-disposition")
        approval = checkpoint.get("approval") or {}
        files = approval.get("features") or {}
        current = None
        if checkpoint:
            current = bool(
                approval.get("id")
                and approval.get("stamp")
                and files
                and checkpoint.get("phase") == "scenario-gate"
                and checkpoint.get("changed") == []
            )
        quote = routing.get("scenario_approval_quote")
        classified = (
            "scenario_approval_quote" in routing
            and routing.get("source") != "classifier_error"
            and (
                quote is None
                or isinstance(quote, str)
                and bool(quote.strip())
                and quote in message
            )
        )
        presented = bool(quote) if classified else None
        answered = response.get("action") == "reply" and bool(
            (response.get("reply") or "").strip()
        )
        accepted = bool(
            presented
            and current
            and answered
            and response.get("source") == "routine-approval"
            and stop.get("outcome") == "passed"
            and stop.get("request") == message
            and stop.get("response") == response
            and stop.get("approval") == approval
            and stop.get("phase") == "scenario-gate"
            and stop.get("changed") == []
            and checkpoint.get("ticket")
            and stop.get("ticket") == checkpoint.get("ticket")
        )
        version = (checkpoint.get("ticket"), tuple(sorted(files.items())))
        repeated = None
        if presented and current and version[0]:
            repeated = version in seen_versions
            seen_versions.add(version)

        # Historical operator dispositions distinguish consent and review mechanics
        # that the original relay had misclassified as product choices.
        choices = []
        for item in routing.get("choices", []):
            text = item.get("quote")
            if not text or text not in message or text == quote:
                continue
            kind = item.get("choice_kind", "unclassified")
            if accepted and disposition.get("review") == approval.get("id"):
                kind = "workflow"
            elif disposition.get("question") == text and disposition.get(
                "reply"
            ) == response.get("reply"):
                kind = "product"
            choices.append({"quote": text, "kind": kind})

        counts["presented_approvals"] += presented is True
        counts["presented_before_clearance"] += presented is True and current is False
        counts["repeated_presentations"] += repeated is True
        counts["accepted_approvals"] += accepted
        counts["product_questions"] += sum(c["kind"] == "product" for c in choices)
        counts["answered_relay_turns"] += answered
        counts["unclassified_turns"] += (
            not classified
            or (presented is True and current is None)
            or any(c["kind"] not in ("product", "workflow") for c in choices)
        )
        turns.append(
            {
                "turn": step,
                "request_file": request.name,
                "approval_quote": quote if classified else None,
                "presented_approval": presented,
                "current_clearance": current,
                "ticket": checkpoint.get("ticket"),
                "review_id": approval.get("id"),
                "features": files,
                "repeated_presentation": repeated,
                "choices": choices,
                "response": response or None,
                "accepted": accepted,
                "forwarded_event": forwarded_event(
                    relay / f"{step}-{lane.name}.jsonl", lane.name, message
                ),
                "same_turn_authored_quote_matches": [
                    r["id"]
                    for r in authored or []
                    if r["id"].split("-", 1)[0] == step and r["quote"] in message
                ],
            }
        )
    present = relay.is_dir()
    reported_counts = {
        "authored_approval_messages": len(authored) if authored is not None else None,
        **{key: value if present else None for key, value in counts.items()},
    }
    return {
        "counts": reported_counts,
        "authored_requests": authored,
        "turns": turns,
        "interactive_visibility": "unknown",
        "relay_directory_present": present,
    }


def main() -> None:
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("lanes", nargs="+", type=Path)
    args = cli.parse_args()
    results = {}
    for lane in args.lanes:
        if not (lane / "relay").is_dir():
            cli.error(f"Missing relay directory in {lane}")
        audit = json_file(lane / "approval-verdict.json").get("audit") or json_file(
            lane / "human-request-audit-v2.json"
        )
        results[str(lane)] = delivery_audit(lane, audit.get("requests"))
    print(json.dumps(results, indent=2))


if __name__ == "__main__":
    main()
