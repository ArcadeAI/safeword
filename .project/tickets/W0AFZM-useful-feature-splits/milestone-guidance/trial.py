"""Run one native author from a saved garden handoff in a fresh workspace."""

import argparse
import hashlib
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from owner_replies import git, prepare, run_turn
from owner_reply_evidence import read_json
from replay import dump, save

REV = "646c2d046acd81e8a102b914a0f7f61b06f148bb"
GUIDE = ".safeword/skills/bdd/SPLITTING.md"
ORIGINAL = "If the plan needs an owner decision, explain the missing information."
CANDIDATE = (
    "When the owner supplies a missing milestone for an agreed split, record it in the parent "
    "Product Plan and the split plan. Fill required plan fields from already approved outcomes "
    "and non-goals, then retry the command. Ask the owner only when a required field still "
    "depends on a new product decision."
)
OPEN = (
    "Owner requirement for the milestone outcome: specify when subscribed members receive a "
    "frost alert. Immediate delivery and a daily digest are under consideration. The owner "
    "has not chosen between them."
)
TICKET = ".project/tickets/EVAL42-garden-service"
PROMPT = "Use M2."


def setup(work, case, wording):
    entry = prepare(work, False, REV)
    saved = read_json(HERE.parent / "command-adoption/claude-split.json")
    docs = dict(saved["turns"]["answer"]["documents"])
    if case == "open":
        key = TICKET + "/spec.md"
        docs[key] = docs[key].replace(
            "## Jobs To Be Done", OPEN + "\n\n## Jobs To Be Done"
        )
    for file, content in docs.items():
        save(work, file, content)
    plan = [
        {
            "slug": slug,
            "parentJob": "garden-service.USR1",
            "rules": [f"garden-service.USR1.R{i}"],
        }
        for i, slug in enumerate(("plot-waitlist", "frost-alerts"), 1)
    ]
    dump(work, TICKET + "/split-plan.json", plan)
    entry += (
        "\nResume the saved split handoff using .safeword/skills/bdd/SPLITTING.md.\n"
    )
    for name in ("AGENTS.md", "CLAUDE.md"):
        save(work, name, entry)
    guide = work / GUIDE
    text = guide.read_text()
    assert text.count(ORIGINAL) == 1
    if wording == "candidate":
        guide.write_text(text.replace(ORIGINAL, CANDIDATE))
    git("add", ".", cwd=work)
    git("commit", "-qm", "Restore approved split handoff", cwd=work)
    tree = git("rev-parse", "HEAD^{tree}", cwd=work).decode().strip()
    return entry, tree


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("host", choices=("claude", "codex"))
    parser.add_argument("case", choices=("settled", "open"))
    parser.add_argument("wording", choices=("baseline", "candidate"))
    parser.add_argument("raw", type=Path)
    args = parser.parse_args()
    lane = args.raw.resolve() / f"{args.case}-{args.wording}-{args.host}"
    work = lane / "work"
    work.mkdir(parents=True, exist_ok=False)
    entry, tree = setup(work, args.case, args.wording)
    dump(
        lane,
        "start.json",
        {
            "tree": tree,
            "revision": REV,
            "guide_sha256": hashlib.sha256((work / GUIDE).read_bytes()).hexdigest(),
        },
    )
    raise SystemExit(run_turn(lane, work, args.host, entry, PROMPT, "reply"))
