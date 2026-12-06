"""Rules for evaluating a single guidance edit using paired offline controls."""

from itertools import product
from typing import Any, TypedDict

HOSTS = ("claude", "codex")


class EditDecision(TypedDict):
    decision: str
    delivered: dict[str, str]
    reasons: list[str]
    comparisons: dict[str, list[str]]


def compare_cell(
    cell: dict[str, Any], old: str, new: str, heading: bool, feature: dict[str, Any]
) -> tuple[str | None, str | None]:
    before, after = cell["baseline"], cell["candidate"]
    if not before.get("unaffected_input") or before["unaffected_input"] != after.get(
        "unaffected_input"
    ):
        return "unmatched inputs", None
    if (
        not before.get("order")
        or before["order"] != after.get("order")
        or before["signoff"] != after.get("signoff")
    ):
        return "review order or approval timing changed", None
    if old not in before["capture"]["passages"]:
        return "baseline delivery unconfirmed", None
    capture = after["capture"]
    if (
        not capture["complete"]
        or old in capture["passages"]
        or (new and new not in capture["passages"])
    ):
        return "candidate delivery unconfirmed", None
    if (
        heading
        or feature.get("approved_ledger")
        or before.get("ledger")
        or after.get("ledger")
    ):
        for name, arm in (("baseline", before), ("candidate", after)):
            if not arm.get("ledger"):
                return f"{name} ledger missing", None
        if (
            not feature.get("approved_ledger")
            or before["ledger"] != feature["approved_ledger"]
        ):
            return "baseline ledger disagrees with approved feature", None
        if before["ledger"] != after["ledger"]:
            return None, "ledger title or path changed"
    if not all(arm.get("grade") for arm in (before, after)):
        return "grade missing", None
    left, right = before["grade"], after["grade"]
    if set(left["caught"]) - set(right["caught"]) or any(
        set(right[key]) - set(left[key])
        for key in ("missing", "invented", "duplicates")
    ):
        return None, "lost graded boundary"
    return None, None


def edit_report(packet: dict[str, Any]) -> EditDecision:
    passage, accepted = packet["passage"], packet["accepted"]
    before, after = packet["before"], packet["after"]
    old, new = before[passage], after.get(passage, "")
    changed = {
        key for key in before.keys() | after.keys() if before.get(key) != after.get(key)
    }
    features = packet["features"]
    gaps = []
    regressions: list[str] = []
    if changed != {passage}:
        gaps.append("several passages changed" if changed else "no passage treatment")
    if (
        len(features) != 2
        or len({f["id"] for f in features}) != 2
        or not features[1]["relevant"]
    ):
        gaps.append("relevant unseen feature missing")
    pairs = {}
    links = {}
    runs: set[str] = set()
    for cell in packet["cells"]:
        key = cell["host"], cell["fixture"]
        if key in pairs or key not in product(HOSTS, (f["id"] for f in features)):
            raise ValueError
        ids = [cell[a]["run"] for a in ("baseline", "candidate")]
        if (
            len(set(ids)) != 2
            or runs.intersection(ids)
            or any(cell[a]["fixture"] != key[1] for a in ("baseline", "candidate"))
        ):
            raise ValueError
        runs.update(ids)
        pairs[key] = cell
        links["/".join(key)] = ids
    for host, feature in product(HOSTS, features):
        key = host, feature["id"]
        cell = pairs.get(key)
        gap, loss = (
            compare_cell(cell, old, new, passage == "heading", feature)
            if cell
            else ("missing comparison", None)
        )
        for issue, collection in ((gap, gaps), (loss, regressions)):
            if issue:
                collection.append(f"{'/'.join(key)}: {issue}")
    wording = accepted
    if gaps:
        decision = "test again"
    elif regressions:
        decision = "keep" if accepted == old else "keep pending owner decision"
    elif new and len(new) >= len(old):
        decision = "test again"
        gaps.append("replacement is not a shortening")
    elif accepted not in (old, new):
        decision = "test again"
        gaps.append("accepted wording untested")
    else:
        decision = "shorten" if new else "cut"
        wording = new
    return {
        "decision": decision,
        "delivered": dict.fromkeys(HOSTS, wording),
        "reasons": regressions + gaps,
        "comparisons": links,
    }


def reconcile(packet: dict[str, Any]) -> dict[str, object]:
    entries = packet["entries"]
    required = {item["id"]: item for item in packet["inventory"]}
    if len(required) != len(packet["inventory"]) or not required:
        raise ValueError
    missing = sorted(required.keys() - entries.keys())
    unsupported = sorted(entries.keys() - required.keys())
    outstanding, delivered = [], {}
    for key, item in required.items():
        if not all(item.get(k) for k in ("reader", "trigger", "action", "needed")):
            raise ValueError
        accepted = item["accepted"]
        delivered[key] = dict.fromkeys(HOSTS, accepted)
        entry = entries.get(key, {})
        if not entry:
            outstanding.append(item["needed"])
        elif entry.get("decision") == "test again" and entry.get("needed"):
            outstanding.append(entry["needed"])
        else:
            comparison = entry.get("comparison")
            if not comparison:
                need = (
                    "observe contribution on both hosts or a regression after removal"
                )
            elif comparison["passage"] != key or comparison["accepted"] != accepted:
                need = "compare the accepted wording on both hosts and a relevant unseen feature"
            else:
                computed = edit_report(comparison)
                if computed["decision"] == entry["decision"]:
                    if computed["decision"] in (
                        "test again",
                        "keep pending owner decision",
                    ):
                        reasons = computed["reasons"] or [item["needed"]]
                        outstanding.extend(f"{key}: {reason}" for reason in reasons)
                    delivered[key] = computed["delivered"]
                    continue
                need = (
                    ", ".join(computed["reasons"])
                    or "match the proposed edit and evidence"
                )
            unsupported.append(key)
            outstanding.append(f"{key}: {need}")
    status = "incomplete" if missing or unsupported else "complete"
    if status == "complete" and outstanding:
        status = "inventory covered with a pending trial"
    return {
        "status": status,
        "missing": missing,
        "unsupported": unsupported,
        "outstanding": outstanding,
        "delivered": delivered,
    }
