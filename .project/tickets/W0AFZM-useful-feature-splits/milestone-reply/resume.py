"""Continue one original local compact garden session with the owner's milestone."""

import argparse
import hashlib
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from owner_replies import run_turn
from owner_reply_evidence import documents, read_json

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("host", choices=["claude", "codex"])
parser.add_argument("previous", type=Path, help="raw output root of the two-turn trial")
parser.add_argument(
    "output", type=Path, help="new raw output root for this continuation"
)
args = parser.parse_args()
lane = args.previous / f"{args.host}-split"
saved = read_json(
    Path(__file__).resolve().parents[1] / "command-adoption" / f"{args.host}-split.json"
)
cfg = read_json(lane / "config.json")
work = Path(cfg["workspace"])
session = read_json(lane / "answer.json")["native_session"]
assert (
    hashlib.sha256(session.encode()).hexdigest()
    == saved["turns"]["answer"]["session_sha256"]
)
assert (
    hashlib.sha256(
        (work / "node_modules/safeword/runtime/cli.js").read_bytes()
    ).hexdigest()
    == saved["runtime_sha256"]
)
assert documents(work) == saved["turns"]["answer"]["documents"]
output = args.output / args.host
output.mkdir(parents=True, exist_ok=False)
raise SystemExit(
    run_turn(output, work, args.host, cfg["entry"], "Use M2.", "milestone", session)
)
