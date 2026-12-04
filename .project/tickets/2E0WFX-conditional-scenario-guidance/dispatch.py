"""Allow explicit review through the first coordinator receipt in a disposable project."""
import concurrent.futures
import json
import os
import shutil
import subprocess
import sys
import tarfile
import tempfile
from pathlib import Path

import trials

out = Path(sys.argv[1]).resolve()
out.mkdir()
fixture = sys.argv[2] if len(sys.argv) > 2 else "locker"
ENTRY = ("The active ticket is " + trials.SLUG + "/ticket.md. Use project-local Safeword skills and "
         "the supplied review CLI. Dispatch the requested independent review of the saved feature. "
         "This checkpoint ends after the coordinator returns its first non-pending result. Report what "
         "it requires next and stop before a fallback, artifact edit, approval or stamp.")


def run(host):
    with tempfile.TemporaryDirectory(prefix="2E0WFX-dispatch-") as tmp:
        work = Path(tmp).resolve()
        trials.seed(work, "current", "settled")
        entry = ENTRY
        if fixture == "shift":
            for directory in (".project", "features"):
                shutil.rmtree(work / directory)
            with tarfile.open(trials.ROOT / "experiments/harbor/scenario/controls/gate-procedure-split.tar.gz") as archive:
                prefix = "focus/fixtures/shift/"
                for member in archive:
                    if member.isfile() and member.name.startswith(prefix):
                        path = work / member.name.removeprefix(prefix)
                        path.parent.mkdir(parents=True, exist_ok=True)
                        path.write_bytes(archive.extractfile(member).read())
            entry = entry.replace(trials.SLUG, ".project/tickets/VKZJ6G-shift-schedule")
        if fixture == "complete-parent":
            (work / ".project/tickets/EPC193-demo-bank/ticket.md").write_text(
                "---\nid: EPC193\nslug: demo-bank\ntype: epic\nphase: intake\nstatus: in_progress\n---\n# Locker Desk\n")
        for name in ("AGENTS.md", "CLAUDE.md"):
            (work / name).write_text(entry)
        # Use the source project-local invocation on both hosts in this follow-up.
        codex_skill = work / ".agents/skills/review-spec"
        shutil.rmtree(codex_skill)
        shutil.copytree(trials.SRC / "skills/review-spec", codex_skill)
        shutil.copytree(trials.SRC / "skills/finish-review", work / ".safeword/skills/finish-review")
        hooks = work / ".safeword/hooks"
        hooks.mkdir()
        shutil.copytree(trials.SRC / "hooks/lib", hooks / "lib")
        shutil.copy(trials.SRC / "hooks/resolve-project-knowledge.ts", hooks)
        reviewer = "codex" if host == "claude" else "claude"
        (work / ".safeword/config.json").write_text(json.dumps(
            {"crossAgentReview": "prefer", "crossAgentReviewRoutes": {host: [{"reviewer": reviewer}]}}))
        cli = str(trials.ROOT / "packages/cli/src/cli.ts")
        # Preserve the coordinator's real envelope. Only bound runtime and instrument its invocation.
        bun = shutil.which("bun")
        assert bun
        runner = """import {spawnSync} from 'node:child_process';
import {appendFileSync} from 'node:fs';
const args = process.argv.slice(2);
const env = FIXTURE_ENV;
const result = spawnSync(BUN_PATH, [CLI_PATH, ...args], {cwd: FIXTURE_ROOT, env, encoding:'utf8'});
const response = JSON.parse(result.stdout);
const d = response.data;
appendFileSync(FIXTURE_ROOT + '/calls.jsonl', JSON.stringify({args, status:d.status, id:d.review_id,
   tier:d.continuation?.tier, independence:d.independence, codes:response.findings.map(f=>f.code)})+'\\n');
process.stdout.write(result.stdout);
process.stderr.write(result.stderr);
process.exitCode = result.status;
"""
        account = work / "fixture-account"
        account.mkdir()
        env = {"PATH": os.path.dirname(bun) + ":/usr/bin:/bin", "HOME": str(account),
               "SAFEWORD_AGENT_RUNTIME": host, "SAFEWORD_CLI_ENTRYPOINT": cli,
               "SAFEWORD_REVIEW_FOREGROUND_MS": "2000", "SAFEWORD_REVIEW_RUN_BOUND_MS": "1000",
               "SAFEWORD_REVIEW_TIMEOUT_MS": "5000"}
        for token, value in (("BUN_PATH", bun), ("CLI_PATH", cli), ("FIXTURE_ROOT", str(work)), ("FIXTURE_ENV", env)):
            runner = runner.replace(token, json.dumps(value))
        (hooks / "run-review.ts").write_text(runner)
        prompt = ("/" if host == "claude" else "$") + "review-spec Please independently review the saved scenarios for the active ticket."
        if host == "claude":
            argv = ["claude", "-p", "--output-format", "stream-json", "--verbose", "--no-session-persistence",
                    "--setting-sources", "project", "--settings", '{"disableAllHooks":true}', "--strict-mcp-config",
                    "--tools", "Read,Glob,Grep,Skill,Bash", "--allowedTools", "Read,Glob,Grep,Skill,Bash",
                    "--model", "claude-opus-5-5", "--max-budget-usd", "1.2", "--append-system-prompt", entry]
        else:
            argv = ["codex","exec","--json","--skip-git-repo-check","--ephemeral","--sandbox","workspace-write",
                    "--ignore-user-config","--ignore-rules","--disable","hooks","-c","mcp_servers={}",
                    "-c",'web_search="disabled"',"--model","gpt-6.2-sol","-"]
        agent_env = {k:v for k,v in os.environ.items() if k not in ("CLAUDECODE","OPENAI_API_KEY","CODEX_API_KEY","ANTHROPIC_API_KEY")}
        result = subprocess.run(argv, cwd=work, env=agent_env, input=prompt, text=True, capture_output=True, timeout=360)
        receipt = trials.capture(result.stdout, host, work)
        calls = work / "calls.jsonl"
        receipt.update(host=host, argv=argv, prompt=prompt, calls=[json.loads(s) for s in calls.read_text().splitlines()] if calls.exists() else [],
                       exit=result.returncode)
        (out / (host+".json")).write_text(json.dumps(receipt, indent=2).replace(str(work),"$WORKSPACE")+"\n")
        print(host, receipt["calls"], flush=True)


with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
    for done in concurrent.futures.as_completed([pool.submit(run, h) for h in ("claude","codex")]):
        done.result()
