"""Export the four native runs or replay the checked-in studio receipts offline."""

import argparse
import json
from functools import partial
from itertools import product
from pathlib import Path

import run as studio
from evidence import collect, replay_case
from owner_reply_evidence import read_json
from replay import dump


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--collect", type=Path)
    args = parser.parse_args()
    trees = {}
    sessions = set()
    for arm, host in product(("baseline", "candidate"), ("claude", "codex")):
        name = f"{arm}-{host}"
        if args.collect:
            lane = args.collect.resolve() / name
            data = json.dumps(collect(lane, arm))
            path = str(lane / "work").removeprefix("/private")
            data = data.replace("/private" + path, "<workspace>").replace(
                path, "<workspace>"
            )
            dump(studio.ROOT, name + ".json", json.loads(data))
        receipt = read_json(studio.ROOT / (name + ".json"))
        checks, trees[arm, host] = replay_case(
            receipt,
            arm,
            studio.REVISION,
            partial(studio.setup, arm=arm),
            read_json(studio.ROOT / "fixture.json"),
        )
        assert receipt["session_sha256"] not in sessions
        sessions.add(receipt["session_sha256"])
        print(name, "delivered", bool(receipt["guide_lines"]), checks)
        assert receipt["guide_lines"] and checks.get("completed_split"), name
    for arm in ("baseline", "candidate"):
        assert trees[arm, "claude"] == trees[arm, "codex"]
    a, b = trees["baseline", "claude"], trees["candidate", "claude"]
    assert a.keys() == b.keys() and {p for p in a if a[p] != b[p]} == {studio.GUIDE}


if __name__ == "__main__":
    main()
