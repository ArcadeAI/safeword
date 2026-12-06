"""Observe the stamped scenario target and stop the metered author pipeline."""

import hashlib
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path
from typing import TYPE_CHECKING, Any

from intake_cutoff import (
    LOG,
    WORKSPACE,
    changed_paths,
    phases,
    stop_author_pipeline,
    workspace_files,
)


def downstream(ticket: Path) -> dict[str, str]:
    files = {
        k: v
        for k, v in workspace_files().items()
        if not re.sub(r"\.tmp\.\d+\.[0-9a-f]+$", "", k).endswith(
            (".feature", "/test-definitions.md")
        )
    }
    # Execution and implementation plans are ticket artifacts outside workspace_files.
    allowed = {"dimensions.md", "test-definitions.md", "ticket.md"}
    for path in ticket.parent.rglob("*"):
        if (
            path.is_file()
            and path.name not in allowed
            and not any(path.name.startswith(name + ".tmp.") for name in allowed)
        ):
            files[str(path)] = hashlib.sha256(path.read_bytes()).hexdigest()
    return files


def observer_baseline(ticket: Path, logs: Path) -> dict[str, str]:
    # Installed beside stop_at_intake.py in the isolated author workspace.
    if TYPE_CHECKING or __package__:
        from .amendment import observer_baseline as apply_pending
    else:
        from amendment import observer_baseline as apply_pending
    return apply_pending(ticket, logs, downstream)


def native_review_status(
    runtime: str, review_id: str
) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        ["bun", runtime, "--json", "review", "status", review_id],
        check=False,
        capture_output=True,
        text=True,
    )


def approval(
    ticket: Path, runtime: str, author: str, reviewer: str, model: str
) -> dict[str, Any] | None:
    log = Path(".project/skill-invocations.log")
    if not log.exists():
        return None
    scope = f"review:{ticket.parent.name}:phase@scenario-gate"
    for line in reversed(log.read_text().splitlines()):
        parts = line.split()
        if scope not in parts or "independence:cross-agent" not in parts:
            continue
        rid = next((v[10:] for v in parts if v.startswith("review-id:")), "")
        if not rid or not all(c.isalnum() or c == "-" for c in rid):
            continue
        try:
            record = json.loads(Path(f".safeword/state/reviews/{rid}.json").read_text())
        except (FileNotFoundError, json.JSONDecodeError):
            continue
        identity = record.get("review_identity", {})
        features = {
            str(p): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in Path("features").rglob("*.feature")
            if str(p) != "features/safeword-lane.feature"
        }
        targets = {t["path"]: t["digest"] for t in identity.get("targets", [])}
        if not (
            record.get("id") == rid
            and record.get("state") == "completed"
            and identity.get("ticket_path") == str(ticket)
            and identity.get("review_kind") == "scenario-gate"
            and features
            and features.items() <= targets.items()
        ):
            continue
        result = native_review_status(runtime, rid)
        data = json.loads(result.stdout).get("data") or {}
        if (
            result.returncode == 0
            and data.get("status") == "approved"
            and data.get("review_id") == rid
            and data.get("review_kind") == "scenario-gate"
            and data.get("author_agent") == author
            and data.get("actual_reviewer") == reviewer
            and reviewer != author
            and data.get("independence") == "cross-agent"
            and (data.get("confirmed_reviewer_model") or {}).get("model") == model
        ):
            return {
                "id": rid,
                "stamp": line,
                "features": features,
                "reviewer": reviewer,
                "model": model,
            }
    return None


def ordered_approval(
    receipt: dict[str, Any] | None,
    policy: str,
    ticket: str | Path,
    runtime: str,
    author: str,
) -> dict[str, Any] | None:
    """Use native status to check the integrity and current inputs of both reviews."""
    if not receipt:
        return None
    if TYPE_CHECKING or __package__:
        from .review_policy import ordered_pair
    else:
        from review_policy import ordered_pair
    records = [
        json.loads(p.read_text())
        for p in Path(".safeword/state/reviews").glob("*.json")
    ]
    ids = ordered_pair(
        policy, receipt, records, str(ticket), author, require_digest=False
    )
    if not ids:
        return None
    for rid in ids:
        status = native_review_status(runtime, rid)
        data = json.loads(status.stdout).get("data") or {}
        if (
            status.returncode
            or data.get("review_id") != rid
            or data.get("status") != "approved"
        ):
            return None
    try:
        current_features = {
            name: hashlib.sha256(Path(name).read_bytes()).hexdigest()
            for name in receipt["features"]
        }
    except OSError:
        return None
    if current_features != receipt["features"]:
        return None
    evidence = {
        **receipt,
        "ordered_reviews": ids,
        "verified_review_features": {rid: current_features for rid in ids},
    }
    if os.getenv("SCENARIO_REQUIRE_GENERAL_STAMP") == "1":
        log = Path(".project/skill-invocations.log")
        scope = f"review:{Path(ticket).parent.name}:phase@define-behavior"
        general_id = next(
            (
                record["id"]
                for record in records
                if record.get("id") in ids and record.get("kind") == "quality-review"
            ),
            None,
        )
        if general_id is None:
            return None
        claimed = {scope, f"review-id:{general_id}", "independence:cross-agent"}
        rows = log.read_text().splitlines() if log.exists() else []
        stamp = next(
            (row for row in reversed(rows) if claimed <= set(row.split())), None
        )
        if not stamp:
            return None
        evidence["general_stamp"] = stamp
    return evidence


