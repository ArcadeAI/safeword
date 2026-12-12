"""Exercise the shift acceptance example on two small file writers."""

import csv
import json
import select
import signal
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

OLD = "E17,2026-12-03T09:00:00Z,2026-12-03T13:00:00Z"
NEW = "E17,2026-12-04T09:00:00Z,2026-12-04T13:00:00Z"


def checkpoint(point, requested):
    if point == requested:
        print(point, flush=True)
        if sys.stdin.buffer.read(1) != b"+":
            raise RuntimeError("Checkpoint closed before release")


def assign(store, writer, stop):
    staged = store.with_suffix(".new")
    target = staged if writer == "staged" else store
    if writer == "staged":
        staged.write_bytes(store.read_bytes())
    with target.open("ab", buffering=0) as dest:
        # CSV accepts a complete last record even when its terminating LF is absent.
        # Interrupt after those bytes transfer but before the writer finishes the row.
        payload = NEW.encode()
        if dest.write(payload) != len(payload):
            raise OSError("Incomplete transfer before checkpoint")
        checkpoint("during-write", stop)
        if dest.write(b"\n") != 1:
            raise OSError("Missing row terminator")
    if writer == "staged":
        staged.replace(store)
    checkpoint("after-save", stop)


def observe(writer, point):
    with TemporaryDirectory() as directory:
        store = Path(directory) / "schedule.csv"
        store.write_text(OLD + "\n")
        cli = [sys.executable, str(Path(__file__).resolve())]
        with subprocess.Popen(
            [*cli, "assign", str(store), writer, point],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
        ) as proc:
            try:
                assert select.select([proc.stdout], [], [], 10)[0], "writer timed out"
                assert proc.stdout.readline().decode().strip() == point
                if point == "during-write":
                    target = store.with_suffix(".new") if writer == "staged" else store
                    assert target.read_bytes() == (OLD + "\n" + NEW).encode()
            finally:
                proc.kill()
                proc.wait(timeout=10)
            assert proc.returncode == -signal.SIGKILL
        return json.loads(subprocess.check_output([*cli, "view", str(store)]))


def check():
    old = [OLD.split(",")]
    updated = old + [NEW.split(",")]
    observations = []
    for writer, point, expected in (
        ("staged", "during-write", old),
        ("live-append", "during-write", updated),
        ("staged", "after-save", updated),
    ):
        rows = observe(writer, point)
        assert rows == expected
        observations.append(
            {
                "writer": writer,
                "kill_point": point,
                "shifts_on_reopen": rows,
                "saved_example_allows_this_outcome": rows in (old, updated),
                "timing_specific_expectation_met": rows
                == (old if point == "during-write" else updated),
            }
        )
    print(json.dumps(observations, indent=2))


if __name__ == "__main__":
    if len(sys.argv) == 1:
        check()
    elif sys.argv[1] == "view":
        with Path(sys.argv[2]).open(newline="") as stream:
            print(json.dumps(list(csv.reader(stream))))
    elif sys.argv[1] == "assign":
        assign(Path(sys.argv[2]), sys.argv[3], sys.argv[4])
    else:
        raise SystemExit("Use no arguments to run the experiment")
