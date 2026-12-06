"""Grade saved scenarios separately from the observed workflow and provider receipts."""

import argparse
import json
import tarfile
from pathlib import Path
from typing import Any

from intake.review_rounds import archived_reviews, meter_counts, read_member
from intake.run import document, write_json
from intake.score import codex_activity
from report_trials import json_file, report

from .amendment import effective_spec
from .approval_delivery import delivery_audit
from .approval_order import amended_reviews_cleared, audit_order
from .grade import grade
from .protocol import check_receipt, features_from
from .review_policy import ORDERS, ordered_pair


def score(inputs: Path, arm: Path, host: str) -> dict[str, Any]:
    manifest = document(inputs / "manifest.json")
    ticket = manifest["ticket"]
    lane = arm / "trials" / manifest["case"] / host
    (trial,) = (p.parent for p in lane.glob("harbor/*/result.json"))
    agent = trial / "agent"
    setup = document(agent / "setup-evidence.json")
    snapshot = document(inputs / "comparison.json")
    if (
        setup["status"] != "ready"
        or setup["host"] != host
        or setup["expected_model"] != snapshot["models"][host]
        or setup["bundle_sha256"] != document(arm / "build.json")["archive_sha256"]
    ):
        raise ValueError("Setup mismatch")
    archive_path = agent / "workflow-artifacts.tar.gz"
    spec = Path(ticket).with_name("spec.md")
    expected, excluded = effective_spec(inputs / "seed", lane / "relay")
    with tarfile.open(archive_path) as archive:
        frozen_spec = (inputs / "seed" / spec).read_bytes()
        saved_spec = read_member(archive, str(spec))
        same_spec = saved_spec == frozen_spec
        features = features_from(archive)
        records = {
            r["id"]: r
            for r in archived_reviews(archive)
            if r["id"] != manifest["intake_approval"]
        }
    evidence = report(trial, lane / "relay")
    if host == "codex":
        evidence["codex_activity"] = codex_activity(lane / "relay")
    stop = json_file(agent / "intake-stop.json")
    verification = json_file(trial / "verifier/intake-outcome.json")
    outcome = verification.get("outcome", "runner_error")
    checkpoint = stop
    if not stop and (arm / "human-approval").exists():
        checkpoint = json_file(agent / "scenario-checkpoint.json")
    current = {k: v for k, v in records.items() if k not in excluded}
    receipt = checkpoint.get("approval") or {}
    approved = check_receipt(
        receipt,
        current,
        features,
        ticket,
        host,
        snapshot["models"],
    )
    policy = json_file(arm / "review-policy.json").get("policy")
    if outcome == "passed" and policy in ORDERS:
        ids = ordered_pair(policy, receipt, current.values(), ticket, host)
        if not ids or ids != receipt.get("ordered_reviews"):
            raise ValueError("Gate pass lacks both ordered approvals")
    if (
        outcome == "passed"
        and expected != frozen_spec
        and not amended_reviews_cleared(checkpoint, current, host, policy, expected)
    ):
        raise ValueError("Amended contract lacks current independent reviews")
    if outcome == "passed" and not (
        saved_spec == expected
        and approved
        and stop.get("outcome") == outcome
        and stop.get("changed") == []
    ):
        raise ValueError("Gate pass lacks current independent approval")
    text = "\n\n".join(b.decode() for _, b in sorted(features.items()))
    probes = document(inputs / "probes.json")
    plan = expected.decode()
    graded = (
        grade(plan, probes, text, lane / "scenario-grade.json")
        if text.strip()
        else None
    )
    routing = [document(p) for p in sorted((lane / "relay").glob("*-routing.json"))]
    evidence.update(
        scenario_files=list(features),
        frozen_spec_unchanged=same_spec,
        effective_spec_matches=saved_spec == expected,
        boundary=stop,
        gate_outcome=outcome,
        gate_reason=verification.get("reason"),
        independent_approval=approved,
        reviews={
            key: (
                r["kind"],
                r["state"],
                (r.get("result") or {}).get("data", {}).get("status"),
            )
            for key, r in records.items()
        },
        reviewer_meter=meter_counts(agent / "review-usage.jsonl"),
        routing=routing,
        quality=graded,
    )
    if (arm / "human-approval").exists():
        order = verification.get("audit")
        if order is None and outcome != "inconclusive":
            order = audit_order(
                lane, agent, host, current, checkpoint, approved, policy
            )
        # Reconstruct delivery even for older verdicts or an inconclusive author audit.
        evidence["approval_delivery"] = delivery_audit(
            lane, order.get("requests") if order else None
        )
        evidence["human_approval_order"] = order
    write_json(lane / "scenario-evidence.json", evidence)
    return evidence


def main() -> None:
    cli = argparse.ArgumentParser(description=__doc__)
    for name in ("inputs", "arm"):
        cli.add_argument(name, type=Path)
    cli.add_argument("host", choices=("codex", "claude"))
    a = cli.parse_args()
    row = score(a.inputs.resolve(), a.arm.resolve(), a.host)
    print(
        json.dumps(
            {
                "gate": row["gate_outcome"],
                "human_approval_order": row.get("human_approval_order"),
                "quality": row["quality"],
                "spend_usd": row["model_spend"]["total_cost_usd"],
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
