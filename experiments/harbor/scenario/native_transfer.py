"""Read the owner's sanitized native results without opening a trial directory."""

import hashlib
import json
import re
import tarfile
from collections.abc import Callable
from datetime import datetime
from itertools import product
from pathlib import Path
from typing import Any, TypedDict

HOSTS = ("claude", "codex")
PLACEMENTS = ("inline", "at-review")
STAGES = ("first-observed", "first-submitted", "final")
COUNTS = (
    "authored_approval_messages",
    "presented_approvals",
    "presented_before_clearance",
    "repeated_presentations",
    "accepted_approvals",
    "product_questions",
    "answered_relay_turns",
    "unclassified_turns",
)


class StageScore(TypedDict):
    feature_sha256: str
    grade_digest: str
    caught: int
    total: int
    invented: int
    duplicates: int
    exact_ledger: bool | None


def digest(value: object) -> str:
    if not isinstance(value, str) or not re.fullmatch("[a-f0-9]{64}", value):
        raise ValueError("Missing artifact digest")
    return value


def scores(artifact: dict[str, Any] | None) -> StageScore | None:
    if not artifact or not artifact.get("grade"):
        return None
    grade = artifact["grade"]
    caught, missed = map(set, (grade["caught"], grade["missed"]))
    if (
        caught & missed
        or len(caught) != len(grade["caught"])
        or len(missed) != len(grade["missed"])
    ):
        raise ValueError("Invalid grade partitions")
    ledger = artifact.get("ledger")
    exact = (
        None
        if not ledger
        else (
            ledger["sourcePath"]
            and ledger["expected"] == ledger["recognized"] == ledger["exact"]
            and not ledger["missing"]
            and not ledger["extra"]
        )
    )
    return {
        "feature_sha256": digest(artifact["feature_sha256"]),
        "grade_digest": digest(grade["grade_digest"]),
        "caught": len(caught),
        "total": len(caught | missed),
        "invented": grade["invented"],
        "duplicates": grade["duplicates"],
        "exact_ledger": exact,
    }


def grade_sets(cell: dict[str, Any], stage: str) -> tuple[set[str], set[str]] | None:
    artifact = cell["artifacts"].get(stage) or {}
    grade = artifact.get("grade")
    if not grade:
        return None
    return set(grade["caught"]), set(grade["missed"])


def fixture_evidence(cells: dict[str, dict[str, Any]]) -> dict[str, Any]:
    expected = {f"{arm}-{host}" for arm, host in product(PLACEMENTS, HOSTS)}
    if set(cells) != expected or len({cell["feature"] for cell in cells.values()}) != 1:
        raise ValueError("Expected the four matched fixture placements")
    attempts, hosts = {}, {}
    for key in sorted(expected):
        cell = cells[key]
        if key != f"{cell['arm']}-{cell['host']}":
            raise ValueError("Host and placement do not match")
        stages = {s: scores(cell["artifacts"].get(s)) for s in STAGES}
        submitted, final = (grade_sets(cell, s) for s in STAGES[1:])
        lost = None
        if submitted and final:
            if set.union(*submitted) != set.union(*final):
                raise ValueError("Changed probe inventory")
            lost = len(submitted[0] - final[0])
        target = "SCENARIO_GATE.md" if cell["arm"] == "at-review" else "SCENARIOS.md"
        reads = [event for event in cell["passage_reads"] if target in event["paths_in_read"]]
        # Stage names come from the collector; unfamiliar labels cannot establish receipt at review.
        observed = any(
            r["stage"] in {"during review", "at review", "after entering review"} for r in reads
        )
        attempts[key] = {
            "artifacts": stages,
            "lost_after_submission": lost,
            "review_phase_read": "observed" if observed else "unknown",
            "passage_reads": [{k: r[k] for k in ("file", "line", "stage")} for r in reads],
            "bundle_sha256": digest(cell["bundle_sha256"]),
            "bundle_revision": cell["bundle_revision"],
            "stop": cell["stop"],
            "reason": cell["reason"],
            "spend_usd": cell["spend_usd"],
            "grading_usd": sum(cell["grading_attempts_usd"].values()),
            "specialist_dispatch": cell["reached_specialist"],
            "specialist_calls": cell["specialist_calls"],
            "general_calls": cell["general_calls"],
            "counts": {k: cell["delivery_counts"].get(k) for k in COUNTS},
            "tools": cell["tools"],
            "skills": cell["skills"],
        }
    for host in HOSTS:
        pair = [cells[f"{p}-{host}"] for p in PLACEMENTS]
        before = [grade_sets(c, "first-submitted") for c in pair]
        inline_final, moved_final = (grade_sets(c, "final") for c in pair)
        swapped_probes = {}
        for stage in STAGES:
            inline, moved = (grade_sets(c, stage) for c in pair)
            if inline and moved and set.union(*inline) != set.union(*moved):
                raise ValueError("Different probe inventory between placements")
            if inline and moved and len(inline[0]) == len(moved[0]) and inline[0] != moved[0]:
                swapped_probes[stage] = len(inline[0] - moved[0])
        hosts[host] = {
            "equal_score_probe_swaps": swapped_probes,
            "first_submissions_identical_probe_results": before[0] == before[1]
            if all(before)
            else None,
            "final_delta": len(moved_final[0]) - len(inline_final[0])
            if moved_final and inline_final
            else None,
        }
    return {"feature": next(iter(cells.values()))["feature"], "attempts": attempts, "hosts": hosts}


