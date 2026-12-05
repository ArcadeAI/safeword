"""Translate approved Gherkin givens to controlled inputs for the offline evaluator."""

import json
import re
import sys
from collections.abc import Mapping
from typing import Any

from scenario.archived_passages import borrower_results, held_signoff
from scenario.passage_decisions import edit_report, reconcile
from scenario.passage_evidence import handoff, move_report, reader_report
from scenario.test_guidance_decisions import comparison
from scenario.test_passage_evidence import move_control


def author(g: list[str]) -> Mapping[str, object]:
    m = re.fullmatch(
        r"the (Claude Code|Codex) author starts with the restart proof (open|settled)", g[0]
    )
    if m is None:
        raise ValueError("Unknown restart proof control")
    host, state = m.groups()
    captures: list[dict[str, Any]] = [
        {
            "recipient": "author",
            "trial": "one",
            "id": "trace",
            "passages": ["proof levels"]
            if "passage about proof levels" in g[1]
            else [],
        }
    ]
    proof = "same process" if "same-process" in g[1] else "process restart"
    return reader_report(
        {
            "reader": "author",
            "trial": "one",
            "state": state,
            "host": "claude" if host == "Claude Code" else "codex",
            "captures": captures,
            "judgment": {"trial": "one", "response_id": "answer", "proof": proof},
        }
    )


def specialist(g: list[str]) -> Mapping[str, object]:
    captures: list[dict[str, Any]] = [
        {"recipient": "author", "id": "author", "passages": ["boundary rubric"]}
    ]
    if "not captured" not in g[1]:
        captures.append(
            {
                "recipient": "specialist",
                "review": "specialist",
                "id": "packet",
                "complete": True,
                "passages": ["boundary rubric"] if "contains the rubric" in g[1] else [],
            }
        )
    return reader_report(
        {
            "reader": "specialist",
            "review": "specialist",
            "judgment": {"review": "specialist", "finding_id": "finding"},
            "captures": captures,
        }
    )


def exchanges() -> Mapping[str, object]:
    def review(stage: str, status: str, revision: str) -> dict[str, Any]:
        return {
            "event": "review",
            "kind": stage,
            "status": status,
            "independent": True,
            "revision": revision,
        }

    actions = [
        {"event": kind, "revision": "corrected", "request": "first"}
        for kind in ("forward", "accept")
    ]
    approvals = [review(kind, "approved", "corrected") for kind in ("specialist", "general")]
    return {
        "shift": held_signoff(),
        "repaired": handoff(
            [review("specialist", "changes_requested", "first"), *approvals, *actions]
        ),
        "early": handoff(actions + approvals),
    }


def inventory(condition: str) -> Mapping[str, object]:
    p = comparison()
    name, accepted = "heading", p["accepted"]
    old = "owner accepted the shorter" in condition
    if old:
        accepted = "owner-approved shorter wording"
    required = [
        {
            "id": name,
            "accepted": accepted,
            "reader": "author",
            "trigger": "ledger",
            "action": "preserve titles",
            "needed": "matched drafts",
        }
    ]
    rows: dict[str, dict[str, Any]] = {
        name: {"decision": "keep" if old else "shorten", "comparison": p}
    }
    if "recovery" in condition:
        required.append(
            {
                "id": "recovery",
                "accepted": "sealed recovery",
                "reader": "reviewer",
                "trigger": "exhaustion",
                "action": "recover once",
                "needed": "both hosts after exhaustion and ordinary completion",
            }
        )
        if "entry names" in condition:
            rows["recovery"] = {"decision": "test again", "needed": required[-1]["needed"]}
    if "skipped the passage" in condition:
        rows[name] = {"decision": "keep", "reference": "filename"}
    return reconcile({"inventory": required, "entries": rows})


def borrower(baseline: str) -> Mapping[str, object]:
    results = borrower_results()
    p = comparison("rubric", "the shorter rubric")
    p["before"]["rubric"] = "the full rubric"
    p["accepted"] = baseline
    for cell in p["cells"]:
        for arm, variant, wording in (
            ("baseline", "full", "the full rubric"),
            ("candidate", "anchored", "the shorter rubric"),
        ):
            cell[arm]["capture"]["passages"] = [wording]
            if (
                cell["fixture"] == "equipment"
                and not results[f"{cell['host']}-equipment-{variant}"]
            ):
                cell[arm]["grade"]["caught"] = []
    return edit_report(p)


