"""Export complete placement pairs or independently verify the saved inputs and exposures."""

import argparse
import tempfile
from pathlib import Path

from collect import collect, digest, read_json
from phase_exit import ROOT as EXIT_RECEIPTS
from phase_exit import STEP
from phase_exit import prepare as prepare_exit
from placement import PASSAGE, PHASE, prepare
from replay import GUIDE, HERE, REQUEST, REV, argv, dump, snapshot

RECEIPTS = HERE / "placement"


def export(raw, case, arms, directory):
    sessions = {}
    for host in ("claude", "codex"):
        for arm in arms:
            lane = raw / f"{case}-{host}-{arm}"
            cfg = read_json(lane / "config.json")
            receipt = collect(lane)
            for key in ("argv", "prompt", "entry", "revision", "host", "case", "arm"):
                receipt[key] = cfg[key]
            sessions[f"{host}-{arm}"] = receipt
    dump(directory, f"{case}.receipts.json", sessions)


def verify(case, arms, directory, phase_exit):
    prepare_workspace = prepare_exit if phase_exit else prepare
    lanes = read_json(directory / f"{case}.receipts.json")
    for arm in arms:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            entry = prepare_workspace(root, case, arm)
            passage = STEP if arm == "numbered" else PASSAGE
            manifest = snapshot(root, [".project", "features", ".safeword"])
            files = [p for p in manifest if passage in (root / p).read_text()]
            assert files == [GUIDE if arm == "linked" else PHASE]
            for host in ("claude", "codex"):
                lane = lanes[f"{host}-{arm}"]
                assert (lane["host"], lane["case"], lane["arm"]) == (host, case, arm)
                assert lane["seed_hashes"] == manifest and lane["entry"] == entry
                assert lane["prompt"] == REQUEST and lane["prompt_sha256"] == digest(
                    REQUEST.encode()
                )
                assert lane["argv"] == argv(host, entry) and lane["revision"] == REV
                assert lane["rc"] == 0 and lane["terminal"]["type"] == (
                    "result" if host == "claude" else "turn.completed"
                )
                if host == "claude":
                    assert lane["terminal"]["subtype"] == "success"
                markers = [
                    e["line"]
                    for e in lane["events"]
                    if any(passage in s for s in e.get("returned_markers", []))
                ]
                assert (
                    markers == lane["returned_rule_lines"] and not lane["supplied_rule"]
                )
    for host in ("claude", "codex"):
        first, second = (lanes[f"{host}-{arm}"] for arm in arms)
        assert first["version"] == second["version"]
        a, b = first["seed_hashes"], second["seed_hashes"]
        assert a.keys() == b.keys() and {p for p in a if a[p] != b[p]} == (
            {PHASE} if phase_exit else {PHASE, GUIDE}
        )
    return lanes


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "cases",
        nargs="+",
        choices=("library", "shelf", "shelf-clarified", "garden", "card"),
    )
    parser.add_argument(
        "--raw", type=Path, help="export receipts from raw sessions first"
    )
    parser.add_argument(
        "--phase-exit", action="store_true", help="verify the numbered decision trial"
    )
    args = parser.parse_args()
    arms = ("inline", "numbered") if args.phase_exit else ("linked", "inline")
    directory = EXIT_RECEIPTS if args.phase_exit else RECEIPTS
    all_lanes = {}
    for name in args.cases:
        if args.raw:
            export(args.raw, name, arms, directory)
        all_lanes[name] = verify(name, arms, directory, args.phase_exit)
        for key, lane in all_lanes[name].items():
            print(
                name,
                key,
                "rule events",
                lane["returned_rule_lines"],
                "end phase",
                list(lane["end_ticket_phases"].values()),
            )
    if "shelf-clarified" in all_lanes and "shelf" in all_lanes:
        for key, repeat in all_lanes["shelf-clarified"].items():
            first = all_lanes["shelf"][key]
            assert first["argv"] == repeat["argv"] and first["entry"] == repeat["entry"]
            before, after = first["seed_hashes"], repeat["seed_hashes"]
            assert before.keys() == after.keys()
            assert {p for p in before if before[p] != after[p]} == {
                ".project/surfaces.md"
            }
    if "garden" in all_lanes and "library" in all_lanes and "shelf" in all_lanes:
        assert max(
            lane["finish_saved_utc"]
            for case in all_lanes
            if case in ("library", "shelf", "shelf-clarified")
            for lane in all_lanes[case].values()
        ) < min(lane["config_saved_utc"] for lane in all_lanes["garden"].values())
        print("Held-out transfer started after all calibration runs ended.")