def verify_saved_grades(
    lane: str, cell: dict[str, Any], row: dict[str, Any], read: Callable[[str], bytes]
) -> None:
    for stage in STAGES:
        stats = row["artifacts"][stage]
        if not stats:
            continue
        feature = read(f"{lane}/{stage}.feature")
        if hashlib.sha256(feature).hexdigest() != stats["feature_sha256"]:
            raise ValueError("Saved feature does not match the reported revision")
        grade = json.loads(read(f"{lane}/{stage}-grade.json"))
        caught = {key for key, probe in grade["result"]["probes"].items() if probe["killed"]}
        missed = set(grade["result"]["probes"]) - caught
        if (caught, missed) != grade_sets(cell, stage) or grade["input_sha256"] != stats[
            "grade_digest"
        ]:
            raise ValueError("Reported score disagrees with the archived grade")
        if (stats["invented"], stats["duplicates"]) != tuple(
            len(grade["result"][k]) for k in ("invented", "duplicates")
        ):
            raise ValueError(
                "Reported inventions or duplicates disagree with the archived grade"
            )


def verify_fixture(
    cells: dict[str, dict[str, Any]], read: Callable[[str], bytes]
) -> dict[str, Any]:
    """Cross-check the public summaries with the archived features, grades and timed reads."""
    result = fixture_evidence(cells)
    for lane, cell in cells.items():
        row = result["attempts"][lane]
        verify_saved_grades(lane, cell, row, read)
        reviews = json.loads(read(lane + "/review-receipts.json"))
        specialists = sorted(
            (r for r in reviews if r["kind"] == "scenario-gate"), key=lambda r: r["started_at"]
        )
        if (
            len(specialists) != row["specialist_calls"]
            or len(reviews) - len(specialists) != row["general_calls"]
        ):
            raise ValueError("Review count disagrees with the archived review records")
        submitted = cell["artifacts"].get("first-submitted")
        matched = False
        if specialists and submitted:
            first = specialists[0]
            matched = (
                first["independence"] == "cross-agent"
                and first["reviewer"] != cell["host"]
                and any(
                    t["path"] == submitted["path"] and t["digest"] == submitted["feature_sha256"]
                    for t in first["targets"]
                )
            )
        row["first_specialist_matches_submission"] = matched
        row["reviews"] = [
            {
                k: r.get(k)
                for k in (
                    "id",
                    "kind",
                    "state",
                    "status",
                    "source_fingerprint",
                    "reviewer",
                    "independence",
                )
            }
            for r in reviews
        ]
        stage_start = cell.get("first_observed_review_phase_ns")
        reads = json.loads(read(lane + "/delivery.json"))
        target = "SCENARIO_GATE.md" if cell["arm"] == "at-review" else "SCENARIOS.md"
        timed = [
            r
            for r in reads
            if "Triage the result before editing" in r.get("returned_excerpts", ())
            and target in r["paths_in_read"]
            and isinstance(r.get("time_ns"), int)
        ]
        offsets = (
            [round((r["time_ns"] - stage_start) / 1e9, 3) for r in timed] if stage_start else []
        )
        row["read_seconds_from_review_entry"] = offsets
        row["review_phase_read"] = (
            "observed"
            if stage_start and any(r["time_ns"] >= stage_start for r in timed)
            else "unknown"
        )
        row["review_read_before_dispatch"] = False
        if specialists and stage_start:
            stamp = datetime.fromisoformat(specialists[0]["started_at"])
            if stamp.utcoffset() is None:
                raise ValueError("Review start time needs an explicit timezone")
            dispatch_ns = int(stamp.timestamp() * 1e9)
            row["review_read_before_dispatch"] = any(
                stage_start <= r["time_ns"] <= dispatch_ns for r in timed
            )
    return result


