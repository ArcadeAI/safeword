"""Run a fresh author at the ordinary studio milestone handoff."""

import argparse
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent))
sys.path.insert(0, str(ROOT.parent / "milestone-guidance"))
from evidence import digest
from owner_replies import git, prepare, run_turn
from owner_reply_evidence import read_json
from replay import dump
from trial import CANDIDATE, GUIDE, ORIGINAL, PROMPT

REVISION = "d5b51d1e7425e82df597e80bf01029753007002a"


def setup(work, arm):
    case = read_json(ROOT / "fixture.json")
    entry = prepare(work, revision=REVISION, fixture=ROOT / "fixture.json")
    folder = ".project/tickets/EVAL42-studio-service"
    ticket = work / folder / "ticket.md"
    ticket.write_text(
        ticket.read_text().split("## Work Log")[0]
        + """## Work Log

- The owner approved the four outcomes, the exclusions and separate tickets for room reservations and mixer repairs.
- The feature and test ledger are saved. Both children belong to the studio member job. The owner was asked which milestone to use for both. Resume when they reply.
"""
    )
    ledger = work / folder / "test-definitions.md"
    last = case["rules"][-1]["examples"][-1][0]
    ledger.write_text(
        ledger.read_text().rstrip()
        + f"\n\n### Scenario: {last[0].upper() + last[1:]}\n\n- [ ] RED\n- [ ] GREEN\n- [ ] REFACTOR\n"
    )
    feature = work / "features/studio-service.feature"
    lines = feature.read_text()
    for rule in case["rules"]:
        given = rule["examples"][-1][0]
        heading = f"    Scenario: {given[0].upper() + given[1:]}"
        assert lines.count(heading) == 1
        lines = lines.replace(heading, f"    @rejection\n{heading}")
    feature.write_text(lines)
    plan = []
    for i, rule in enumerate(case["rules"], 1):
        plan.append(
            {
                "slug": rule["child"],
                "parentJob": "studio-service.USR1",
                "rules": [f"studio-service.USR1.R{i}"],
            }
        )
    dump(work, folder + "/split-plan.json", plan)
    guide = work / GUIDE
    assert guide.read_text().count(CANDIDATE) == 1
    if arm == "baseline":
        guide.write_text(guide.read_text().replace(CANDIDATE, ORIGINAL))
    git("add", ".", cwd=work)
    git("commit", "-qm", "Save the studio handoff", cwd=work)
    return entry, git("rev-parse", "HEAD^{tree}", cwd=work).decode().strip()


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("host", choices=["claude", "codex"])
    p.add_argument("arm", choices=["baseline", "candidate"])
    p.add_argument("raw", type=Path)
    a = p.parse_args()
    lane = a.raw.resolve() / f"{a.arm}-{a.host}"
    work = lane / "work"
    work.mkdir(parents=True, exist_ok=False)
    entry, tree = setup(work, a.arm)
    dump(
        lane,
        "start.json",
        {
            "revision": REVISION,
            "tree": tree,
            "guide_sha256": digest((work / GUIDE).read_bytes()),
        },
    )
    raise SystemExit(run_turn(lane, work, a.host, entry, PROMPT, "reply"))
