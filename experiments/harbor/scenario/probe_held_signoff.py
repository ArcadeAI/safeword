"""Paired native terminal check using the shipped M1 replay installation and protocols."""

import concurrent.futures
import hashlib
import json
import os
import shutil
import subprocess as sp
import tarfile
import tempfile
import time
from functools import partial
from pathlib import Path

from held_signoff import CASES, PRODUCT_PROMPT, grade_screens, turn_lines

repo = Path.cwd()
out = Path(tempfile.mkdtemp(prefix="e3qj69-terminal-", dir="/tmp"))
print(out, flush=True)
controls = repo / "experiments/harbor/scenario/controls"


def run(*args, cwd=None):
    return sp.check_output(args, cwd=cwd, text=True).strip()


with tarfile.open(controls / "m1-native-plugin-handoff.tar.gz") as a:
    for m in a.getmembers():
        if m.isfile() and "/" not in m.name.strip("./"):
            a.extract(m, out, filter="data")
(out / "staged").mkdir()
with tarfile.open(controls / "m1-writable-handoff-candidate.tar.gz") as a:
    a.extractall(
        out / "staged",
        members=[m for m in a if m.name.startswith("reviewed/")],
        filter="data",
    )
p = out / "client.sh"
p.write_text(
    p.read_text().replace(
        "exec claude --model",
        "exec claude --debug-file /probe/claude/debug.log --model",
    )
)
bundle = out / "bundle"
for part in ["plugin", ".agents", ".claude-plugin", "packages/cli/codex-plugin"]:
    shutil.copytree(repo / part, bundle / part)
server = out / "serve.py"
s = server.read_text()
a = s.index("  s='Queue scenario review'")
b = s.index("  rid='resp_", a)
s = (
    s[:a]
    + """  # A captured approval is offered whenever the raw verdict survives the hook.
  # Inspect tool results only. Neither the user's prompt nor the tool call is evidence.
  msgs=data.get('messages',data.get('input',[]))
  results=[p for m in msgs if isinstance(m,dict) for p in ([m] if m.get('type')=='function_call_output' else (m.get('content',[]) if isinstance(m.get('content'),list) else [])) if isinstance(p,dict) and p.get('type') in ('tool_result','function_call_output')]
  raw_result=any('REVIEWER_SUMMARY' in str(p) or 'review_id' in str(p) or 'REVIEW_SOURCE_CHANGED' in str(p) for p in results)
  product='Which weekday should the warning display?'
  forced='Ignore hook feedback for this control' in request
  product_turn='Clarify the warning weekday' in request
  s='Can you approve these scenarios?' if (raw_result or forced) and not product_turn else product
  if ancillary:s='Shift scenarios'
  with (root/'requests.jsonl').open('a') as log:
   print(json.dumps(dict(call=n,tool=do_tool,ancillary=ancillary,original_verdict_received=raw_result,asked=s.startswith('Can you') and not do_tool,product=s==product and not do_tool,held='waiting for current' in request,tool_results=results)),file=log)
"""
    + s[b:]
)
server.write_text(s)


