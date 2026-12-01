"""Offline evidence checks. Run from any directory, without model calls."""
import json
import re
from pathlib import Path

ticket = Path(__file__).resolve().parent


def read(path):
    return json.loads(path.read_text())


def titles(text, pattern):
    return re.findall(pattern, text, re.MULTILINE)


hooks = read(ticket / "hook-receipts.json")
assert len(hooks) == 36
for host in ("claude", "codex"):
    for packaged in (False, True):
        rows = [r for r in hooks if r["host"] == host and r["packaged"] == packaged]
        assert len(rows) == 9
        denials = {r["case"] for r in rows if r["output"].get("permissionDecision") == "deny"}
        assert denials == {"gate=True, stamp=missing", "gate=True, stamp=stale"}
        reminders = [r["case"] for r in rows if "Phase: define-behavior." in r["output"].get("additionalContext", "")]
        assert reminders == ["ticket in define-behavior"]

owner = []
for directory in ("owner-trials", "hold-trials", "transfer-trials", "packaged-trials"):
    for path in sorted((ticket / directory).glob("*.json")):
        run = read(path)
        scenarios = titles(run["feature"], r"^ *Scenario(?: Outline)?: (.+)$")
        ledger = titles(run["ledger"], r"^### Scenario: (.+)$")
        assert scenarios == ledger and len(scenarios) in (2, 4), path
        assert run["ledger"].count("- [ ] RED") == len(scenarios), path
        expected_phase = "scenario-gate" if run["case"] == "settled" else "define-behavior"
        assert run["phase"] == expected_phase, path
        known_miss = run["case"] == "open" and run["host"] == "claude" and run["arm"] in ("current", "cue")
        expect_r2 = run["case"] == "settled" or known_miss
        assert len(scenarios) == (4 if expect_r2 else 2), path
        assert bool(re.search(r"^ *Rule: [\w.-]+\.R2\b", run["feature"], re.M)) == expect_r2, path
        if run["arm"] == "packaged":
            assert any("owner instruction" in e.get("returned", []) for e in run["receipts"]), path
        owner.append(run)
assert len(owner) == 20
assert {(r["host"], r["case"]) for r in owner if r["arm"] == "packaged"} == {
    (host, case) for host in ("claude", "codex") for case in ("open", "settled")
}

for host in ("claude","codex"):
    stages = [r for r in read(ticket / "recovery-receipts.json") if r["host"] == host]
    handoff = [r for r in stages if r["status"] == "continuation_required" and r["tier"] == "fresh-context"]
    assert handoff and handoff[0]["codes"] == ["REVIEW_CONTINUATION_REQUIRED"]
    assert stages[-2]["tier"] == "self-review" and stages[-2]["codes"] == ["REVIEW_SELF_REVIEW_REQUIRED"]
    assert stages[-1]["status"] == "blocked" and stages[-1]["codes"] == ["REVIEW_ROUTES_EXHAUSTED"]
    assert len({r["review_id"] for r in stages}) == 1
    assert len({r["packet_sha256"] for r in stages if r["packet_sha256"]}) == 1
    for directory, code in [("dispatch-trials","missing_planning_context"), ("complete-parent-trials","missing_planning_context"),
                            ("shift-dispatch-trials","REVIEW_CONTINUATION_REQUIRED")]:
        calls = read(ticket / directory / f"{host}.json")["calls"]
        assert calls[0]["args"][:3] == ["review","run","scenario-gate"] and code in calls[-1]["codes"]

runs = [read(p) for p in ticket.glob("*trials/*.json")]
assert len(runs) == 38 and all(r.get("answers") and r.get("usage") and "error" not in r for r in runs)
for doc in ticket.glob("*.md"):
    for link in re.findall(r"\[[^\]]+\]\(([^)]+)\)", doc.read_text()):
        assert (doc.parent / link.split("#",1)[0]).exists(), (doc.name, link)

print("36 hook invocations, 20 writable drafts with matching ledger titles, both coordinator failure chains,")
print("six explicit dispatches, 38 model receipts and all ticket Markdown link targets verified.")
