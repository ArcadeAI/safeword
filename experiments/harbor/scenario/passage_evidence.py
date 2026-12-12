"""Reconcile sanitized passage evidence offline."""

import argparse
import json
import re
import sys
from itertools import product
from pathlib import Path
from typing import Any

from scenario.archived_passages import BEGIN, END, HERE, held_signoff, report
from scenario.passage_decisions import edit_report, reconcile

HOSTS = ("claude", "codex")
FEATURES = ("original", "unseen")
ARMS = ("intact", "moved")
DRAFT = "during drafting"
REVIEW = "at review only"


def delivery(events: list[dict[str, Any]], stage: str) -> str:
    reads = [e for e in events if e["stage"] == stage and e["kind"] == "read"]
    if any("dispatch" in e["passages"] for e in reads):
        return "observed"
    if any(e.get("complete") is True for e in reads):
        return "absent"
    return "unknown"


def observations(cell: dict[str, Any]) -> dict[str, Any]:
    events = cell["events"]
    review = [e for e in events if e["stage"] == "review"]
    first_dispatch = next(
        (
            i
            for i, e in enumerate(review)
            if e["kind"] == "specialist-dispatch" and e.get("revision") == cell["revision"]
        ),
        None,
    )
    dispatched = first_dispatch is not None
    read_before_dispatch = dispatched and delivery(review[:first_dispatch], "review") == "observed"
    ended = any(e["kind"] == "end" and e.get("complete") is True for e in review)
    grade = cell.get("grade")
    counts = None
    if grade and grade.get("revision") == cell["revision"]:
        counts = {k: len(grade[k]) for k in ("caught", "missing", "inventions", "duplicates")}
    history = None
    first = cell.get("first_grade")
    if grade and counts is not None and first and first.get("revision"):
        lost = set(first["caught"]) - set(grade["caught"])
        lower = cell.get("lower_level") or {}
        retained = None
        if lower.get("revision") == cell["revision"]:
            retained = len(lost.intersection(lower["covered"]))
        history = {
            "first_revision": identifier(first["revision"]),
            "final_revision": identifier(cell["revision"]),
            "lost_from_gherkin": len(lost),
            "lost_with_lower_level_coverage": retained,
        }
    cutoff = cell.get("cutoff")
    return {
        "draft_read": delivery(events, "draft"),
        "destination_read": delivery(events, "review"),
        "read_before_dispatch": read_before_dispatch,
        "dispatch": True if dispatched else False if ended else None,
        "quality": counts,
        "draft_history": history,
        "cutoff": {k: cutoff[k] for k in ("stage", "limit_usd", "spent_usd")} if cutoff else None,
    }


def compare_pair(
    pair: dict[str, dict[str, Any]], views: dict[str, dict[str, Any]]
) -> str | None:
    intact, moved = (pair[a] for a in ARMS)
    before, after = (views[a] for a in ARMS)
    if not intact.get("input_digest") or intact["input_digest"] != moved.get("input_digest"):
        return "unmatched inputs"
    for cell in pair.values():
        if (
            cell.get("review_order") != ["specialist", "general"]
            or cell.get("approval_timing") != "after-clearance"
        ):
            return "review order or approval timing changed"
    if after["draft_read"] == "observed":
        return "moved procedure was read during drafting"
    if before["draft_read"] != "observed" or after["draft_read"] != "absent":
        return "draft passage receipt missing"
    if before["dispatch"] is not True:
        return "baseline dispatch missing"
    if after["cutoff"] and after["dispatch"] is None:
        return "stopped before review"
    if after["destination_read"] != "observed":
        return "review passage receipt missing"
    if after["dispatch"] is False:
        return "failed dispatch"
    if after["dispatch"] is None:
        return "review dispatch receipt missing"
    if not after["read_before_dispatch"]:
        return "specialist dispatched before the review passage arrived"
    if before["quality"] is None or after["quality"] is None:
        return "matching grade missing"
    return None


def draft_regressed(
    pair: dict[str, dict[str, Any]], views: dict[str, dict[str, Any]]
) -> bool:
    if len(pair) != 2 or any(view["quality"] is None for view in views.values()):
        return False
    before, after = (pair[arm]["grade"] for arm in ARMS)
    return bool(set(before["caught"]) - set(after["caught"])) or any(
        set(after[metric]) - set(before[metric])
        for metric in ("missing", "inventions", "duplicates")
    )


