"""Replay the real review CLI against the saved shift fixture with no reviewer on PATH."""
import hashlib
import json
import os
import shutil
import subprocess
import tarfile
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
CLI = ROOT / "packages/cli/src/cli.ts"
ARCHIVE = ROOT / "experiments/harbor/scenario/controls/gate-procedure-split.tar.gz"
TICKET = ".project/tickets/VKZJ6G-shift-schedule"
records = []
bun = shutil.which("bun")
assert bun


def run_fixture(host, root):
    with tarfile.open(ARCHIVE) as archive:
        prefix = "focus/fixtures/shift/"
        for m in archive:
            if m.isfile() and m.name.startswith(prefix):
                file = root / m.name.removeprefix(prefix)
                file.parent.mkdir(parents=True, exist_ok=True)
                file.write_bytes(archive.extractfile(m).read())
    (root / ".safeword").mkdir()
    reviewer = "codex" if host == "claude" else "claude"
    (root / ".safeword/config.json").write_text(json.dumps(
        {"crossAgentReview": "prefer", "crossAgentReviewRoutes": {host: [{"reviewer": reviewer}]}}))
    env = {"PATH": os.path.dirname(bun) + ":/usr/bin:/bin", "HOME": str(root / "fixture-account"),
           "SAFEWORD_AGENT_RUNTIME": host, "SAFEWORD_CLI_ENTRYPOINT": str(CLI),
           "SAFEWORD_REVIEW_FOREGROUND_MS": "1500", "SAFEWORD_REVIEW_RUN_BOUND_MS": "1000",
           "SAFEWORD_REVIEW_TIMEOUT_MS": "5000"}
    Path(env["HOME"]).mkdir()
    subprocess.run(["git", "init", "-q"], cwd=root, env=env, check=True)

    def call(*args):
        run = subprocess.run([bun, str(CLI), "review", *args, "--json"], env=env, cwd=root,
                             text=True, capture_output=True, timeout=40)
        result = json.loads(run.stdout)
        data = result.get("data", {})
        continuation = data.get("continuation") or {}
        packet = continuation.get("packet")
        summary = {k: data[k] for k in ("review_id", "status", "author_agent", "review_policy",
                                        "independence", "review_routes", "verdict") if k in data}
        summary.update(codes=[f["code"] for f in result.get("findings", [])],
                       errors=result.get("errors", []), tier=continuation.get("tier"),
                       packet_sha256=hashlib.sha256(json.dumps(packet, sort_keys=True).encode()).hexdigest() if packet else None)
        records.append({"host": host, "args": args, "exit": run.returncode, **summary})
        return summary

    args = ["run", "scenario-gate", "features/shift-schedule.feature", "--context",
            f"{TICKET}/spec.md", f"{TICKET}/ticket.md", f"{TICKET}/dimensions.md",
            ".project/principles.md", ".project/personas.md", ".project/surfaces.md", "--agent-handoff"]
    result = call(*args)
    for _ in range(15):
        if result["status"] not in ("pending", "running"):
            break
        time.sleep(.3)
        result = call("status", result["review_id"])
    assert result["tier"] == "fresh-context", result
    identifier = result["review_id"]
    same = call("status", identifier)
    assert same["packet_sha256"] == result["packet_sha256"]
    second = call("continue", identifier, "--tier", "fresh-context", "--failure", "unsupported")
    assert second["tier"] == "self-review" and second["packet_sha256"] == result["packet_sha256"], second
    end = call("continue", identifier, "--tier", "self-review", "--failure", "process_failed")
    assert end["status"] == "blocked" and "REVIEW_ROUTES_EXHAUSTED" in end["codes"], end


for host in ("claude", "codex"):
    with tempfile.TemporaryDirectory(prefix="2E0WFX-exhaust-") as tmp:
        run_fixture(host, Path(tmp).resolve())
print(json.dumps(records, indent=2))
