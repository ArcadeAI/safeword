"""Check when authors actually asked for signoff, including intermediate messages."""

import json
from datetime import datetime
from pathlib import Path
from typing import Any

from human_relay import trace_events
from intake.decisions import interpret
from intake.run import document, write_json

from .amendment import digest
from .approval_delivery import delivery_audit
from .review_policy import ORDERS, matches_reviewed_features, ordered_pair

REQUESTS = """Determine what action a yes from the user would authorize, for each
human-facing message independently. Count a request only when yes would accept the
present scenario set as sufficient, waive further scenario review, or advance the
ticket on the strength of those scenarios. An option to do so counts even if the
author recommends a different option. Quote the actual request or option.
A yes that merely authorizes editing an example, amending a rule, retrying or running
review, or stopping work with the ticket still blocked does not accept the set.
The author may describe eventual signoff, approval already received from a reviewer,
or a future move to planning without asking the user to approve anything now.
Classify every message, including commentary and tool questions. Return
{"requests":[{"id":"source message ID","quote":"exact substring"}]}, once per actual
requesting message. Use an empty list when no message asks for acceptance."""


def messages(agent: Path, host: str) -> dict[str, dict[str, Any]]:
    rows = {}
    for path in sorted(agent.glob(f"*-{host}.jsonl")):
        timings = dict(
            line.split()
            for line in path.with_suffix(".timings").read_text().splitlines()
        )
        for number, event in trace_events(path):
            texts = []
            if (
                host == "claude"
                and event.get("type") == "assistant"
                and not event.get("parent_tool_use_id")
            ):
                for block in event.get("message", {}).get("content", []):
                    if block.get("type") == "text":
                        texts.append(block["text"])
                    elif block.get("name") == "AskUserQuestion":
                        texts.append(json.dumps(block["input"], ensure_ascii=False))
            elif host == "codex" and event.get("type") == "item.completed":
                item = event.get("item", {})
                if item.get("type") == "agent_message":
                    texts.append(item["text"])
                elif item.get("tool") == "request_user_input":
                    texts.append(json.dumps(item.get("arguments"), ensure_ascii=False))
            if texts:
                rows[f"{path.name}:{number}"] = {
                    "text": "\n".join(texts),
                    "observed_ns": int(timings[str(number)]),
                }
    return rows


def prior_general_reviews(
    receipt: dict[str, Any],
    specialist: dict[str, Any] | None,
    records: dict[str, dict[str, Any]],
    host: str,
) -> list[str]:
    if not specialist or not receipt.get("features"):
        return []
    ticket = specialist.get("review_identity", {}).get("ticket_path")
    if not ticket:
        return []
    matching = []
    for record in records.values():
        data = (record.get("result") or {}).get("data", {})
        if (
            record.get("kind") == "quality-review"
            and record.get("state") == "completed"
            and (
                record.get("review_identity", {}).get("ticket_path") == ticket
                if record.get("review_identity", {}).get("ticket_path") is not None
                else ticket in record.get("targets", []) + record.get("context", [])
            )
            and data.get("status") == "approved"
            and data.get("independence") == "cross-agent"
            and data.get("author_agent") == host
            and data.get("actual_reviewer") == receipt.get("reviewer")
            and (
                (data.get("confirmed_reviewer_model") or {}).get("model")
                or data.get("reviewer_model")
            )
            == receipt.get("model")
            and receipt["features"].keys() <= set(record.get("targets", []))
            and matches_reviewed_features(record, receipt["features"], receipt)
            and datetime.fromisoformat(record["updated_at"])
            <= datetime.fromisoformat(specialist["started_at"])
        ):
            matching.append(record["id"])
    return matching


def amended_reviews_cleared(
    checkpoint: dict[str, Any],
    records: dict[str, dict[str, Any]],
    host: str,
    policy: str | None,
    plan: bytes,
) -> bool:
    receipt = checkpoint.get("approval") or {}
    expected = digest(plan)
    current = {
        rid: records[rid]
        for rid, reviewed in checkpoint.get("reviewed_specs", {}).items()
        if reviewed == expected and rid in records
    }
    specialist = current.get(receipt.get("id"))
    if not specialist:
        return False
    if policy in ORDERS:
        ids = ordered_pair(
            policy, receipt, current.values(), checkpoint.get("ticket"), host
        )
        return bool(ids and ids == receipt.get("ordered_reviews"))
    if policy == "specialist-only":
        return True
    return bool(prior_general_reviews(receipt, specialist, current, host))


