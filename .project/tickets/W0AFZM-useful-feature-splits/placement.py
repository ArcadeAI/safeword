"""Launch the W0AFZM matched ordinary-resume placement comparison."""

import argparse
import json
import tempfile
from pathlib import Path

from replay import CANDIDATE, GUIDE, HERE, REQUEST, assets, run_session, seed

PHASE = ".safeword/skills/bdd/SCENARIOS.md"
PASSAGE = (
    "During Define Behavior, if the feature contains "
    + CANDIDATE
    + ", suggest a split by user journey and wait for the owner's decision before changing the ticket structure."
)


def prepare(work, case, arm):
    assets(work, "candidate")
    guide = work / GUIDE
    original = guide.read_text()
    (row,) = [line for line in original.splitlines(keepends=True) if CANDIDATE in line]
    guide.write_text(original.replace(row, ""))
    target, anchor = (
        (guide, "## Entry Checkpoint Reasoning")
        if arm == "linked"
        else (work / PHASE, "### Define Behavior Exit")
    )
    content = target.read_text()
    assert content.count(anchor) == 1
    target.write_text(content.replace(anchor, PASSAGE + "\n\n" + anchor))
    if case == "garden":
        data = json.loads((HERE / "placement/garden.json").read_text())
        return seed(
            work,
            case,
            data=data,
            exclusion="Membership billing, tools and weather forecasting.",
        )
    return seed(work, case)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("case", choices=("library", "shelf", "garden"))
    ap.add_argument("host", choices=("claude", "codex"))
    ap.add_argument("arm", choices=("linked", "inline"))
    ap.add_argument("destination", type=Path)
    a = ap.parse_args()
    lane = a.destination.resolve()
    lane.mkdir(parents=True, exist_ok=False)
    work = Path(tempfile.mkdtemp(prefix="W0AFZM-placement-author-"))
    entry = prepare(work, a.case, a.arm)
    raise SystemExit(
        run_session(lane, work, entry, REQUEST, a.host, a.case, "ordinary", a.arm)
    )