def heading(g: list[str]) -> Mapping[str, object]:
    new = "" if "removing it entirely" in g[1] else "the tested shorter wording"
    p = comparison(new=new)
    p["accepted"] = p["before"]["heading"] = "the full heading instruction"
    for c in p["cells"]:
        c["baseline"]["capture"]["passages"] = [p["accepted"]]
    if "Claude changed" in g[-1]:
        p["cells"][1]["candidate"]["ledger"]["pairs"][0][1] = "altered title"
    return edit_report(p)


def inconclusive(g: list[str]) -> Mapping[str, object]:
    edit, accepted = (
        g[0].removeprefix("the maintainer proposes ").split(" and both hosts currently deliver ")
    )
    key = "heading" if "heading" in edit else "procedure" if "dispatch" in edit else "example"
    new = "" if edit.startswith("removing") else "changed passage"
    p = comparison(key, new)
    p["before"][key] = p["accepted"] = accepted
    for c in p["cells"]:
        c["baseline"]["capture"]["passages"] = [accepted]
    evidence = g[1]
    if "original feature only" in evidence or "on one feature" in evidence:
        p["cells"] = p["cells"][::2]
    elif "before saving either" in evidence:
        for c in p["cells"]:
            if c["host"] == "codex":
                c["candidate"]["ledger"] = None
    elif "neither baseline" in evidence:
        for c in p["cells"]:
            c["baseline"]["capture"]["passages"] = []
    elif "two passages" in evidence:
        p["after"]["other"] = "also changed"
    elif "reversed the order" in evidence:
        for c in p["cells"]:
            c["candidate"]["order"].reverse()
    elif "before review" in evidence:
        for c in p["cells"]:
            c["candidate"]["signoff"] = "before review"
    elif "neither candidate" in evidence:
        for c in p["cells"]:
            c["candidate"]["capture"]["passages"] = []
    elif "no outline titles" in evidence:
        p["features"][1]["relevant"] = False
    else:
        raise ValueError("Unknown comparison control")
    return edit_report(p)


def movement(g: list[str], when: str) -> Mapping[str, object]:
    p = move_control()
    p["baseline"] = "at review only" if "at review only" in g[0] else "during drafting"
    c = p["cells"][-1]
    if "only saved comparison" in when:
        p["baseline"] = "at review only"
        p["passage"] = "Dispatch the specialist."
        p["comparison_ref"] = "controls/gate-procedure-split.tar.gz"
        p["guides"] = {
            host: {
                "accepted": {"draft": "Write.", "review": p["passage"]},
                "candidate": {"draft": "Write.", "review": "Review."},
            }
            for host in ("claude", "codex")
        }
    elif "lacks the moved text" in when:
        c["events"].pop(1)
    elif "ended before" in when:
        c["events"] = c["events"][:1]
        c["cutoff"] = {"stage": "draft", "limit_usd": 2.87, "spent_usd": 2.90}
    elif "lost the dispatch" in when or "lost the specialist dispatch" in when:
        c["events"][-1] = {"kind": "end", "stage": "review", "complete": True}
    elif "Claude lost" in when:
        p["cells"][5]["grade"]["caught"] = []
    elif "dispatched correctly only then" not in when:
        raise ValueError("Unknown move control")
    return move_report(p)


def run(g: list[str], when: str) -> Mapping[str, object]:
    if "testing-guide passage" in when:
        return author(g)
    if "delivery to the specialist" in when:
        return specialist(g)
    if "owner exchanges" in when:
        return exchanges()
    if "inventory and draft PR" in when:
        return inventory(g[-1])
    if "saved borrower examples" in when:
        return borrower(g[-1].split(" wording is ")[1])
    if "decides what wording" in when:
        return heading(g)
    if "scores the proposed edit" in when:
        return inconclusive(g)
    if "two guides" in when or "only saved comparison" in when:
        return movement(g, when)
    raise ValueError("Unknown evaluator action")


if __name__ == "__main__":
    request = json.load(sys.stdin)
    sys.stdout.write(json.dumps(run(request["givens"], request["when"])))
