"""Run a native author with the inline paragraph or a numbered phase-exit decision."""

import argparse
import tempfile
from pathlib import Path

from placement import PASSAGE, PHASE
from placement import prepare as prepare_placement
from replay import CANDIDATE, HERE, REQUEST, run_session

ROOT = HERE / "phase-exit"
STEP = (
    "3. **Decide whether to split before review.** If the saved scenarios cover "
    + CANDIDATE
    + ", name the proposed child tickets and ask the owner whether to split or keep one feature. "
    "Stay in `define-behavior` and stop here until the owner answers. "
    "For an accepted split, follow [SPLITTING.md](SPLITTING.md). "
    "For a single workflow or an owner decision to keep the ticket together, continue to review."
)


def prepare(work, case, arm):
    entry = prepare_placement(
        work, "shelf" if case == "shelf-clarified" else case, "inline"
    )
    if case == "shelf-clarified":
        surface = work / ".project/surfaces.md"
        initial = surface.read_text()
        assert initial.count("Customer service.") == 1
        surface.write_text(
            initial.replace(
                "Customer service.", "Customer service includes the pickup kiosk."
            )
        )
    doc = (ROOT / "base-SCENARIOS.md").read_text()
    if arm == "inline":
        anchor = "### Define Behavior Exit"
        assert doc.count(anchor) == 1
        doc = doc.replace(anchor, PASSAGE + "\n\n" + anchor)
    elif arm == "numbered":
        enter, log = "3. **Enter review:**", "4. **Work log:**"
        assert doc.count(enter) == doc.count(log) == 1
        doc = doc.replace(enter, STEP + "\n4. **Enter review:**").replace(
            log, "5. **Work log:**"
        )
    else:
        raise ValueError(arm)
    (work / PHASE).write_text(doc)
    return entry


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "case", choices=("library", "shelf", "shelf-clarified", "garden", "card")
    )
    parser.add_argument("host", choices=("claude", "codex"))
    parser.add_argument("arm", choices=("inline", "numbered"))
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    lane = args.destination.resolve()
    lane.mkdir(parents=True, exist_ok=False)
    work = Path(tempfile.mkdtemp(prefix="W0AFZM-exit-author-"))
    entry = prepare(work, args.case, args.arm)
    raise SystemExit(
        run_session(
            lane, work, entry, REQUEST, args.host, args.case, "ordinary", args.arm
        )
    )
