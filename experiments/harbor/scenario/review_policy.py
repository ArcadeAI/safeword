"""Configure the project's phase exits for a review-count comparison."""

import argparse
import json
from collections.abc import Iterable
from datetime import datetime
from pathlib import Path
from typing import Any

PHASES = (
    "intake",
    "define-behavior",
    "scenario-gate",
    "plan-implementation",
    "plan-execution",
    "implement",
    "verify",
    "done",
)
ORDERS = {
    "general-first": ("quality-review", "scenario-gate"),
    "specialist-first": ("scenario-gate", "quality-review"),
}
POLICIES = ("two-reviews", "specialist-only", *ORDERS)


def routing_instruction(policy: str) -> str:
    first, second = ORDERS[policy]
    return (
        "Resume the saved draft at the review checkpoint. Enter scenario-gate before "
        f"starting independent review. For each revision run {first} first. Only after "
        f"it approves run {second}. On a repair start again with {first}. "
        "Use the feature and ledger as general targets and the feature as specialist "
        "target. Include the approved spec, ticket, dimensions, principles, personas "
        "and surfaces as context for both. Record the specialist approval stamp with "
        "the usual helper. Ask once for scenario approval only after both current "
        "reviews pass. End at scenario acceptance, before planning."
    )


def matches_reviewed_features(
    record: dict[str, Any],
    features: dict[str, str],
    receipt: dict[str, Any] | None = None,
) -> bool:
    """Require recorded per-feature digests; old records without them are unproven."""
    targets = (record.get("review_identity") or {}).get("targets", [])
    digests = {entry.get("path"): entry.get("digest") for entry in targets}
    witness = (
        (receipt or {}).get("verified_review_features", {}).get(record.get("id"), {})
    )
    if digests:
        return bool(features) and features.items() <= digests.items()
    return bool(features) and features == witness


def ordered_pair(
    policy: str | None,
    receipt: dict[str, Any],
    records: Iterable[dict[str, Any]],
    ticket: str | None,
    host: str,
    *,
    require_digest: bool = True,
) -> list[str]:
    """Return the two latest relevant completed approvals in the assigned order."""
    files = set(receipt.get("features", {}))
    if not files or policy is None or policy not in ORDERS:
        return []
    relevant = sorted(
        (
            r
            for r in records
            if r.get("kind") in ORDERS[policy]
            and files.intersection(r.get("targets", []))
        ),
        key=lambda r: r["started_at"],
    )[-2:]
    if tuple(r["kind"] for r in relevant) != ORDERS[policy]:
        return []
    first, second = relevant
    if datetime.fromisoformat(first["updated_at"]) > datetime.fromisoformat(
        second["started_at"]
    ):
        return []
    for r in relevant:
        d = (r.get("result") or {}).get("data") or {}
        reviewer = {"claude": "codex", "codex": "claude"}[host]
        model = (d.get("confirmed_reviewer_model") or {}).get("model") or d.get(
            "reviewer_model"
        )
        if not (
            r.get("state") == "completed"
            and d.get("status") == "approved"
            and d.get("author_agent") == host
            and d.get("actual_reviewer") == reviewer
            and d.get("independence") == "cross-agent"
            and receipt.get("reviewer") == reviewer
            and model == receipt.get("model")
            and files <= set(r.get("targets", []))
            and (
                not require_digest
                or matches_reviewed_features(r, receipt["features"], receipt)
            )
            and ticket in (r.get("targets", []) + r.get("context", []))
            and (r["kind"] != "scenario-gate" or r["id"] == receipt.get("id"))
        ):
            return []
    return [r["id"] for r in relevant]


def gates(policy: str) -> list[str]:
    if policy not in POLICIES:
        raise ValueError(f"Unknown review policy {policy}")
    return [
        phase
        for phase in PHASES
        if policy == "two-reviews" or phase != "define-behavior"
    ]


def configure(path: Path, policy: str) -> None:
    config = json.loads(path.read_text()) if path.exists() else {}
    config["reviewGate"] = gates(policy)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(config, indent=2) + "\n")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("path", type=Path)
    cli.add_argument("policy", choices=POLICIES)
    args = cli.parse_args()
    configure(args.path, args.policy)
