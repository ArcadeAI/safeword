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
from scenario.amendment import effective_spec
from scenario.approval_delivery import delivery_audit


def summarize(study, *, recovered=False):
    inputs, arm = study / "inputs", study / "arm"
    manifest = document(inputs / "manifest.json")
    for path, expected in manifest["files"].items():
        assert hashlib.sha256((inputs / path).read_bytes()).hexdigest() == expected
    lane = arm / "trials" / manifest["case"] / "claude"
    (trial,) = (
        verdict.parent.parent
        for verdict in lane.glob("harbor/*/verifier/intake-outcome.json")
    )
    result = trial / "result.json"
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
    if recovered:
        assert not result.exists() and (agent / "author-spend.json").is_file()
    spend = model_spend(
        {} if recovered else document(result), agent / "review-usage.jsonl"
    )
    spec = Path(manifest["ticket"]).with_name("spec.md")
    reviews = []
    with tarfile.open(agent / "workflow-artifacts.tar.gz") as archive:
        saved = archive.extractfile(str(spec)).read()
        expected, prior_reviews = effective_spec(inputs / "seed", lane / "relay")
        feature = archive.extractfile("features/shift-schedule.feature").read().decode()
        last_findings = []
        for r in sorted(archived_reviews(archive), key=lambda x: x["started_at"]):
            if r["id"] == manifest["intake_approval"]:
                continue
            data = (r.get("result") or {}).get("data") or {}
            output = data.get("reviewer_output") or {}
            last_findings = output.get("findings", [])
            reviews.append(
                {
                    "id": r["id"],
                    "kind": r["kind"],
                    "before_amendment": r["id"] in prior_reviews,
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
        "frozen_spec_unchanged": saved == (inputs / "seed" / spec).read_bytes(),
        "effective_spec_matches": saved == expected,
        "product_decisions": [
            document(p)
            for p in sorted((lane / "relay").glob("*-product-decision.json"))
        ],
        "outcome": verifier["outcome"],
        "reason": verifier.get("reason"),
        "both_reviews_then_human": audit.get("both_reviews_then_human"),
        "ordered_review_ids": audit.get("ordered_review_ids"),
        "delivery": counts,
        "reviews": reviews,
        "last_review_findings": last_findings,
        "saved_feature": feature,
        "budget_stop": spend["budget_stop"],
        "author_usd": spend["author"]["cost_usd"],
        "reviewer_usd": spend["reviewer"]["cost_usd"],
        "total_usd": spend["total_cost_usd"],
    }


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("study", type=Path, help="directory containing inputs/ and arm/")
    print(json.dumps(summarize(cli.parse_args().study.resolve()), indent=2))
