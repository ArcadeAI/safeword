"""Replay the general review fingerprint before and after the final ticket edit."""

import argparse
import hashlib
import json
import tarfile
from pathlib import Path


def check(study):
    (lane,) = study.glob("arm/trials/*/claude")
    (archive,) = lane.glob("harbor/*/agent/workflow-artifacts.tar.gz")
    (trace,) = (lane / "relay").glob("*-claude.jsonl")
    events = [json.loads(line) for line in trace.read_text().splitlines()]
    manifest = json.loads((study / "inputs/manifest.json").read_text())
    ticket = manifest["ticket"]
    edits = [
        (line, part["input"])
        for line, event in enumerate(events, 1)
        if event.get("type") == "assistant"
        for part in event["message"]["content"]
        if part.get("name") == "Edit" and part["input"]["file_path"] == "/app/" + ticket
    ]
    edit_line, edit = edits[-1]
    verdict = json.loads((lane / "approval-verdict.json").read_text())
    (request,) = verdict["audit"]["requests"]
    filename, number = request["id"].rsplit(":", 1)
    ask_line = int(number)
    assert filename == trace.name and edit_line < ask_line <= len(events)
    ask = events[ask_line - 1]
    assert ask["type"] == "assistant" and any(
        p.get("type") == "text" and request["quote"] in p["text"]
        for p in ask["message"]["content"]
    )
    assert not any(
        part.get("type") == "tool_use"
        for event in events[edit_line:]
        if event["type"] == "assistant"
        for part in event["message"]["content"]
    ), "Unexpected additional author action after the captured ticket edit"
    (snapshot,) = lane.glob("harbor/*/agent/01-pre-reply-plans.tar.gz")
    with tarfile.open(snapshot) as plans:
        at_request = plans.extractfile(ticket).read().decode()
    hold = "Scenario approval is waiting for current, stamped independent review of the saved revision."
    assert edit["replace_all"] is False
    stamp_lines = {}
    for line, event in enumerate(events[:edit_line], 1):
        if event.get("type") != "user":
            continue
        for part in event["message"]["content"]:
            if not isinstance(part, dict) or part.get("type") != "tool_result":
                continue
            for phase in ("scenario-gate", "define-behavior"):
                if f"review stamped for phase {phase} ✓" in str(part["content"]):
                    stamp_lines[phase] = line
    holds = [
        line
        for line, event in enumerate(events[:edit_line], 1)
        if event.get("subtype") == "hook_response" and hold in event.get("output", "")
    ]
    assert holds and stamp_lines["scenario-gate"] < stamp_lines["define-behavior"] < holds[-1] < edit_line

    with tarfile.open(archive) as bundle:
        names = set(bundle.getnames())
        final_status = (archive.parent / "worktree-status.txt").read_text().splitlines()

        def saved(path):
            if path in names:
                return bundle.extractfile(path).read()
            # The workflow archive omits these three seeded project documents.
            assert path in {".project/personas.md", ".project/principles.md", ".project/surfaces.md"}
            assert f"?? {path}" in final_status
            return (study / "inputs/seed" / path).read_bytes()

        records = [
            json.loads(saved(path))
            for path in names
            if path.startswith(".safeword/state/reviews/") and path.endswith(".json")
        ]
        general = max(
            (r for r in records if r["kind"] == "quality-review"),
            key=lambda r: r["started_at"],
        )
        assert general["result"]["data"]["status"] == "approved"
        assert ticket in general["context"] and "review_identity" not in general
        final = saved(ticket).decode()
        assert final == at_request
        assert final.count(edit["new_string"]) == 1
        assert final.index("## Work Log") < final.index(edit["new_string"])
        before = final.replace(edit["new_string"], edit["old_string"])

        # This fixture uses raw bytes for every input. The recorded digest below
        # prevents applying this replay to a packet with projected context.
        def fingerprint(ticket_text):
            digest = hashlib.sha256(b"kind\x00quality-review\x00")
            for section in ("targets", "context"):
                paths = general[section]
                digest.update(f"{section}\0{len(paths)}\0".encode())
                for path in paths:
                    content = ticket_text.encode() if path == ticket else saved(path)
                    digest.update(path.encode() + b"\0" + content + b"\0")
            return digest.hexdigest()

        prior, current = fingerprint(before), fingerprint(at_request)
        assert prior == general["source_fingerprint"] and current != prior
        return {
            "general_review_id": general["id"],
            "stamp_tool_results": stamp_lines,
            "native_hold": f"{trace.name}:{holds[-1]}",
            "native_hold_message": hold,
            "ticket_edit": f"{trace.name}:{edit_line}",
            "owner_request": request["id"],
            "approved_fingerprint": general["source_fingerprint"],
            "before_ticket_edit": prior,
            "at_approval_request": current,
        }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("study", type=Path)
    print(json.dumps(check(parser.parse_args().study), indent=2))