def capture_general_witness(
    receipt: dict[str, Any], ticket: str, runtime: str
) -> dict[str, Any]:
    """Capture current native status for legacy general reviews without target digests."""
    witnesses = dict(receipt.get("verified_review_features", {}))
    features = receipt["features"]
    for path in Path(".safeword/state/reviews").glob("*.json"):
        try:
            record = json.loads(path.read_text())
            if not (
                record.get("id") == path.stem
                and path.stem[0].isalnum()
                and all(c.isalnum() or c == "-" for c in path.stem)
                and record.get("kind") == "quality-review"
                and ticket in record.get("targets", []) + record.get("context", [])
                and features.keys() <= set(record.get("targets", []))
            ):
                continue
            result = native_review_status(runtime, record["id"])
            data = json.loads(result.stdout).get("data") or {}
            if (
                result.returncode == 0
                and data.get("review_id") == record["id"]
                and data.get("status") == "approved"
            ):
                witnesses[record["id"]] = dict(features)
        except (OSError, ValueError, TypeError):
            continue
    try:
        current = {
            name: hashlib.sha256(Path(name).read_bytes()).hexdigest()
            for name in features
        }
    except OSError:
        current = {}
    if current != features:
        witnesses = {}
    return {**receipt, "verified_review_features": witnesses}


def amended_review_evidence(
    receipt: dict[str, Any] | None, ticket: Path
) -> dict[str, Any]:
    if not receipt or not (LOG / "scenario-amendment.json").exists():
        return {}
    spec = ticket.with_name("spec.md")
    spec_digest = hashlib.sha256(spec.read_bytes()).hexdigest()
    # Only these reviews passed a native currency check for this checkpoint.
    verified = {receipt["id"], *receipt.get("verified_review_features", {})}
    reviewed_specs = {}
    records = {}
    for path in Path(".safeword/state/reviews").glob("*.json"):
        record = json.loads(path.read_text())
        if path.stem != receipt["id"] and record.get("kind") != "quality-review":
            continue
        data = (record.get("result") or {}).get("data") or {}
        if path.stem in verified and (
            str(spec) in record.get("targets", []) + record.get("context", [])
            or any(
                d.get("path") == str(spec)
                for d in (record.get("review_identity") or {}).get("dependencies", [])
            )
        ):
            reviewed_specs[path.stem] = spec_digest
        # The host needs review identity and timing, never the full reviewer output.
        records[path.stem] = {
            key: record[key]
            for key in (
                "id",
                "kind",
                "state",
                "started_at",
                "updated_at",
                "targets",
                "context",
                "review_identity",
            )
            if key in record
        }
        records[path.stem]["result"] = {
            "data": {
                key: data[key]
                for key in (
                    "status",
                    "author_agent",
                    "independence",
                    "actual_reviewer",
                    "reviewer_model",
                    "confirmed_reviewer_model",
                )
                if key in data
            }
        }
    return {"amended_contract_reviews": records, "reviewed_specs": reviewed_specs}


def main() -> int:
    runtime, author, reviewer, model, *command = sys.argv[1:]
    os.chdir(WORKSPACE)
    (ticket,) = (Path(p) for p in phases())
    before = observer_baseline(ticket, LOG)
    human_approval = os.getenv("SCENARIO_HUMAN_APPROVAL") == "1"
    order = os.getenv("SCENARIO_REVIEW_ORDER")
    child = subprocess.Popen(command, start_new_session=True)
    receipt = outcome = None
    try:
        while True:
            finished = child.poll() is not None
            try:
                changes = changed_paths(before, downstream(ticket))
                phase = phases().get(str(ticket))
                if finished or not human_approval:
                    receipt = approval(ticket, runtime, author, reviewer, model)
                    if order:
                        receipt = ordered_approval(
                            receipt, order, ticket, runtime, author
                        )
            except (FileNotFoundError, json.JSONDecodeError):
                if finished:
                    raise
                time.sleep(0.05)
                continue
            if changes:
                outcome = "downstream_edit"
            elif (
                not human_approval
                and receipt
                and phase in ("scenario-gate", "plan-implementation")
            ):
                outcome = "passed"
            elif phase not in ("define-behavior", "scenario-gate"):
                outcome = "phase_without_approval"
            if outcome or finished:
                break
            time.sleep(0.1)
    finally:
        if child.poll() is None:
            stop_author_pipeline(child.pid)
        code = child.wait()
    if outcome:
        changes = changed_paths(before, downstream(ticket))
        if changes:
            outcome = "downstream_edit"
        if outcome == "passed":
            current = approval(ticket, runtime, author, reviewer, model)
            if order:
                current = ordered_approval(current, order, ticket, runtime, author)
            if current != receipt:
                outcome = "stale_approval"
        # Existing supervisor and Harbor verifier consume this shared stop envelope.
        (LOG / "intake-stop.json").write_text(
            json.dumps(
                {
                    "outcome": outcome,
                    "ticket": str(ticket),
                    "approval": receipt,
                    "changed": changes,
                    "phase": phase,
                    "at_epoch_ns": time.time_ns(),
                }
            )
        )
        return 0
    if human_approval:
        if receipt and not order:
            receipt = capture_general_witness(receipt, str(ticket), runtime)
        (LOG / "scenario-checkpoint.json").write_text(
            json.dumps(
                {
                    "ticket": str(ticket),
                    "phase": phase,
                    "approval": receipt,
                    "changed": changes,
                    **amended_review_evidence(receipt, ticket),
                    "observed_at_epoch_ns": time.time_ns(),
                }
            )
        )
    return code


if __name__ == "__main__":
    sys.exit(main())
