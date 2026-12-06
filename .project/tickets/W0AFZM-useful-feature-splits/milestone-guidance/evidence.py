"""Export native public messages and delivered guidance; replay final ticket files offline."""

import argparse
import hashlib
import re
import shutil
import sys
import tempfile
from collections import Counter
from itertools import product
from pathlib import Path

from trial import CANDIDATE, GUIDE, HERE, ORIGINAL, PROMPT, REV, setup

sys.path.insert(0, str(HERE.parent))
sys.path.insert(0, str(HERE.parent / "milestone-reply"))
from check import scenario_rows
from owner_replies import git
from owner_reply_evidence import documents, packets, read_json, tool_evidence
from replay import dump, save


def digest(value):
    return hashlib.sha256(value).hexdigest()


def collect(lane, arm):
    start = read_json(lane / "start.json")
    turn = read_json(lane / "reply.json")
    assert turn["rc"] == 0 and turn["native_terminal"] in ("result", "turn.completed")
    assert turn["subtype"] in (None, "success") and turn["prompt"] == PROMPT
    phrase = CANDIDATE if arm == "candidate" else ORIGINAL
    tools = tool_evidence(lane / "reply.jsonl")
    return {
        **start,
        "prompt": turn["prompt"],
        "session_sha256": digest(turn["native_session"].encode()),
        "terminal": turn["native_terminal"],
        "runtime_sha256": digest(
            (lane / "work/node_modules/safeword/runtime/cli.js").read_bytes()
        ),
        "guide_lines": [
            t["guide_line"] for t in tools if phrase in t.get("guide_line", "")
        ],
        "split_calls": [t for t in tools if "result_excerpt" in t],
        "messages": turn["messages"],
        "documents": documents(lane / "reply"),
    }


def file_checks(rows, saved, before, fixture):
    parent = next((row for row in rows if row["id"] == "EVAL42"), {})
    features = {
        p for p in saved if p.startswith("features/") and p.endswith(".feature")
    }
    original = f"features/{fixture['slug']}.feature"
    children = [r for r in rows if r.get("parent") == "EVAL42"]
    if not children:
        intact = (
            len(rows) == 1
            and parent.get("type") == "feature"
            and parent.get("phase") == "define-behavior"
            and not parent.get("children")
            and features == {original}
            and saved[original] == before[original]
        )
        return {"children": [], "standalone": intact}
    expected_outcomes = {
        frozenset(value for _, value in rule["examples"]) for rule in fixture["rules"]
    }
    outcomes = set()
    all_rows = Counter()
    checks = []
    assigned = {
        f"features/{r['child']}.feature": {v for _, v in r["examples"]}
        for r in fixture["rules"]
        if "child" in r
    }
    for child in children:
        file = child["feature"]
        header = saved[f".project/tickets/{child['folder']}/ticket.md"].split("---", 2)[
            1
        ]
        values = frozenset(re.findall(r"^\s*Then (.+)$", saved[file], re.MULTILINE))
        checks.append(
            {
                "id": child["id"],
                "feature": file,
                "M2": bool(re.search(r"^milestone: M2$", header, re.MULTILINE)),
                "review": child["phase"] == "scenario-gate"
                and child["packet"].get("files") == [file]
                and child["packet"]["ok"],
                "assigned": not assigned or assigned.get(file) == values,
                "ledger": child["ledgerSources"] == [file]
                and child["ledgerHeadings"] == child["scenarios"]
                and len(child["scenarios"]) == 2,
            }
        )
        outcomes.add(values)
        all_rows.update(scenario_rows(saved[file]))
    complete = (
        parent.get("type") == "epic"
        and len(rows) == 3
        and len(checks) == 2
        and set(parent.get("children", [])) == {c["id"] for c in checks}
        and features == {c["feature"] for c in checks}
        and outcomes == expected_outcomes
        and all_rows == Counter(scenario_rows(before[original]))
        and all(
            c["M2"] and c["review"] and c["ledger"] and c["assigned"] for c in checks
        )
    )
    return {"children": checks, "completed_split": complete}


def snapshot(work, root):
    return dict(
        line.split("\t", 1)[::-1]
        for line in git("ls-tree", "-r", root, cwd=work).decode().splitlines()
    )


def replay(receipt, case, arm):
    return replay_case(
        receipt,
        arm,
        REV,
        lambda work: setup(work, case, arm),
        read_json(HERE.parent / "placement/garden.json"),
    )


def replay_case(receipt, arm, revision, prepare_seed, fixture):
    assert receipt["revision"] == revision and receipt["prompt"] == PROMPT
    with tempfile.TemporaryDirectory(prefix="sw-milestone-guidance-check-") as t:
        work = Path(t)
        _, tree = prepare_seed(work)
        assert tree == receipt["tree"]
        assert digest((work / GUIDE).read_bytes()) == receipt["guide_sha256"]
        assert (
            digest((work / "node_modules/safeword/runtime/cli.js").read_bytes())
            == receipt["runtime_sha256"]
        )
        phrase = CANDIDATE if arm == "candidate" else ORIGINAL
        guide_line = next(
            line for line in (work / GUIDE).read_text().splitlines() if phrase in line
        )
        assert all(guide_line in delivered for delivered in receipt["guide_lines"])
        before = documents(work)
        for folder in (".project", "features"):
            shutil.rmtree(work / folder)
        saved = receipt["documents"]
        for file, value in saved.items():
            assert (
                file.startswith((".project/", "features/"))
                and ".." not in Path(file).parts
            )
            save(work, file, value)
        return file_checks(packets(work), saved, before, fixture), snapshot(work, tree)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--collect", type=Path, help="export completed fresh native sessions"
    )
    args = parser.parse_args()
    trees = {}
    sessions = set()
    for case, arm, host in product(
        ("settled", "open"), ("baseline", "candidate"), ("claude", "codex")
    ):
        name = f"{case}-{arm}-{host}"
        if args.collect:
            receipt = collect(args.collect / name, arm)
            dump(HERE, name + ".json", receipt)
        receipt = read_json(HERE / (name + ".json"))
        assert receipt["session_sha256"] not in sessions
        sessions.add(receipt["session_sha256"])
        checks, trees[case, arm, host] = replay(receipt, case, arm)
        print(name, "exposed", bool(receipt["guide_lines"]), checks)
    for case in ("settled", "open"):
        for arm in ("baseline", "candidate"):
            assert trees[case, arm, "claude"] == trees[case, arm, "codex"]
        base, candidate = [
            trees[case, arm, "claude"] for arm in ("baseline", "candidate")
        ]
        assert base.keys() == candidate.keys()
        assert {p for p in base if base[p] != candidate[p]} == {GUIDE}