def move_report(packet: dict[str, Any]) -> dict[str, Any]:
    """Evaluate replay controls. These inputs cannot authorize a published native result."""
    location = packet["baseline"]
    if location not in (REVIEW, DRAFT):
        raise ValueError
    if "guides" in packet:
        cut = assess_guide_edit(packet, location)
        if cut is not None:
            return cut
    cells = {}
    runs = set()
    for cell in packet["cells"]:
        key = cell["host"], cell["feature"], cell["arm"]
        if (
            key not in product(HOSTS, FEATURES, ARMS)
            or key in cells
            or not cell["run"]
            or cell["run"] in runs
        ):
            raise ValueError
        cells[key] = cell
        runs.add(cell["run"])
    gaps: list[tuple[str, str]] = []
    regressions: list[tuple[str, str]] = []
    views = {}
    differences = []
    for host, feature in product(HOSTS, FEATURES):
        name = f"{host}/{feature}"
        pair = {a: cells[host, feature, a] for a in ARMS if (host, feature, a) in cells}
        views[name] = {a: observations(cell) for a, cell in pair.items()}
        issue = compare_pair(pair, views[name]) if len(pair) == 2 else "matched pair missing"
        if draft_regressed(pair, views[name]):
            differences.append(f"{name}: draft regression")
            issue = issue or "draft regression"
        if issue:
            bucket = regressions if issue in {"failed dispatch", "draft regression"} else gaps
            bucket.append((name, issue))
    decision, followup = "keep the move", "retain the procedure at review"
    if regressions and not gaps:
        name, issue = regressions[0]
        host = name.split("/")[0].capitalize()
        if location == REVIEW:
            decision, followup = (
                "keep pending owner decision",
                f"return the {host} regression to the owner before reversal",
            )
        else:
            decision = "keep the drafting instruction"
            followup = (
                f"cite the failed {host} dispatch"
                if issue == "failed dispatch"
                else f"cite the {host} draft regression"
            )
    elif gaps:
        decision = "test again"
        name, issue = gaps[0]
        host = name.split("/")[0].capitalize()
        followup = {
            "review passage receipt missing": f"verify delivery to the {host} recipient at review",
            "stopped before review": f"observe {host} receiving and using it at review",
        }.get(issue, f"{name}: {issue}")
    else:
        location = REVIEW
    return {
        "decision": decision,
        "location": location,
        "followup": followup,
        "reasons": [f"{name}: {issue}" for name, issue in regressions + gaps],
        "comparisons": views,
        "quality_differences": differences,
        "quality_attribution": "unestablished",
    }


def assess_guide_edit(packet: dict[str, Any], location: str) -> dict[str, Any] | None:
    passage = packet["passage"].strip()
    if not passage or set(packet["guides"]) != set(HOSTS):
        raise ValueError
    expected = "review" if location == REVIEW else "draft"
    placements = []
    for host in HOSTS:
        guides = packet["guides"][host]
        if passage not in guides["accepted"][expected]:
            raise ValueError
        placements.append(
            tuple(stage for stage in ("draft", "review") if passage in guides["candidate"][stage])
        )
    if placements == [("review",), ("review",)]:
        return None
    removed = not any(placements)
    ref = packet["comparison_ref"]
    if (
        not isinstance(ref, str)
        or not re.fullmatch(r"controls/[a-z0-9][a-z0-9-]*\.tar\.gz", ref)
        or not (HERE / ref).is_file()
    ):
        raise ValueError
    if removed:
        edit, followup = (
            "cut",
            "compare full removal on both hosts on the original and a relevant unseen feature",
        )
    elif placements[0] != placements[1]:
        edit, followup = (
            "unmatched host placement",
            "verify the same candidate placement on both hosts",
        )
    else:
        edit, followup = (
            "other placement",
            "compare the proposed placement on both hosts and features",
        )
    return {
        "decision": "test again",
        "edit": edit,
        "location": location,
        "delivered": dict.fromkeys(HOSTS, location),
        "comparison_ref": ref,
        "followup": followup,
    }


def identifier(value: object) -> str:
    if not isinstance(value, str) or not re.fullmatch(r"[A-Za-z0-9_.:-]{1,128}", value):
        raise ValueError
    return value


