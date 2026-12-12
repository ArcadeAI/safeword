"""Verify frozen input parity and first-turn receipts offline; no model calls."""

import hashlib
import json
import tempfile
from pathlib import Path

from replay import CANDIDATE, CURRENT, GUIDE, HERE, REQUEST, assets, seed, snapshot


def verify(case, count):
    with tempfile.TemporaryDirectory(prefix="W0AFZM-verify-") as tmp:
        root = Path(tmp)
        entry = seed(root, case)
        (feature,) = (root / "features").glob("*.feature")
        assert feature.read_text().count("    Scenario: ") == count
        (ledger,) = (root / ".project/tickets").glob("*/test-definitions.md")
        assert ledger.read_text().count("### Scenario: ") == count - 1
        docs = [
            json.loads((HERE / "evidence" / f"{mode}-{case}.json").read_text())
            for mode in ("ordinary", "direct")
        ]
        for arm in ("current", "candidate"):
            assets(root, arm)
            manifest = snapshot(root, [".safeword", ".project", "features"])
            guide = (root / GUIDE).read_text()
            assert (CURRENT if arm == "current" else CANDIDATE) in guide
            for doc in docs:
                expected = doc["current_manifest"].copy()
                if arm == "candidate":
                    expected[GUIDE] = doc["candidate_guide_sha256"]
                assert expected == manifest
                assert doc["entry"] == entry
                prompt = REQUEST
                if doc["mode"] == "direct":
                    prompt += (
                        "\n\nProject guide provided for this resumed phase:\n\n" + guide
                    )
                assert doc["prompts"][arm] == prompt
                for host in ("claude", "codex"):
                    lane = doc["lanes"][host + "-" + arm]
                    assert (
                        lane["prompt_sha256"]
                        == hashlib.sha256(prompt.encode()).hexdigest()
                    )
                    assert lane["config_saved_utc"] <= lane["finish_saved_utc"]
                    assert lane["rc"] == 0
                    assert lane["terminal"]["type"] == (
                        "result" if host == "claude" else "turn.completed"
                    )
                    if host == "claude":
                        assert lane["terminal"]["subtype"] == "success"
                    assert lane["supplied_rule"] == (doc["mode"] == "direct")
                    marker = CURRENT if arm == "current" else CANDIDATE
                    hits = [
                        e["line"]
                        for e in lane["events"]
                        if any(marker in text for text in e.get("returned_markers", []))
                    ]
                    assert hits == lane["returned_rule_lines"]
                    assert len(lane["end_ticket_phases"]) == 1
                    assert any("message" in e for e in lane["events"])
        print(f"{case}: {count} scenarios, eight matched receipts verified")


if __name__ == "__main__":
    for case, count in (("card", 16), ("library", 6), ("shelf", 3), ("museum", 17)):
        verify(case, count)
    receipts = [json.loads(p.read_text()) for p in (HERE / "evidence").glob("*.json")]
    last_main = max(
        lane["finish_saved_utc"]
        for doc in receipts
        if doc["case"] != "museum"
        for lane in doc["lanes"].values()
    )
    first_reserved = min(
        lane["config_saved_utc"]
        for doc in receipts
        if doc["case"] == "museum"
        for lane in doc["lanes"].values()
    )
    assert last_main < first_reserved
    print("All main turns ended before the first reserved transfer session.")
