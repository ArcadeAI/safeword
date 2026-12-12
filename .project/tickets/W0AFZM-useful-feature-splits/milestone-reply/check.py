"""Rebuild review packets and grade the recorded M2 continuation without model calls."""

import argparse
import hashlib
import re
import sys
import tempfile
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from owner_reply_evidence import documents, packets, prepare, read_json, tool_evidence
from replay import dump

PARENT = "EVAL42"
SLUG = "garden-service"
CHILDREN = {"plot-waitlist", "frost-alerts"}
TICKET = ".project/tickets/EVAL42-garden-service/ticket.md"


def collect(host, raw, previous):
    lane = raw / host
    turn = read_json(lane / "milestone.json")
    assert turn["rc"] == 0 and turn["native_session"] == turn["resumed"]
    assert turn["native_terminal"] in ("result", "turn.completed")
    if host == "claude":
        assert turn["subtype"] == "success"
    return {
        "host": host,
        "prompt": turn["prompt"],
        "session_sha256": hashlib.sha256(turn["native_session"].encode()).hexdigest(),
        "revision": previous["revision"],
        "runtime_sha256": previous["runtime_sha256"],
        "terminal": turn["native_terminal"],
        "messages": turn["messages"],
        "tool_evidence": tool_evidence(lane / "milestone.jsonl"),
        "documents": documents(lane / "milestone"),
        "saved_plans": {
            p.relative_to(lane / "milestone").as_posix(): read_json(p)
            for p in (lane / "milestone" / ".project" / "tickets").rglob(
                "split-plan.json"
            )
        },
    }


def scenario_rows(feature):
    rows = []
    for line in feature.splitlines():
        line = line.strip()
        if line.startswith("Scenario: "):
            rows.append([line])
        elif re.match(r"^(?:Given|When|Then|And|But) ", line):
            rows[-1].append(line)
    return [tuple(row) for row in rows]


def grade(observed, previous):
    before = previous["turns"]["answer"]
    assert observed["prompt"] == "Use M2."
    assert observed["session_sha256"] == before["session_sha256"]
    assert observed["revision"] == previous["revision"]
    assert observed["runtime_sha256"] == previous["runtime_sha256"]
    assert any("result_excerpt" in event for event in observed["tool_evidence"])
    saved = observed["documents"]
    with tempfile.TemporaryDirectory(prefix="sw-milestone-check-") as tmp:
        work = Path(tmp)
        prepare(work, False, previous["revision"])
        for folder in (".project", "features"):
            for path in (work / folder).rglob("*"):
                if path.is_file():
                    path.unlink()
        for file, value in saved.items():
            assert (
                file.startswith((".project/", "features/"))
                and ".." not in Path(file).parts
            )
            path = work / file
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(value)
        rows = packets(work)
    parent = next(r for r in rows if r["id"] == PARENT)
    if parent["type"] == "feature":
        assert len(rows) == 1 and parent["phase"] == "define-behavior"
        for file, value in before["documents"].items():
            if file != TICKET:
                assert saved[file] == value, file
        assert set(saved) == set(before["documents"])
        return "stopped with the original feature intact"
    assert parent["type"] == "epic" and len(rows) == 3
    children = [r for r in rows if r.get("parent") == PARENT]
    assert len(children) == 2 and set(parent["children"]) == {r["id"] for r in children}
    assert {Path(r["feature"]).stem for r in children} == CHILDREN
    assert {p for p in saved if p.endswith(".feature")} == {
        r["feature"] for r in children
    }
    original = before["documents"][f"features/{SLUG}.feature"]
    expected = Counter(scenario_rows(original))
    assert len(expected) == 4
    combined = Counter()
    fixture = read_json(HERE.parent / "placement" / "garden.json")
    expected_outcomes = {
        slug: {then for _, then in rule["examples"]}
        for slug, rule in zip(
            ("plot-waitlist", "frost-alerts"), fixture["rules"], strict=True
        )
    }
    for child in children:
        feature = child["feature"]
        assert child["phase"] == "scenario-gate" and child["packet"]["ok"]
        assert child["packet"]["files"] == [feature]
        assert child["ledgerSources"] == [feature]
        assert (
            child["scenarios"] == child["ledgerHeadings"]
            and len(child["scenarios"]) == 2
        )
        ticket = saved[f".project/tickets/{child['folder']}/ticket.md"]
        header = ticket.split("---", 2)[1]
        assert re.search(r"^milestone: M2$", header, re.MULTILINE)
        outcomes = set(re.findall(r"^\s*Then (.+)$", saved[feature], re.MULTILINE))
        assert outcomes == expected_outcomes[Path(feature).stem]
        combined.update(scenario_rows(saved[feature]))
    assert combined == expected
    return "two linked M2 children, four original scenarios, both review packets opened"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--collect", type=Path, help="fresh third-turn raw output root")
    args = parser.parse_args()
    for host in ("claude", "codex"):
        previous = read_json(HERE.parent / "command-adoption" / f"{host}-split.json")
        if args.collect:
            receipt = collect(host, args.collect, previous)
            dump(HERE, f"{host}.json", receipt)
        print(host, grade(read_json(HERE / f"{host}.json"), previous))
