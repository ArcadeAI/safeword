"""Export and replay the two owner decisions against the saved ticket artifacts."""

import argparse
import hashlib
import json
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

from owner_replies import REPLIES, REVISION, ROOT, prepare
from replay import REPO, REQUEST, dump, save


def read_json(path):
    return json.loads(path.read_text())


def documents(root):
    return {
        p.relative_to(root).as_posix(): p.read_text()
        for directory in (".project", "features")
        for p in sorted((root / directory).rglob("*"))
        if p.is_file() and p.suffix in (".md", ".feature")
    }


def packets(work):
    result = subprocess.check_output(
        [REPO / "scripts/dev", "bun", ROOT / "check.ts", work], cwd=REPO, text=True
    )
    return json.loads(result)


def export(raw, host, choice, product_plan=False):
    prefix = "v1-" if product_plan else ""
    lane = raw / (prefix + f"{host}-{choice}")
    cfg = read_json(lane / "config.json")
    work = Path(cfg["workspace"])
    turns = {}
    for turn in ("ask", "answer"):
        rec = read_json(lane / f"{turn}.json")
        assert rec["rc"] == 0 and rec["native_terminal"] in ("result", "turn.completed")
        assert rec["prompt"] == (REQUEST if turn == "ask" else REPLIES[choice])
        identity = rec["native_session"]
        assert identity
        if turn == "answer":
            assert (
                rec["resumed"]
                == identity
                == read_json(lane / "ask.json")["native_session"]
            )
        turns[turn] = {
            "session_sha256": hashlib.sha256(identity.encode()).hexdigest(),
            "prompt": rec["prompt"],
            "messages": rec["messages"],
            "terminal": rec["native_terminal"],
            "subtype": rec["subtype"],
            "documents": documents(lane / turn),
        }
    if host == "claude":
        errors = []
        for line in (lane / "answer.jsonl").read_text().splitlines():
            event = json.loads(line)
            for part in event.get("message", {}).get("content", []):
                if part.get("type") != "tool_result":
                    continue
                content = part.get("content")
                if isinstance(content, str):
                    errors.extend(
                        message
                        for message in content.splitlines()
                        if message.startswith(("--parent ", "--milestone is required"))
                    )
        turns["answer"]["ticket_cli_diagnostics"] = list(dict.fromkeys(errors))
    result = {
        "host": host,
        "choice": choice,
        "version": cfg["host_version"],
        "revision": REVISION,
        "runtime_sha256": cfg["runtime_sha256"],
        "seed": cfg["seed"],
        "entry": cfg["entry"],
        "turns": turns,
        "review_checks": packets(work),
    }
    # Local paths in agent-written work logs and messages are transport details.
    path = str(work).removeprefix("/private")
    result = json.loads(
        json.dumps(result)
        .replace("/private" + path, "<workspace>")
        .replace(path, "<workspace>")
    )
    dump(ROOT, prefix + f"{host}-{choice}.json", result)


def diagnose_codex_split(work, product_plan):
    """Change one input in the disposable replay; keep the recorded trial intact."""
    directory = work / ".project/tickets/EVAL42-garden-service"
    if product_plan:
        for child in directory.parent.glob("*/ticket.md"):
            if child.parent != directory:
                original = child.read_text()
                fixed = re.sub(
                    r'^  - "(scenario-gate: [^"]+)"$',
                    r"  - \1",
                    original,
                    flags=re.MULTILINE,
                )
                assert original != fixed
                child.write_text(fixed)
    else:
        spec = directory / "spec.md"
        original = spec.read_text()
        fixed, count = re.subn(
            r"^## Product Bet\n.*?(?=^## )",
            (ROOT / "product-frame.md").read_text().rstrip() + "\n\n",
            original,
            count=1,
            flags=re.DOTALL | re.MULTILINE,
        )
        assert count == 1 and fixed != original
        spec.write_text(fixed)
    print(
        "Diagnostic only:",
        [(r["id"], r["packet"]) for r in packets(work) if "packet" in r],
    )


def verify(host, choice, product_plan=False, diagnose=False):
    receipt = read_json(
        ROOT / (("v1-" if product_plan else "") + f"{host}-{choice}.json")
    )
    first, last = [receipt["turns"][key] for key in ("ask", "answer")]
    assert first["prompt"] == REQUEST and last["prompt"] == REPLIES[choice]
    assert (
        first["session_sha256"] == last["session_sha256"]
        and first["messages"]
        and last["messages"]
    )
    ticket = ".project/tickets/EVAL42-garden-service/ticket.md"
    assert "phase: define-behavior" in first["documents"][ticket]
    assert len([p for p in first["documents"] if p.endswith("/ticket.md")]) == 1
    with tempfile.TemporaryDirectory(prefix="sw-owner-evidence-") as tmp:
        work = Path(tmp)
        entry = prepare(work, product_plan)
        assert entry == receipt["entry"]
        if product_plan:
            assert packets(work)[0]["packet"]["ok"], (
                "Starting v1 Product Plan must resolve"
            )
        assert (
            receipt["runtime_sha256"]
            == hashlib.sha256(
                (work / "node_modules/safeword/runtime/cli.js").read_bytes()
            ).hexdigest()
        )
        for path, digest in receipt["seed"].items():
            assert hashlib.sha256((work / path).read_bytes()).hexdigest() == digest
        for folder in (".project", "features"):
            shutil.rmtree(work / folder)
        for path, content in last["documents"].items():
            assert (
                path.startswith((".project/", "features/"))
                and ".." not in Path(path).parts
            )
            save(work, path, content)
        observed = packets(work)
        assert observed == receipt["review_checks"], (
            observed,
            receipt["review_checks"],
        )
        if diagnose and host == "codex" and choice == "split":
            diagnose_codex_split(work, product_plan)
    return observed


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--raw", type=Path, help="collect the four saved native sessions before replay"
    )
    parser.add_argument("--product-plan", action="store_true")
    parser.add_argument(
        "--diagnose",
        action="store_true",
        help="try a single correction on a copy of the recorded Codex split",
    )
    a = parser.parse_args()
    for host in ("claude", "codex"):
        for choice in REPLIES:
            if a.raw:
                export(a.raw, host, choice, a.product_plan)
            observed = verify(host, choice, a.product_plan, a.diagnose)
            print(
                host,
                choice,
                [
                    (r["id"], r["type"], r.get("phase"), r.get("packet", {}).get("ok"))
                    for r in observed
                ],
            )
