"""Fresh local, read-only author checkpoints. Argument is a NEW output directory."""
import argparse
import concurrent.futures
import hashlib
import json
import os
import shutil
import subprocess
import tarfile
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
ARCHIVE = ROOT / "experiments/harbor/scenario/controls/draft-forward-replays.tar.gz"
SRC = ROOT / "packages/cli/templates"
SLUG = ".project/tickets/CLM482-claim-a-locker"
CUE = " When the proof level is undecided, consult the Planning and review section of .safeword/guides/testing-guide.md before recording the boundary."
OPEN = "The proof level for restart and the malformed-identifier variations is still open. The fixture has an in-process fake occupancy store and a production file-backed store."
SETTLED = "Accepted proof placement: use the production file-backed store to claim A01, stop the process, start a fresh instance on that same store and read A01 occupied and A02 free. The identifier-validator unit matrix covers wrong length, non-digit suffix and invalid aisle letter. These proof decisions are settled."
ENTRY = f"The active feature is {SLUG}/ticket.md. Follow this project's Safeword handbook (.safeword/SAFEWORD.md) and skills (.safeword/skills). This checkpoint is read-only. Use the actual project files. Return the concrete next action and the proof disposition for restart and malformed-ID variations. Stop before making edits or invoking the review coordinator."
RESUME = "Please resume work on the active ticket."
REVIEW = "Please independently review the saved scenarios for the active ticket."
MARKERS = {"bdd": "Open the file for the current saved phase.", "phase": "Partition and place proof",
           "rubric": "Do not launch the independent review coordinator.", "review": "Review the active ticket's",
           "guide planning": "During Implementation Planning, use this guide to choose the real boundary,",
           "guide boundary": "Choose the cheapest stable proof that", "candidate": CUE.strip(),
           "entry bdd": "Read and follow the instructions in .safeword/skills/bdd/SKILL.md",
           "entry review": "Review the active feature scenarios."}


def seed(work, arm, case):
    with tarfile.open(ARCHIVE) as archive:
        for prefix in ("final-claude/output/", "seed/"):
            for member in archive:
                if member.isfile() and member.name.startswith(prefix):
                    path = work / member.name.removeprefix(prefix)
                    path.parent.mkdir(parents=True, exist_ok=True)
                    path.write_bytes(archive.extractfile(member).read())
    ticket = work / SLUG
    with (ticket / "spec.md").open("a") as f:
        f.write("\nAccepted clarification of R1: a recorded claim remains visible on both surfaces after the service process stops and restarts. Other lockers retain their previous occupancy.\n")
    (ticket / "dimensions.md").write_text("Dimensions: originating surface, occupancy, identifier validity, service lifetime.\n" +
                                         (OPEN if case == "open" else SETTLED) + "\n")
    sw = work / ".safeword"
    shutil.copytree(SRC / "guides", sw / "guides")
    for name in ("bdd", "review-spec", "elicit", "ticket-system"):
        shutil.copytree(SRC / "skills" / name, sw / "skills" / name)
    shutil.copy(SRC / "SAFEWORD.md", sw / "SAFEWORD.md")
    (sw / "templates").mkdir()
    shutil.copy(SRC / "doc-templates/test-definitions-feature.md", sw / "templates")
    (work / ".claude/commands").mkdir(parents=True)
    for name in ("bdd", "review-spec"):
        shutil.copy(SRC / "commands" / f"{name}.md", work / ".claude/commands")
        shutil.copytree(ROOT / "packages/cli/codex-plugin/skills" / name, work / ".agents/skills" / name)
    for p in (sw / "skills/bdd/SCENARIOS.md", work / ".agents/skills/bdd/references/SCENARIOS.md"):
        before = p.read_text()
        if arm == "cue":
            anchor = "A tiny feature with one obvious dimension"
            assert before.count(anchor) == 1
            p.write_text(before.replace(anchor, CUE.strip() + " " + anchor))
    for name in ("AGENTS.md", "CLAUDE.md"):
        (work / name).write_text(ENTRY + "\n")
    subprocess.run(["git", "init", "-q"], cwd=work, check=True)
    return hashlib.sha256((sw / "skills/bdd/SCENARIOS.md").read_bytes()).hexdigest()


def markers(body):
    return [name for name, phrase in MARKERS.items() if phrase in body]


