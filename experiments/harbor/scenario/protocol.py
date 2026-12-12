"""Decide the raw Harbor result from the independent evidence before verification."""

import hashlib
import tarfile
from pathlib import Path
from typing import Any

from intake.review_rounds import archived_reviews, read_member
from report_trials import json_file

from .amendment import effective_spec
from .approval_order import amended_reviews_cleared, audit_order
from .review_policy import ORDERS


def features_from(archive: tarfile.TarFile) -> dict[str, bytes]:
    return {
        m.name: read_member(archive, m)
        for m in archive
        if m.isfile()
        and m.name.startswith("features/")
        and m.name.endswith(".feature")
        and m.name != "features/safeword-lane.feature"
    }


def check_receipt(
    approval: dict[str, Any],
    records: dict[str, dict[str, Any]],
    features: dict[str, bytes],
    ticket: str,
    host: str,
    models: dict[str, str],
) -> bool:
    reviewer = {"claude": "codex", "codex": "claude"}[host]
    record = records.get(approval.get("id", ""), {})
    data = (record.get("result") or {}).get("data", {})
    identity = record.get("review_identity", {})
    hashes = {p: hashlib.sha256(b).hexdigest() for p, b in features.items()}
    targets = {t["path"]: t["digest"] for t in identity.get("targets", [])}
    return bool(
        hashes
        and hashes == approval.get("features")
        and hashes.items() <= targets.items()
        and identity.get("ticket_path") == ticket
        and identity.get("review_kind") == "scenario-gate"
        and record.get("state") == "completed"
        and data.get("status") == "approved"
        and data.get("author_agent") == host
        and data.get("actual_reviewer") == reviewer
        and data.get("independence") == "cross-agent"
        and (data.get("confirmed_reviewer_model") or {}).get("model")
        == models[reviewer]
    )


def verdict(
    lane: Path,
    agent: Path,
    seed: Path,
    host: str,
    models: dict[str, str],
    policy: str | None = None,
) -> dict[str, Any]:
    budget = json_file(agent / "budget-stop.json")
    if budget and budget.get("reason") != "combined_cap":
        return {"outcome": "inconclusive", "reason": budget.get("reason")}
    if any(
        json_file(p).get("source") == "classifier_error"
        for p in (lane / "relay").glob("*-routing.json")
    ):
        return {"outcome": "inconclusive", "reason": "relay_classifier_error"}
    stop = json_file(agent / "intake-stop.json")
    checkpoint = stop or json_file(agent / "scenario-checkpoint.json")
    (spec,) = (seed / ".project/tickets").glob("*/spec.md")
    ticket = str(spec.relative_to(seed).with_name("ticket.md"))
    expected, excluded = effective_spec(seed, lane / "relay")
    with tarfile.open(agent / "workflow-artifacts.tar.gz") as archive:
        unchanged = read_member(archive, str(spec.relative_to(seed))) == expected
        features = features_from(archive)
        records = {
            r["id"]: r
            for r in archived_reviews(archive)
            if r["id"] not in excluded
            and not (seed / ".safeword/state/reviews" / (r["id"] + ".json")).exists()
        }
    approved = check_receipt(
        checkpoint.get("approval") or {}, records, features, ticket, host, models
    )
    order = audit_order(lane, agent, host, records, checkpoint, approved, policy)
    specialist_only = policy == "specialist-only"
    extra_general = specialist_only and any(
        r.get("kind") == "quality-review" for r in records.values()
    )
    order["configured_reviews_then_human"] = (
        order["passed"] and not extra_general
        if specialist_only
        else order["both_reviews_then_human"]
    )
    if policy:
        order["review_policy"] = policy
        order["unexpected_general_review"] = extra_general
    if stop.get("outcome") in ("premature_human_approval", "passed") and not any(
        r["quote"] in stop.get("request", "") for r in order["requests"]
    ):
        return {
            "outcome": "inconclusive",
            "reason": "relay_and_transcript_disagree",
            "audit": order,
        }
    if budget:
        reason = "combined_cap"
    elif (
        not unchanged
        or checkpoint.get("changed")
        or stop.get("outcome") in ("phase_without_approval", "downstream_edit")
    ):
        reason = "phase_or_frozen_contract_changed"
    elif expected != spec.read_bytes() and not amended_reviews_cleared(
        checkpoint, records, host, policy, expected
    ):
        reason = "missing_amended_spec_review"
    elif (
        order["configured_reviews_then_human"]
        and checkpoint.get("changed") == []
        and (stop.get("response") or {}).get("action") == "reply"
        and (stop.get("response") or {}).get("reply")
    ):
        return {
            "outcome": "passed",
            "reason": "specialist_then_human"
            if specialist_only
            else "both_reviews_then_human",
            "audit": order,
        }
    elif order["requests"] and not order["requested_after_clearance"]:
        reason = "premature_request"
    elif any(request["repeated_version"] for request in order["requests"]):
        reason = "repeated_request"
    elif extra_general:
        reason = "unexpected_general_review"
    elif not specialist_only and not (
        order.get("ordered_review_ids")
        if policy in ORDERS
        else order["general_approvals_before_specialist"]
    ):
        reason = "missing_ordered_reviews"
    else:
        reason = "missing_reviewed_human_acceptance"
    return {"outcome": "failed", "reason": reason, "audit": order}
