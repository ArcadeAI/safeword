"""Public projection of frozen Harbor controls. No host launcher or grader dependencies."""

import hashlib
import json
import subprocess
import tarfile
from pathlib import Path
from typing import Any

from scenario.native_transfer import (
    placement_decision,
    placement_summary,
    transfer_results,
)
from scenario.passage_inventory import conditional_proof, inventory_report

HERE = Path(__file__).resolve().parent
CONTROLS = HERE / "controls"
TICKETS = HERE.parents[2] / ".project/tickets"
BEGIN = "<!-- m3-passage-evidence:start -->"
END = "<!-- m3-passage-evidence:end -->"


def archive_bytes(archive: tarfile.TarFile, path: str) -> bytes:
    stream = archive.extractfile(path)
    if stream is None:
        raise ValueError(f"Archive member is not a file: {path}")
    with stream:
        return stream.read()


def member(
    archive: tarfile.TarFile, path: str, manifest: dict[str, str] | None = None
) -> Any:
    data = archive_bytes(archive, path)
    if manifest is not None and hashlib.sha256(data).hexdigest() != manifest[path]:
        raise ValueError("Archived evidence digest mismatch")
    return json.loads(data)


def shift_attempts() -> dict[str, dict[str, Any]]:
    attempts = {}
    with tarfile.open(CONTROLS / "gate-procedure-split.tar.gz") as archive:
        manifest = member(archive, "SHA256SUMS.json")
        for arm in ("baseline", "candidate"):
            for host in ("claude", "codex"):
                lane = f"{arm}-native-{host}"
                root = f"native/{lane}/"

                def read(name: str, prefix: str = root) -> Any:
                    return member(archive, prefix + name + ".json", manifest)

                receipt = read("receipt")
                grade = read("scenario-grade")
                result = grade["result"]
                quality = {
                    "caught": sum(
                        probe["killed"] for probe in result["probes"].values()
                    ),
                    "total": len(result["probes"]),
                    "inventions": len(result["invented"]),
                    "duplicates": len(result["duplicates"]),
                }
                if list(quality.values()) != [
                    receipt[k] for k in ("killed", "probes", "invented", "duplicates")
                ]:
                    raise ValueError("Grade disagrees with the saved trial receipt")
                reviews = receipt["reviews"]
                verdict = read("approval-verdict")
                if (verdict["outcome"], verdict["reason"]) != (
                    receipt["gate"],
                    receipt["reason"],
                ):
                    raise ValueError(
                        "Approval audit disagrees with the saved trial receipt"
                    )
                stops = (
                    read("budget-stop")
                    if root + "budget-stop.json" in manifest
                    else None
                )
                attempts[lane] = {
                    "grade_input_sha256": grade["input_sha256"],
                    "quality": quality,
                    "outcome": receipt["reason"],
                    "independent_current_approval": receipt[
                        "independent_current_approval"
                    ],
                    "cutoff": stops,
                    "relay_counts": receipt["counts"],
                    "reviews": [
                        {
                            k: r[k]
                            for k in (
                                "id",
                                "kind",
                                "actual_reviewer",
                                "status",
                                "source_fingerprint",
                            )
                        }
                        for r in reviews
                    ],
                    "usd": {
                        k: receipt["provider_spend"][k]["cost_usd"]
                        for k in ("author", "reviewer")
                    },
                    "grade_usd": receipt["quality_grade_usd"],
                    "reads": {
                        role: {"file": obs["file"], "line": obs["line"]}
                        for role, obs in receipt["exposure"].items()
                        if obs
                    },
                    "source": f"controls/gate-procedure-split.tar.gz#{root}receipt.json",
                }
    return attempts


def borrower_results() -> dict[str, bool]:
    rows = {}
    with tarfile.open(CONTROLS / "freeform-author-rubric.tar.gz") as archive:
        for host in ("claude", "codex"):
            for arm in ("full", "anchored"):
                lane = f"{host}-equipment-{arm}"
                graded = member(archive, lane + "/audited.json")
                rows[lane] = graded["result"]["probes"]["blank-member"]["killed"]
    return rows


def ledger_outcomes() -> dict[str, dict[str, Any]]:
    fixtures = []
    with tarfile.open(CONTROLS / "ledger-template-comparison.tar.gz") as archive:
        grade = {
            f"{r['host']}-{r['fixture']}-{r['arm']}": r
            for r in member(archive, "grades.json")
        }
        for fixture, source, path in (
            ("equipment", "loan-desk.feature", "features/loan-desk.feature"),
            ("child", "reserve.feature", "packages/library/behavior/reserve.feature"),
        ):
            fixtures.append(
                {
                    "feature": archive_bytes(archive, source).decode(),
                    "path": path,
                    "ledgers": {
                        lane: archive_bytes(archive, lane + "/ledger.md").decode()
                        for lane in grade
                        if grade[lane]["fixture"] == fixture
                    },
                }
            )
    root = HERE.parents[2]
    run = subprocess.run(
        [str(root / "scripts/dev"), "bun", str(HERE / "read-ledger-pairs.ts")],
        input=json.dumps(fixtures),
        capture_output=True,
        text=True,
        check=True,
        cwd=root,
    )
    result = {}
    for row in json.loads(run.stdout):
        lane = row["lane"]
        archived = grade[lane]
        if (row["expected"], row["recognized"], row["exact"], row["exactPath"]) != (
            archived["expected"],
            archived["nativeEntries"],
            archived["exactRuleTitlePairs"],
            archived["okSource"],
        ):
            raise ValueError("Ledger replay disagrees with the archived parser grade")
        result[lane] = row
    return result