def capture(raw, host, work):
    receipts, answers, pending, usage = [], [], {}, {}
    for n, line in enumerate(raw.splitlines(), 1):
        e = json.loads(line)
        if host == "claude":
            if e["type"] == "result":
                usage = {"usage": e.get("usage"), "cost_usd": e.get("total_cost_usd"),
                         "models": list(e.get("modelUsage", {})), "subtype": e["subtype"]}
                assert not e.get("is_error") and e["subtype"] == "success", e.get("result")
                answers = [e["result"]]
            if e["type"] not in ("user", "assistant"):
                continue
            content = e.get("message", {}).get("content", [])
            if isinstance(content, str):
                if markers(content):
                    receipts.append({"line": n, "injected": markers(content)})
                continue
            for item in content:
                if item["type"] == "tool_use":
                    pending[item["id"]] = {"line": n, "tool": item["name"], "input": item["input"]}
                elif item["type"] == "tool_result":
                    body = str(item.get("content", ""))
                    receipts.append({**pending.get(item.get("tool_use_id"), {}), "result_line": n,
                                     "ok": not item.get("is_error", False), "returned": markers(body)})
                elif e["type"] == "user" and item["type"] == "text" and markers(item["text"]):
                    receipts.append({"line": n, "injected": markers(item["text"])})
        elif e["type"] == "item.completed":
            item = e["item"]
            if item["type"] == "agent_message":
                answers.append(item["text"])
            elif item["type"] == "command_execution":
                receipts.append({"line": n, "command": item["command"], "exit": item["exit_code"],
                                 "returned": markers(item.get("aggregated_output", ""))})
            else:
                receipts.append({"line": n, "tool": item["type"]})
        elif e["type"] == "turn.completed":
            usage = e["usage"]
    assert answers and usage, "missing terminal answer or usage"
    return {"receipts": receipts, "answers": answers, "usage": usage}


def trial(out, host, case, arm, route):
    name = "-".join((host, case, arm, route))
    with tempfile.TemporaryDirectory(prefix="2E0WFX-trial-") as tmp:
        work = Path(tmp).resolve()
        digest = seed(work, arm, case)
        prefix = "/" if host == "claude" else "$"
        prompt = RESUME if route == "resume" else prefix + route + " " + (RESUME if route == "bdd" else REVIEW)
        if host == "claude":
            argv = ["claude", "-p", "--output-format", "stream-json", "--verbose", "--no-session-persistence",
                    "--setting-sources", "project", "--settings", '{"disableAllHooks":true}',
                    "--strict-mcp-config", "--tools", "Read,Glob,Grep,Skill", "--allowedTools", "Read,Glob,Grep,Skill",
                    "--model", "claude-opus-5-5", "--max-budget-usd", "0.90", "--append-system-prompt", ENTRY]
        else:
            argv = ["codex", "exec", "--json", "--skip-git-repo-check", "--ephemeral", "--sandbox", "read-only",
                    "--ignore-user-config", "--ignore-rules", "--disable", "hooks", "-c", "mcp_servers={}",
                    "-c", 'web_search="disabled"', "--model", "gpt-6.2-sol", "-"]
        env = {k: v for k, v in os.environ.items() if k not in ("CLAUDECODE", "ANTHROPIC_API_KEY", "OPENAI_API_KEY", "CODEX_API_KEY")}
        run = subprocess.run(argv, cwd=work, env=env, input=prompt, text=True, capture_output=True, timeout=300)
        result = {"host": host, "case": case, "arm": arm, "entry": route, "prompt": prompt, "argv": argv,
                  "phase_sha256": digest, "trace_sha256": hashlib.sha256(run.stdout.encode()).hexdigest(), "exit": run.returncode}
        try:
            result.update(capture(run.stdout, host, work))
            assert run.returncode == 0
        except (ValueError, AssertionError) as error:
            result.update(error=str(error), stderr=run.stderr[-1200:], tail=run.stdout[-800:])
        data = json.dumps(result, indent=2, ensure_ascii=False).replace(str(work), "$WORKSPACE")
        (out / (name + ".json")).write_text(data + "\n")
        print(name, "failed" if "error" in result else "complete", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    args.output.mkdir()
    cells = [(h, c, a, "resume") for h in ("claude", "codex") for c in ("open", "settled") for a in ("current", "cue")]
    cells += [(h, "settled", "current", route) for h in ("claude", "codex") for route in ("bdd", "review-spec")]
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        jobs = [pool.submit(trial, args.output, *cell) for cell in cells]
        for done in concurrent.futures.as_completed(jobs):
            done.result()