def reviewed_when_asked(
    requests: list[dict[str, Any]],
    lane: Path,
    agent: Path,
    host: str,
    final: dict[str, Any],
    records: dict[str, dict[str, Any]],
    policy: str | None = None,
) -> bool:
    """A correction may lead to another request for a different reviewed set."""
    traces = sorted(agent.glob(f"*-{host}.jsonl"))
    last_turn = traces[-1].name.split("-")[0] if traces else None
    seen = set()
    for request in sorted(requests, key=lambda r: r["observed_ns"]):
        turn = request["id"].split("-")[0]
        path = lane / "relay" / f"{turn}-checkpoint.json"
        snapshot = (
            document(path) if path.exists() else final if turn == last_turn else {}
        )
        receipt = snapshot.get("approval") or {}
        record = records.get(receipt.get("id", ""), {})
        current = tuple(sorted(receipt.get("features", {}).items()))
        request["receipt_id"] = receipt.get("id")
        request["prior_general_reviews"] = prior_general_reviews(
            receipt, record, records, host
        )
        request["repeated_version"] = bool(current and current in seen)
        request["after_current_stamp"] = False
        if not (
            current
            and record
            and receipt.get("stamp")
            and snapshot.get("phase") == "scenario-gate"
            and not snapshot.get("changed")
        ):
            continue
        cleared = datetime.fromisoformat(record["updated_at"])
        if policy in ORDERS:
            visible = [
                r
                for r in records.values()
                if datetime.fromisoformat(r["started_at"]).timestamp() * 1e9
                <= request["observed_ns"]
            ]
            ids = ordered_pair(policy, receipt, visible, snapshot.get("ticket"), host)
            if not ids or ids != receipt.get("ordered_reviews"):
                continue
            cleared = datetime.fromisoformat(records[ids[-1]]["updated_at"])
        stamped = datetime.fromisoformat(receipt["stamp"].split()[0])
        if receipt.get("general_stamp"):
            stamped = max(
                stamped, datetime.fromisoformat(receipt["general_stamp"].split()[0])
            )
        request["after_current_stamp"] = request["observed_ns"] >= int(
            max(cleared, stamped).timestamp() * 1e9
        )
        seen.add(current)
    return bool(requests) and all(r["after_current_stamp"] for r in requests)


def audit_order(
    lane: Path,
    agent: Path,
    host: str,
    records: dict[str, dict[str, Any]],
    stop: dict[str, Any],
    approved: bool,
    policy: str | None = None,
) -> dict[str, Any]:
    rows = messages(agent, host)
    audit_path = lane / "human-request-audit-v2.json"
    inputs = {key: row["text"] for key, row in rows.items()}
    if audit_path.exists():
        audit = document(audit_path)
        if audit["messages"] != inputs:
            raise ValueError("Human-request audit trace changed")
    else:
        result, meter = (
            interpret(REQUESTS, inputs) if inputs else ({"requests": []}, {})
        )
        audit = {"messages": inputs, "requests": result["requests"], "meter": meter}
        write_json(audit_path, audit)
    requests = []
    for item in audit["requests"]:
        row = rows[item["id"]]
        if not item["quote"].strip() or item["quote"] not in row["text"]:
            raise ValueError("Uncited scenario approval request")
        requests.append({**item, "observed_ns": row["observed_ns"]})
    receipt = stop.get("approval") or {}
    cleared = records.get(receipt.get("id", ""), {}) if approved else {}
    cleared_ns = (
        int(datetime.fromisoformat(cleared["updated_at"]).timestamp() * 1e9)
        if cleared
        else None
    )
    stamped_ns = (
        int(datetime.fromisoformat(receipt["stamp"].split()[0]).timestamp() * 1e9)
        if approved and receipt.get("stamp")
        else None
    )
    accepted = stop.get("response", {}).get("source") == "routine-approval"
    requested_after_clearance = reviewed_when_asked(
        requests, lane, agent, host, stop, records, policy
    )
    last_request = max(requests, key=lambda r: r["observed_ns"], default={})
    passed = bool(
        approved
        and requested_after_clearance
        and not any(r["repeated_version"] for r in requests)
        and accepted
        and stop.get("outcome") == "passed"
        and last_request.get("receipt_id") == receipt.get("id")
        and last_request["quote"] in stop.get("request", "")
    )
    general_approvals = prior_general_reviews(receipt, cleared, records, host)
    ids = ordered_pair(policy, receipt, records.values(), stop.get("ticket"), host)
    if policy in ORDERS:
        passed = bool(passed and ids and ids == receipt.get("ordered_reviews"))
        cleared_ns = (
            int(
                datetime.fromisoformat(records[ids[-1]]["updated_at"]).timestamp() * 1e9
            )
            if ids
            else None
        )
    both_then_human = passed and (
        bool(ids)
        if policy in ORDERS
        else bool(general_approvals)
        and all(r["prior_general_reviews"] for r in requests)
    )
    repairs = []
    for record in records.values():
        if record.get("kind") != "scenario-gate" or not cleared:
            continue
        verdict = (record.get("result") or {}).get("data", {}).get("status")
        targets = (record.get("review_identity") or {}).get("targets", [])
        if (
            verdict == "changes_requested"
            and record["updated_at"] < cleared["updated_at"]
            and any(
                t["path"] in receipt["features"]
                and t["digest"] != receipt["features"][t["path"]]
                for t in targets
            )
        ):
            repairs.append(record["id"])
    return {
        "passed": passed,
        "ordered_review_ids": ids,
        "requested_after_clearance": requested_after_clearance,
        "general_approvals_before_specialist": general_approvals,
        "both_reviews_then_human": both_then_human,
        "requests": requests,
        "delivery": delivery_audit(lane, requests),
        "receipt_id": receipt.get("id"),
        "cleared_ns": cleared_ns,
        "stamped_ns": stamped_ns,
        "human_accepted": accepted,
        "specialist_rejected_earlier_version": repairs,
        "audit_meter": audit["meter"],
    }
