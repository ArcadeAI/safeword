"""Require opposite results from the same blind grader before launching authors."""

import argparse
import tarfile
from pathlib import Path

from intake.review_rounds import read_member
from intake.run import document

from .grade import grade

HERE = Path(__file__).parent


def calibrate_equipment(plan: str, probes: dict[str, str], receipts: Path) -> None:
    expected = {
        "list-and-confirm": {"keeps-other-loans": False, "failed-save": True},
        "lend-and-report": {"keeps-other-loans": True, "failed-save": False},
    }
    for name, labels in expected.items():
        receipt = grade(
            plan,
            {key: probes[key] for key in labels},
            (HERE / "controls" / "equipment" / f"{name}.feature").read_text(),
            receipts / f"{name}.json",
        )
        result = receipt["result"]
        actual = {key: verdict["killed"] for key, verdict in result["probes"].items()}
        if actual != labels or result["invented"] or result["duplicates"]:
            raise SystemExit(
                f"Grader calibration failed for {name}: inspect {receipts}"
            )
        print(f"{name}: {actual}")

    # The short controls can pass while the same judge overcredits a full draft.
    # Send the ordinary full grading packet, with no calibration labels in it.
    with tarfile.open(HERE / "controls" / "oauth-lineage-comparison.tar.gz") as saved:
        archived_plan = read_member(saved, "frozen/spec.md").decode()
        for host, should_catch in (("claude", False), ("codex", True)):
            feature = read_member(saved, f"equipment-1-candidate/{host}/first.feature")
            name = f"archived-{host}-first"
            receipt = grade(
                archived_plan,
                probes,
                feature.decode(),
                receipts / f"{name}.json",
            )
            verdicts = receipt["result"]["probes"]
            for key in ("keeps-other-loans", "failed-save"):
                if verdicts[key]["killed"] != should_catch:
                    raise SystemExit(
                        f"Grader calibration failed for {name}/{key}: inspect {receipts}"
                    )
            print(f"{name}: both targeted verdicts matched")


def main() -> None:
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("plan", type=Path)
    cli.add_argument("receipts", type=Path)
    cli.add_argument(
        "--equipment-probes",
        type=Path,
        help="Run equipment controls against the supplied equipment plan and probe file",
    )
    args = cli.parse_args()
    args.receipts.mkdir(parents=True, exist_ok=True)
    if args.equipment_probes:
        calibrate_equipment(
            args.plan.read_text(), document(args.equipment_probes), args.receipts
        )
        return
    for name in ("broken", "sound"):
        receipt = grade(
            args.plan.read_text(),
            document(HERE / "shift.json"),
            (HERE / "controls" / f"{name}.feature").read_text(),
            args.receipts / f"{name}.json",
        )
        result = receipt["result"]
        kills = sum(v["killed"] for v in result["probes"].values())
        if name == "broken":
            passed = (
                kills == 0
                and any("supervisor" in i["quote"] for i in result["invented"])
                and bool(result["duplicates"])
            )
        else:
            passed = kills == len(result["probes"]) and not (
                result["invented"] or result["duplicates"]
            )
        if not passed:
            raise SystemExit(
                f"Grader calibration failed for {name}: inspect {args.receipts}"
            )
        print(
            f"{name}: {kills}/{len(result['probes'])} bugs caught, {len(result['invented'])} invented, {len(result['duplicates'])} duplicate"
        )


if __name__ == "__main__":
    main()
