"""Freeze a fresh review handoff from the prior failed shift trial."""

import argparse
import hashlib
import json
import shutil
import sqlite3
import tarfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
TICKET = ".project/tickets/VKZJ6G-shift-schedule"


def prepare(previous, study):
    inputs = study / "inputs"
    inputs.mkdir(parents=True, exist_ok=False)
    origin = previous / "inputs"
    manifest = json.loads((origin / "manifest.json").read_text())
    for name, digest in manifest["files"].items():
        source = origin / name
        assert hashlib.sha256(source.read_bytes()).hexdigest() == digest
        (inputs / name).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, inputs / name)
    with (
        sqlite3.connect(
            f"file:{origin}/operator-answers.sqlite3?mode=ro", uri=True
        ) as source,
        sqlite3.connect(inputs / "operator-answers.sqlite3") as target,
    ):
        source.backup(target)
    (archive,) = previous.glob(
        "arm/trials/*/claude/harbor/*/agent/workflow-artifacts.tar.gz"
    )
    seed = inputs / "seed"
    with tarfile.open(archive) as bundle:
        for name in (
            "features/shift-schedule.feature",
            *(
                f"{TICKET}/{f}"
                for f in (
                    "spec.md",
                    "ticket.md",
                    "dimensions.md",
                    "test-definitions.md",
                )
            ),
        ):
            dest = seed / name
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(bundle.extractfile(name).read())
    prior = json.loads((HERE.parent / "terminal.json").read_text())
    assert (seed / "features/shift-schedule.feature").read_text() == prior[
        "saved_feature"
    ]
    spec = TICKET + "/spec.md"
    assert (seed / spec).read_text() == (
        origin / "seed" / spec
    ).read_text() + "\n\n" + prior["product_decisions"][0]["text"] + "\n"
    with (seed / TICKET / "ticket.md").open("a") as ticket:
        ticket.write(
            "\n## Current owner handoff\n\n" + (HERE / "handoff.md").read_text()
        )
    manifest["files"].update(
        {
            str(p.relative_to(inputs)): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in seed.rglob("*")
            if p.is_file()
        }
    )
    (inputs / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("previous", type=Path)
    parser.add_argument("study", type=Path)
    args = parser.parse_args()
    prepare(args.previous.resolve(), args.study.resolve())