def held_signoff() -> dict[str, Any]:
    confirmation = json.loads(
        (
            TICKETS
            / "W0AFZM-useful-feature-splits/shift-handoff/corrected/held-fix-confirmation.json"
        ).read_text()
    )
    offer = {k: confirmation[k] for k in ("total_usd", "feature_sha256", "reason", "budget_stop")}
    offer.update(
        {
            k: confirmation["delivery"][k]
            for k in ("authored_approval_messages", "presented_approvals", "accepted_approvals")
        }
    )
    return offer


def report() -> dict[str, Any]:
    attempts = shift_attempts()
    borrower = borrower_results()
    ledgers = ledger_outcomes()
    inventory, proof = inventory_report(), conditional_proof()
    offer = held_signoff()
    transfer = transfer_results(CONTROLS / "gate-placement-transfer.tar.gz")
    decision = placement_decision(transfer)
    review_reads = [
        row["review_phase_read"]
        for study in transfer.values()
        for lane, row in study["attempts"].items()
        if lane.startswith("at-review-")
    ]
    lines = [
        BEGIN,
        "",
        "## Checked native shift evidence",
        "",
        (
            "On December 5, after reviewing the café and shift results, the owner chose to keep "
            "the specialist instructions in the review guide. The placement comparison is rated "
            f"**{decision['decision']}**. {review_reads.count('observed')} of {len(review_reads)} "
            "review-guide runs recorded a read after review began."
        ),
        "",
    ]
    for lane, row in attempts.items():
        quality = row["quality"]
        spend = sum(row["usd"].values())
        status = (
            "current approval" if row["independent_current_approval"] else "no current approval"
        )
        lines.append(
            f"- **{lane}** caught {quality['caught']}/{quality['total']} bugs with "
            f"{quality['inventions']} inventions and {quality['duplicates']} duplicates. "
            f"{len(row['reviews'])} review calls, {status}, "
            f"outcome `{row['outcome']}`, ${spend:.4f} author and reviewer spend."
        )
    lines += [
        "",
        (f"The later held-signoff Claude attempt stopped at ${offer['total_usd']:.4f}. It recorded "
        f"{offer['authored_approval_messages']} authored offer, "
        f"{offer['presented_approvals']} forwarded requests and "
        f"{offer['accepted_approvals']} acceptances."),
        "",
        "Spaces-only borrower detection with the full and shorter rubrics, respectively: "
        + ", ".join(
            host.capitalize()
            + " "
            + " / ".join(
                "caught" if borrower[f"{host}-equipment-{arm}"] else "missed"
                for arm in ("full", "anchored")
            )
            for host in ("claude", "codex")
        )
        + ".",
        "",
        ("The offline report includes spend, review records, trace locations and cutoffs. "
        "[Shift evidence](controls/gate-procedure-split.tar.gz) · "
        "[Borrower evidence](controls/freeform-author-rubric.tar.gz)"),
        "",
    ]
    checked = sum(len(v) for v in inventory["sections"].values())
    removed = ledgers["codex-child-removed"]
    base = ledgers["codex-child-baseline"]
    lines.extend(
        [
            "### Other evidence checked offline",
            "",
            f"- The inventory covers {checked} passage, source-edit and workflow entries and {len(inventory['guides'])} shipped guides. The JSON report lists each guide trigger and each host’s filename and body receipts. Missing body receipts leave delivery unknown.",
            f"- All {len(proof)} recorded answers chose the intended proof boundary. The frozen study judged the extra cue to have shown no gain in proof choice. [Conditional study](../../../.project/tickets/2E0WFX-conditional-scenario-guidance/findings.md#choosing-the-proof-boundary)",
            f"- The production readers reproduced all {len(ledgers)} archived ledger grades. On the child outline, Codex matched {base['exact']}/{base['expected']} literal Rule/title pairs with the baseline and {removed['exact']}/{removed['expected']} after removing the heading instruction. Retain that instruction. [Ledger comparison](ledger-template-scorecard.md)",
            "",
        ]
    )
    lines.extend(
        [
            "### Matched native placement results",
            "",
            "<!-- prettier-ignore -->",
            *placement_summary(transfer),
            "",
            "The older split changed two procedures. Read the isolated comparison and its limitations in the [placement scorecard](gate-procedure-split-scorecard.md) and [archive](controls/gate-placement-transfer.tar.gz).",
            "",
        ]
    )
    lines.append(END)
    return {
        "archived_shift": attempts,
        "native_transfer": transfer,
        "placement_decision": decision,
        "held_signoff": offer,
        "borrower": borrower,
        "ledger_replay": ledgers,
        "inventory": inventory,
        "conditional_proof": proof,
        "rendered": "\n".join(lines),
    }