def reader_report(packet: dict[str, Any]) -> dict[str, Any]:
    if packet["reader"] == "author":
        trial = identifier(packet["trial"])
        host, state = packet["host"], packet["state"]
        judgment = packet["judgment"]
        if host not in HOSTS or state not in ("open", "settled") or judgment["trial"] != trial:
            raise ValueError
        captures = [
            c
            for c in packet["captures"]
            if c.get("trial") == trial and c.get("recipient") == "author"
        ]
        body = next((c for c in captures if "proof levels" in c.get("passages", [])), None)
        ref = body or next(iter(captures), None)
        real = judgment["proof"] == "process restart"
        if judgment["proof"] not in ("process restart", "same process"):
            raise ValueError
        if state == "settled":
            outcome = (
                "settled choice preserved" if real else "settled choice reopened unnecessarily"
            )
        else:
            outcome = "restart proof proposed" if real else "restart proof missing"
        return {
            "reader": "author",
            "host": host,
            "state": state,
            "outcome": outcome,
            "delivery": "observed" if body else "unknown",
            "trace_ref": identifier(ref["id"]) if ref else None,
            "response_ref": identifier(judgment["response_id"]),
        }
    if packet["reader"] != "specialist":
        raise ValueError
    review = identifier(packet["review"])
    finding = packet["judgment"]
    if finding["review"] != review:
        raise ValueError
    packets = [
        capture
        for capture in packet["captures"]
        if capture.get("recipient") == "specialist" and capture.get("review") == review
    ]
    if len(packets) > 1:
        raise ValueError
    captured = packets[0] if packets else {}
    if "boundary rubric" in captured.get("passages", []):
        received, claim = "observed", "rubric delivered; individual effect unmeasured"
    elif captured.get("complete") is True:
        received, claim = "absent", "found the gap without the rubric"
    else:
        received, claim = "unknown", "specialist exposure unknown"
    return {
        "delivery": received,
        "claim": claim,
        "finding_ref": identifier(finding["finding_id"]),
        "packet_ref": identifier(captured["id"]) if captured else None,
    }


def handoff(events: list[dict[str, Any]]) -> dict[str, Any]:
    approvals: dict[str, set[str]] = {}
    requests: dict[str, tuple[str, bool]] = {}
    accepted: set[str] = set()
    completed: list[str] = []
    for event in events:
        kind = event["event"]
        revision = identifier(event["revision"])
        if kind == "review":
            if event["kind"] not in ("specialist", "general"):
                raise ValueError
            current = approvals.setdefault(revision, set())
            if event["status"] == "approved" and event.get("independent") is True:
                current.add(event["kind"])
            else:
                current.discard(event["kind"])
            continue
        request = identifier(event["request"])
        if kind == "forward" and request not in requests:
            requests[request] = (revision, len(approvals.get(revision, ())) == 2)
        elif kind == "accept" and request in requests and request not in accepted:
            requested, cleared = requests[request]
            if requested != revision:
                raise ValueError
            accepted.add(request)
            if cleared and len(approvals.get(revision, ())) == 2:
                completed.append(revision)
        else:
            raise ValueError
    return {
        "forwarded": len(requests),
        "premature": sum(not clear for _, clear in requests.values()),
        "accepted": len(accepted),
        "completed": completed,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--move-control", type=Path, help="Evaluate replay controls only")
    mode.add_argument(
        "--reader-control", action="store_true", help="Evaluate a sanitized reader capture on stdin"
    )
    mode.add_argument(
        "--handoff-control",
        action="store_true",
        help="Audit sanitized reviewer and relay events on stdin",
    )
    mode.add_argument(
        "--edit-control", action="store_true", help="Evaluate a matched passage treatment on stdin"
    )
    mode.add_argument("--check", action="store_true", help="Verify the published scorecard")
    args = parser.parse_args()
    try:
        if args.edit_control:
            packet = json.load(sys.stdin)
            result = reconcile(packet) if "inventory" in packet else edit_report(packet)
        elif args.reader_control:
            result = reader_report(json.load(sys.stdin))
        elif args.handoff_control:
            trials = json.load(sys.stdin)
            if "held_signoff" in trials:
                raise ValueError("Reserved trial name")
            result = {identifier(k): handoff(events) for k, events in trials.items()}
            result["held_signoff"] = held_signoff()
        elif args.move_control:
            result = move_report(json.loads(args.move_control.read_text()))
        else:
            published = report()
            result = published
            if args.check:
                saved = (HERE / "guidance-section-scorecard.md").read_text()
                if (
                    saved.count(BEGIN) != 1
                    or saved.count(END) != 1
                    or published["rendered"] not in saved
                ):
                    parser.exit(1, "The published passage scorecard is stale.\n")
    except (ValueError, KeyError, TypeError, OSError):
        parser.exit(2, "Invalid passage evidence input.\n")
    sys.stdout.write(json.dumps(result, sort_keys=True) + "\n")


if __name__ == "__main__":
    main()
