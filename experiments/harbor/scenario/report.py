"""Print a Markdown comparison from saved scenario-evidence.json files, offline."""

import argparse
from pathlib import Path

from intake.run import document

from .approval_delivery import delivery_audit


def row(path: Path) -> list[object]:
    evidence = document(path)
    quality = (evidence["quality"] or {}).get("result")
    if quality:
        probes = quality["probes"]
        survivors = [key for key, result in probes.items() if not result["killed"]]
        quality_cells = [
            f"{len(probes) - len(survivors)}/{len(probes)}",
            ", ".join(survivors) or "—",
            len(quality["invented"]),
            len(quality["duplicates"]),
        ]
    else:
        quality_cells = ["no saved feature", "—", "—", "—"]
    meter = evidence["reviewer_meter"] or {}
    cost = evidence["model_spend"]["total_cost_usd"]
    routing = evidence["routing"]
    order = evidence.get("human_approval_order")
    timing, protocol = "—", "—"
    if order:
        timing = (
            "after clearance" if order["requested_after_clearance"] else "not proven"
        )
        protocol = (
            "passed"
            if order.get(
                "configured_reviews_then_human", order["both_reviews_then_human"]
            )
            else "failed"
        )
    if evidence["gate_outcome"] == "inconclusive":
        protocol = "inconclusive"
    delivery = evidence.get("approval_delivery") or (order or {}).get("delivery")
    if delivery is None and order is not None:
        delivery = delivery_audit(path.parent, order.get("requests"))
    counts = (delivery or {}).get("counts", {})
    return [
        path.parents[3].name,
        path.parent.name,
        evidence["gate_outcome"],
        timing,
        protocol,
        *[
            counts.get(key) if counts.get(key) is not None else "—"
            for key in (
                "authored_approval_messages",
                "presented_approvals",
                "presented_before_clearance",
                "repeated_presentations",
                "accepted_approvals",
                "product_questions",
                "answered_relay_turns",
                "unclassified_turns",
            )
        ],
        *quality_cells,
        meter.get("process_starts", "unknown"),
        len(routing),
        sum(bool(r.get("operator_needed")) for r in routing),
        f"${cost:.3f}" if cost is not None else "incomplete",
    ]


def main() -> None:
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("receipts", nargs="+", type=Path)
    args = cli.parse_args()
    columns = [
        "Arm",
        "Host",
        "Gate",
        "Human approval order",
        "Configured reviews before signoff",
        "Authored signoff messages",
        "Relay signoff requests",
        "Before clearance",
        "Same version re-presented",
        "Accepted signoffs",
        "Product questions",
        "Relay turns answered",
        "Unclassified relay turns",
        "Bugs caught",
        "Survivors",
        "Invented",
        "Duplicates",
        "Review starts",
        "Relay turns",
        "Operator turns",
        "Author + review",
    ]
    rows: list[list[object]] = [list(columns), ["---"] * len(columns)]
    rows.extend(row(p) for p in args.receipts)
    for values in rows:
        print("| " + " | ".join(map(str, values)) + " |")


if __name__ == "__main__":
    main()
