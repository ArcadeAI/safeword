"""Summarize a completed Harbor trial using local verifier and reviewer records."""

import argparse
import hashlib
import json
import sys
import tarfile
from pathlib import Path

HARBOR = Path(__file__).resolve().parents[4] / "experiments/harbor"
sys.path.insert(0, str(HARBOR))
from intake.review_rounds import archived_reviews
from intake.run import document
from model_spend import model_spend
from scenario.approval_delivery import delivery_audit


def summarize(study):
    inputs, arm = study / "inputs", study / "arm"
    manifest = document(inputs / "manifest.json")
    for path, expected in manifest["files"].items():
        assert hashlib.sha256((inputs / path).read_bytes()).hexdigest() == expected
    lane = arm / "trials" / manifest["case"] / "claude"
    (result,) = lane.glob("harbor/*/result.json")
    trial = result.parent
    agent = trial / "agent"
    build = document(arm / "build.json")
    setup = document(agent / "setup-evidence.json")
    assert (
        setup["status"] == "ready" and setup["bundle_sha256"] == build["archive_sha256"]
    )
    assert (
        setup["expected_model"]
        == document(inputs / "comparison.json")["models"]["claude"]
    )
    verifier = document(trial / "verifier/intake-outcome.json")
    assert verifier["outcome"] == document(lane / "approval-verdict.json")["outcome"]
    audit = verifier.get("audit") or {}
    counts = delivery_audit(lane, audit.get("requests"))["counts"]
    spend = model_spend(document(result), agent / "review-usage.jsonl")
    spec = Path(manifest["ticket"]).with_name("spec.md")
    reviews = []
    with tarfile.open(agent / "workflow-artifacts.tar.gz") as archive:
        same_spec = (
            archive.extractfile(str(spec)).read()
            == (inputs / "seed" / spec).read_bytes()
        )
        for r in sorted(archived_reviews(archive), key=lambda x: x["started_at"]):
            if r["id"] == manifest["intake_approval"]:
                continue
            data = (r.get("result") or {}).get("data") or {}
            output = data.get("reviewer_output") or {}
            reviews.append(
                {
                    "id": r["id"],
                    "kind": r["kind"],
                    "state": r["state"],
                    "reviewer": data.get("actual_reviewer"),
                    "independence": data.get("independence"),
                    "status": data.get("status"),
                    "summary": output.get("summary"),
                }
            )
    return {
        "build": build,
        "policy": document(arm / "review-policy.json"),
        "models": document(inputs / "comparison.json")["models"],
        "input_manifest_sha256": hashlib.sha256(
            (inputs / "manifest.json").read_bytes()
        ).hexdigest(),
        "frozen_spec_unchanged": same_spec,
        "outcome": verifier["outcome"],
        "reason": verifier.get("reason"),
        "both_reviews_then_human": audit.get("both_reviews_then_human"),
        "ordered_review_ids": audit.get("ordered_review_ids"),
        "delivery": counts,
        "reviews": reviews,
        "budget_stop": spend["budget_stop"],
        "author_usd": spend["author"]["cost_usd"],
        "reviewer_usd": spend["reviewer"]["cost_usd"],
        "total_usd": spend["total_cost_usd"],
    }


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("study", type=Path, help="directory containing inputs/ and arm/")
    print(json.dumps(summarize(cli.parse_args().study.resolve()), indent=2))