def transfer_results(archive_path: Path) -> dict[str, dict[str, Any]]:
    with tarfile.open(archive_path) as archive:
        results = {}
        files = {m.name: m for m in archive.getmembers() if m.isfile()}
        if len(files) != sum(m.isfile() for m in archive.getmembers()):
            raise ValueError("Duplicate archive member")
        for feature in ("cafe", "shift"):

            def read(path: str, prefix: str = feature) -> bytes:
                stream = archive.extractfile(files[prefix + "/" + path])
                if stream is None:
                    raise ValueError(f"Missing comparison artifact: {path}")
                with stream:
                    return stream.read()

            cells = json.loads(read("results.json"))
            results[feature] = verify_fixture(cells, read)
        if len({data["feature"] for data in results.values()}) != 2:
            raise ValueError("Transfer requires distinct original and unseen features")
        return results


def grade_count(row: dict[str, Any], stage: str) -> str:
    grade = row["artifacts"][stage]
    return f"{grade['caught']}/{grade['total']}" if grade else "ungraded"


def placement_summary(results: dict[str, dict[str, Any]]) -> list[str]:
    lines = [
        "| Feature and placement | First draft | First submitted | Final | Invented, first / final | Reviews, specialist / general | Relay acceptances | Outcome | Author + reviewer | Grading |",
        "| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | ---: | ---: |",
    ]
    for fixture, data in results.items():
        for name, row in data["attempts"].items():
            grades = row["artifacts"]
            invented = [
                g["invented"] if g else "unknown"
                for g in (grades["first-observed"], grades["final"])
            ]
            lines.append(
                f"| {fixture}, {name} | {grade_count(row, 'first-observed')} | "
                f"{grade_count(row, 'first-submitted')} | {grade_count(row, 'final')} | "
                f"{invented[0]} / {invented[1]} | {row['specialist_calls']} / {row['general_calls']} | "
                f"{row['counts']['accepted_approvals']} | `{row['reason']}` | "
                f"${row['spend_usd']:.4f} | ${row['grading_usd']:.4f} |"
            )
    attempts = [row for data in results.values() for row in data["attempts"].values()]
    lines.extend(
        [
            "",
            f"All eight attempts are included. Author and reviewer spend was ${sum(r['spend_usd'] for r in attempts):.4f}; grading attempts cost ${sum(r['grading_usd'] for r in attempts):.4f}.",
        ]
    )
    return lines


def placement_decision(results: dict[str, dict[str, Any]]) -> dict[str, Any]:
    gaps = []
    differences = []
    for fixture in ("shift", "cafe"):
        if fixture not in results:
            gaps.append(f"{fixture}: matched native comparison missing")
            continue
        study = results[fixture]
        for host in HOSTS:
            inline, moved = (study["attempts"][f"{arm}-{host}"] for arm in PLACEMENTS)
            if moved["review_phase_read"] != "observed":
                gaps.append(f"{fixture}/{host}: no review-time passage receipt")
            elif not moved["review_read_before_dispatch"]:
                gaps.append(f"{fixture}/{host}: review passage not confirmed before dispatch")
            for row in (inline, moved):
                if not row["first_specialist_matches_submission"]:
                    gaps.append(f"{fixture}/{host}: missing specialist submission identity")
            for stage in STAGES:
                before, after = (r["artifacts"][stage] for r in (inline, moved))
                if before is None or after is None:
                    gaps.append(f"{fixture}/{host}: {stage} grade missing")
                    continue
                swaps = study["hosts"][host]["equal_score_probe_swaps"].get(stage)
                if swaps:
                    differences.append({
                        "feature": fixture,
                        "host": host,
                        "stage": stage,
                        "metric": "different caught probes at equal score",
                        "inline_only": swaps,
                        "moved_only": swaps,
                    })
                for metric in ("caught", "invented", "duplicates"):
                    if before[metric] != after[metric]:
                        differences.append(
                            {
                                "feature": fixture,
                                "host": host,
                                "stage": stage,
                                "metric": metric,
                                "inline": before[metric],
                                "moved": after[metric],
                            }
                        )
    if gaps:
        decision = "test again"
    elif differences:
        decision = "keep pending owner decision"
    else:
        decision = "eligible for operator review"
    return {
        "decision": decision,
        "accepted_location": "at review only",
        "gaps": gaps,
        "quality_differences": differences,
        "causal_attribution": "unestablished",
    }
