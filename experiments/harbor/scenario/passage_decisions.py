"""Rules for evaluating a single guidance edit using paired offline controls."""

from itertools import product

HOSTS = ("claude", "codex")


def compare_cell(cell, old, new, heading):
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
        new
        and new not in capture["passages"]
        or not new
        and (not capture["complete"] or old in capture["passages"])
    ):
        return "candidate delivery unconfirmed", None
    if heading:
        for name, arm in (("baseline", before), ("candidate", after)):
            if not arm.get("ledger"):
                return f"{name} ledger missing", None
        if before["ledger"] != after["ledger"]:
            return None, "ledger title or path changed"
    if not all(arm.get("grade") for arm in (before, after)):
        return "grade missing", None
    left, right = before["grade"], after["grade"]
    if set(left["caught"]) - set(right["caught"]) or any(
        set(right[key]) - set(left[key]) for key in ("missing", "invented", "duplicates")
    ):
        return None, "lost graded boundary"
    return None, None


def edit_report(packet):
    passage, accepted = packet["passage"], packet["accepted"]
    before, after = packet["before"], packet["after"]
    old, new = before[passage], after.get(passage, "")
    changed = {key for key in before.keys() | after.keys() if before.get(key) != after.get(key)}
    features = packet["features"]
    gaps = []
    regressions = []
    if changed != {passage}:
        gaps.append("several passages changed" if changed else "no passage treatment")
    if len(features) != 2 or len({f["id"] for f in features}) != 2 or not features[1]["relevant"]:
        gaps.append("relevant unseen feature missing")
    pairs, links, runs = {}, {}, set()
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
        gap, loss = ("missing comparison", None)
        if cell := pairs.get(key):
            gap, loss = compare_cell(cell, old, new, passage == "heading")
        for issue, collection in ((gap, gaps), (loss, regressions)):
            if issue:
                collection.append(f"{'/'.join(key)}: {issue}")
    wording = accepted
    if gaps:
        decision = "test again"
    elif regressions:
        decision = "keep" if accepted == old else "keep pending owner decision"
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