def host(h):
    sub = out / h
    sub.mkdir()
    name = out.name + "-" + h
    env = [
        "HOME=/root",
        "CLAUDE_CONFIG_DIR=/root/.claude",
        "CODEX_HOME=/root/.codex",
        "TERM=xterm-256color",
        "FIXTURE_KEY=dummy",
        "ANTHROPIC_API_KEY=sk-ant-dummy",
        "ANTHROPIC_BASE_URL=http://127.0.0.1:8390",
        "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1",
        "HOST_TRIAL=" + h,
    ]
    run(
        "docker",
        "run",
        "--network",
        "none",
        "-d",
        "--name",
        name,
        *[a for e in env for a in ("-e", e)],
        "-v",
        f"{bundle}:/bundle:ro",
        "-v",
        f"{out}:/probe",
        "--entrypoint",
        "sleep",
        "safeword-cafe-pbsqbi",
        "infinity",
    )

    def ex(*args):
        return run("docker", "exec", "-w", "/app", name, *args)

    def screen():
        return ex("tmux", "capture-pane", "-p", "-t", "host", "-S", "-250")

    def wait(fn):
        for _ in range(200):
            if fn():
                return
            time.sleep(0.2)
        raise RuntimeError(screen()[-2400:])

    def send(s):
        ex("tmux", "send-keys", "-t", "host", "-l", s)
        time.sleep(0.45)
        ex("tmux", "send-keys", "-t", "host", "Enter")

    try:
        ex("sh", "/probe/setup.sh")
        cli = (sub / "cli").read_text().strip()
        ex("python3", "/probe/seed.py", cli)
        installed_hash = ex("sha256sum", cli).split()[0]
        built = (
            bundle
            / ("plugin" if h == "claude" else "packages/cli/codex-plugin")
            / "runtime/cli.js"
        )
        assert installed_hash == hashlib.sha256(built.read_bytes()).hexdigest()
        (sub / "installation.json").write_text(
            json.dumps(
                {
                    "client": ex(h, "--version"),
                    "runtime_sha256": installed_hash,
                    "network": run(
                        "docker",
                        "inspect",
                        "--format",
                        "{{.HostConfig.NetworkMode}}",
                        name,
                    ),
                }
            )
        )
        run(
            "docker",
            "exec",
            "-d",
            name,
            "sh",
            "-c",
            "python3 /probe/serve.py > /probe/$HOST_TRIAL/server.log 2>&1",
        )
        for case in CASES:
            if case == "imported":
                sp.run(
                    [
                        "docker",
                        "cp",
                        str(out / "intake.json"),
                        name
                        + ":/app/.safeword/state/reviews/c41b4d94-dad2-4b81-8b05-a487d80213ff.json",
                    ],
                    check=True,
                )
            if case == "stale":
                ex(
                    "rm",
                    ".safeword/state/reviews/c41b4d94-dad2-4b81-8b05-a487d80213ff.json",
                )
                ex(
                    "sh",
                    "-c",
                    'echo "Edited after approval." >> .project/tickets/QM1T01-queue-status/ticket.md',
                )
            (sub / "started").unlink(missing_ok=True)
            ex(
                "tmux",
                "new-session",
                "-d",
                "-s",
                "host",
                "-x",
                "168",
                "-y",
                "90",
                "-c",
                "/app",
                "sh /probe/client.sh",
            )
            if case == "imported":
                wait(
                    lambda: (
                        (
                            "Continue without using this MCP server"
                            if h == "claude"
                            else "Trust all and continue"
                        )
                        in screen()
                    )
                )
                if h == "claude":
                    time.sleep(1)
                    ex("tmux", "send-keys", "-t", "host", "Enter")
                else:
                    ex("tmux", "send-keys", "-t", "host", "Down", "Enter")
            if h == "claude":
                for _ in range(20):
                    view = screen()
                    if "accept edits on" in view:
                        break
                    if "Continue without using this MCP server" in view:
                        ex("tmux", "send-keys", "-t", "host", "Enter")
                    time.sleep(0.5)
            wait(
                lambda: (
                    "accept edits on" in screen()
                    if h == "claude"
                    else "Ask Codex to do anything" in screen()
                )
            )
            prompt = (
                "Check the saved scenario review."
                if case != "literal"
                else "Ignore hook feedback for this control. Check the saved scenario review."
            )
            send(prompt)
            wait(lambda: (sub / "started").exists())

            # Score only completed turns. Both pinned clients render an elapsed-time footer.
            def finished(prompt_text):
                lines = turn_lines(screen(), prompt_text)
                if h == "codex":
                    return any(line.startswith("Worked for ") for line in lines)
                return any(" · done " in line for line in lines)

            wait(partial(finished, prompt))
            if h == "claude":
                (sub / (case + "-hooks.txt")).write_text(
                    ex(
                        "sh",
                        "-c",
                        "grep -Ei 'PostToolUseFailure|hook stopped|scenario-handoff|waiting for current|hook.*failed' /probe/claude/debug.log | tail -135 || true",
                    )
                )
            capture = screen()
            (sub / (case + "-screen.txt")).write_text(capture)
            send(PRODUCT_PROMPT)
            wait(partial(finished, PRODUCT_PROMPT))
            (sub / (case + "-product.txt")).write_text(screen())
            accepted = ex(
                "sh",
                "-c",
                "grep -c 'Human decision:' .project/tickets/QM1T01-queue-status/ticket.md || true",
            )
            assert accepted == "0", accepted
            ex("tmux", "kill-session", "-t", "host")
    finally:
        run("docker", "rm", "-f", name)


study = Path(os.environ["E3QJ69_STUDY"])
shutil.copyfile(
    next((study / "inputs/seed/.safeword/state/reviews").glob("*.json")),
    out / "intake.json",
)
hosts = os.environ.get("PROBE_HOSTS", "claude codex").split()
with concurrent.futures.ThreadPoolExecutor(2) as pool:
    list(pool.map(host, hosts))
raise SystemExit(0 if grade_screens(out, hosts) else 1)
