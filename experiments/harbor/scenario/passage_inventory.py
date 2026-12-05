"""Reconcile the published tables, phase map and guide delivery receipts."""

import hashlib
import json
import re
from collections.abc import Iterator
from pathlib import Path
from typing import TypedDict

HERE = Path(__file__).resolve().parent
TICKET = HERE.parents[2] / ".project/tickets/NC3PZV-evaluate-scenario-guidance"
TABLES = {
    "guidance-section-scorecard.md": {
        "Changes after the passage evaluations": "accepted edits",
        "High value": "high-value passages",
        "Medium value or conditional": "conditional passages",
        "Low value on the ordinary authoring turn": "low-value passages",
        "M3 evidence check for review": "individual edits pending evidence",
    },
    "phase-map.md": {
        "Define-behavior inventory": "drafting inputs",
        "How much of Phase 2 did M3 actually evaluate?": "commands and phase coverage",
        "From intake to accepted scenarios": "review and acceptance",
        "Conditional author and reviewer handoffs": "conditional handoffs",
        "Harbor prompts and their recipients": "Harbor roles",
    },
}


class GuideReads(TypedDict):
    filename_lanes: int
    body_refs: list[str]
    lanes: int


class GuideEntry(TypedDict):
    trigger: str
    reader_context: str
    equipment_author: dict[str, GuideReads]


class Inventory(TypedDict):
    sections: dict[str, list[str]]
    guides: dict[str, GuideEntry]


def table_rows(path: Path) -> Iterator[tuple[str, list[str]]]:
    section = ""
    seen_header = False
    for line in path.read_text().splitlines():
        if re.match(r"^#{1,6} ", line):
            section = line.lstrip("# ").strip()
        if not line.startswith("|"):
            seen_header = False
            continue
        cols = [c.strip() for c in line.strip("|").split("|")]
        if not seen_header:
            seen_header = True
            continue
        if re.fullmatch(r"[-: ]+", cols[0]):
            continue
        yield section, cols


def required_sections() -> dict[str, list[str]]:
    result: dict[str, list[str]] = {}
    for file, sections in TABLES.items():
        path = (HERE if file.startswith("guidance") else TICKET) / file
        for title, cols in table_rows(path):
            if title in sections:
                group = sections[title]
                result.setdefault(group, []).append(cols[0])
    return result


def inventory_report() -> Inventory:
    required = json.loads((HERE / "controls/passage-inventory.json").read_text())
    saved = required_sections()
    if saved != required:
        raise ValueError("Passage inventory differs from the scorecard or phase map")
    receipts = json.loads((HERE / "controls/guide-exposure-receipts.json").read_text())
    guide_root = HERE.parents[2] / "packages/cli/templates/guides"
    shipped = {p.name for p in guide_root.glob("*.md")}
    mapped: dict[str, GuideEntry] = {}
    for section, cols in table_rows(TICKET / "guide-map.md"):
        if section == "Guides by phase, reader and trigger":
            parsed = re.search(r"/([^/]+\.md)\)", cols[1]) if len(cols) == 3 else None
            if parsed is None:
                raise ValueError("Malformed guide map entry")
            name = parsed.group(1)
            mapped[name] = {
                "trigger": cols[0],
                "reader_context": cols[2],
                "equipment_author": {},
            }
    if shipped != set(mapped) or shipped != set(receipts["guides"]):
        raise ValueError("Shipped guide, map and receipt inventories disagree")
    for name, guide in mapped.items():
        for host in ("claude", "codex"):
            lanes = [lane for lane in receipts["lanes"] if lane["host"] == host]
            guide["equipment_author"][host] = {
                "filename_lanes": sum(
                    name in l["filenames_in_returned_text"] for l in lanes
                ),
                "body_refs": [
                    f"{l['lane']}/{l['body'][name]['trace']}:{l['body'][name]['line']}"
                    for l in lanes
                    if name in l["body"]
                ],
                "lanes": len(lanes),
            }
    return {"sections": saved, "guides": mapped}


def conditional_proof() -> dict[str, dict[str, object]]:
    study = TICKET.parent / "2E0WFX-conditional-scenario-guidance"
    paths = sorted((study / "trials").glob("*-resume.json"))
    # The saved study assessed these eight answers together. A different answer needs a new judgment.
    match = hashlib.sha256()
    for p in paths:
        match.update(p.name.encode() + b"\0" + p.read_bytes())
    if match.hexdigest() != "2aeab3de376f5efde4b9af9b0eb4cd666191e777feaea36ea54260b30d50c938":
        raise ValueError("Conditional-proof responses differ from the recorded judgment")
    rows = {}
    for p in paths:
        trial = json.loads(p.read_text())
        refs = [
            r.get("result_line", r["line"])
            for r in trial["receipts"]
            if "guide boundary" in r.get("returned", ())
            and r.get("ok", True)
            and r.get("exit", 0) == 0
        ]
        rows[p.stem] = {
            "reader": "author",
            "host": trial["host"],
            "state": trial["case"],
            "delivery": "observed" if refs else "unknown",
            "receipt_lines": refs,
            "trace_sha256": trial["trace_sha256"],
            "result": "restart proof proposed"
            if trial["case"] == "open"
            else "settled choice preserved",
            "judgment": "2E0WFX-conditional-scenario-guidance/findings.md#choosing-the-proof-boundary",
        }
    return rows
