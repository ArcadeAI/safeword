"""Read the owner's sanitized native results without opening a trial directory."""

import json
import re
import tarfile
from itertools import product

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


def digest(value):
    if not isinstance(value, str) or not re.fullmatch("[a-f0-9]{64}", value):
        raise ValueError("Missing artifact digest")
    return value


def scores(artifact):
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


def grade_sets(cell, stage):
    artifact = cell["artifacts"].get(stage) or {}
    grade = artifact.get("grade")
    if not grade:
        return None
    return set(grade["caught"]), set(grade["missed"])


def fixture_evidence(cells):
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
        after = [grade_sets(c, "final") for c in pair]
        for stage in STAGES:
            arms = [grade_sets(c, stage) for c in pair]
            if all(arms) and set.union(*arms[0]) != set.union(*arms[1]):
                raise ValueError("Different probe inventory between placements")
        hosts[host] = {
            "first_submissions_identical_scores": before[0] == before[1] if all(before) else None,
            "final_delta": len(after[1][0]) - len(after[0][0]) if all(after) else None,
        }
    return {"attempts": attempts, "hosts": hosts}


def transfer_results(archive_path):
    if not archive_path.is_file():
        return {}
    with tarfile.open(archive_path) as archive:
        results = {}
        for feature in ("cafe", "shift"):
            path = feature + "/results.json"
            if archive.getnames().count(path) != 1:
                raise ValueError("Missing native placement results")
            results[feature] = fixture_evidence(json.load(archive.extractfile(path)))
        return results


def placement_summary(results):
    lines = []
    for fixture, data in results.items():
        for name, row in data["attempts"].items():

            def count(stage):
                grade = row["artifacts"][stage]
                return f"{grade['caught']}/{grade['total']}" if grade else "ungraded"

            lines.append(
                f"- **{fixture}, {name}**. First draft {count('first-observed')}, first submission "
                f"{count('first-submitted')}, final {count('final')}. Review-time passage receipt "
                f"{row['review_phase_read']}. {row['specialist_calls']} specialist and "
                f"{row['general_calls']} general calls. Outcome `{row['reason']}`, "
                f"${row['spend_usd']:.4f} author and reviewer spend."
            )
    return lines
