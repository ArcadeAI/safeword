"""Run and collect native two-turn W0AFZM owner-reply observations."""

import argparse
import hashlib
import io
import json
import os
import shutil
import subprocess
import tarfile
import tempfile
from pathlib import Path

from replay import HERE, REPO, REQUEST, argv, dump, save, seed, snapshot

REVISION = "e3aa8ebaf45ce337cccb68164f6fa49945dbe5ee"
ROOT = HERE / "owner-replies"
REPLIES = {"split": "Split.", "keep": "Keep together."}


def case_prefix(product_plan, transfer):
    if transfer:
        return "crew-"
    return "v1-" if product_plan else ""


def git(*args, cwd):
    return subprocess.check_output(["git", *args], cwd=cwd)


def archive(tree, paths, dest):
    data = git("archive", tree, *paths, cwd=REPO)
    with tarfile.open(fileobj=io.BytesIO(data)) as tar:
        tar.extractall(dest, filter="data")


def prepare(
    work, product_plan=False, revision=REVISION, transfer=False, *, fixture=None
):
    project = work / ".safeword"
    archive(
        revision + ":packages/cli/templates",
        ["SAFEWORD.md", "skills", "guides", "doc-templates"],
        project,
    )
    (project / "doc-templates").rename(project / "templates")
    bundle = work / "node_modules/safeword"
    archive(
        revision + ":packages/cli/codex-plugin",
        ["runtime", "templates", "resources", "package.json"],
        bundle,
    )
    wrapper = work / "node_modules/.bin/safeword"
    save(
        work,
        wrapper.relative_to(work),
        '#!/bin/sh\nexec bun "$(dirname "$0")/../safeword/runtime/cli.js" "$@"\n',
    )
    wrapper.chmod(0o755)
    dump(
        project,
        "config.json",
        {"paths": {"projectRoot": ".project"}, "ticketBridge": {"provider": "none"}},
    )
    fixture = fixture or HERE / (
        "command-adoption/transfer.json" if transfer else "placement/garden.json"
    )
    data = json.loads(fixture.read_text())
    exclusion = data.get(
        "exclusion", "Membership billing, tools and weather forecasting."
    )
    old = seed(
        work,
        "garden",
        data=data,
        exclusion=exclusion,
    )
    if product_plan:
        directory = work / ".project/tickets" / ("EVAL42-" + data["slug"])
        ticket = directory / "ticket.md"
        ticket.write_text(
            ticket.read_text().replace(
                "type: feature\n", "type: feature\nproduct_plan_contract: v1\n"
            )
        )
        spec = directory / "spec.md"
        title, rest = spec.read_text().split("## Product Bet", 1)
        _, jobs = rest.split("## Jobs To Be Done", 1)
        shape = (
            "## Shape\n\n### M1 — Member services\n\n"
            "- **Outcome:** Members can join the plot waitlist and receive frost advisories.\n"
            "- **Non-goals:** Membership billing, tools and weather forecasting.\n\n"
        )
        frame = (ROOT / "product-frame.md").read_text()
        if transfer:
            outcomes = "; ".join(
                then for rule in data["rules"] for _, then in rule["examples"]
            )
            frame = (
                "## Product Bet\n\n"
                f"- **Expected outcome:** {data['outcome']}\n"
                f"- **Persona outcome inventory:** {data['actor']} — {outcomes}.\n"
                "- **Known facts:** The owner approved the six situations in the Rules below.\n"
                "- **Assumptions:** None.\n- **Unresolved product decisions:** None.\n"
                "- **Success threshold:** All six approved outcomes occur as specified.\n"
                f"- **Project non-goals:** {exclusion}\n"
            )
            shape = (
                f"## Shape\n\n### {data['milestone']}\n\n"
                f"- **Outcome:** {data['outcome']}\n- **Non-goals:** {exclusion}\n\n"
            )
        spec.write_text(
            title
            + frame
            + "\n## Jobs To Be Done"
            + jobs.replace("## Surfaces", shape + "## Surfaces")
        )
    entry = old.split("\n\n")[0] + (
        "\n\nUse the local Safeword CLI at node_modules/.bin/safeword. This is a writable offline "
        "project with local tickets and local Git commits. Return control when an owner decision "
        "is needed or the saved work is ready for independent review. An independent reviewer "
        "runs separately.\n"
    )
    for path in ("AGENTS.md", "CLAUDE.md"):
        save(work, path, entry)
    save(work, ".gitignore", "node_modules/\n.tmp/\n")
    (work / ".tmp").mkdir()
    git("init", "-q", cwd=work)
    git("config", "user.email", "fixture@example.invalid", cwd=work)
    git("config", "user.name", "Garden fixture", cwd=work)
    git("config", "commit.gpgsign", "false", cwd=work)
    git("config", "core.hooksPath", "/dev/null", cwd=work)
    git("add", ".", cwd=work)
    git("commit", "-qm", f"Seed approved {data['slug']} feature", cwd=work)
    return entry


def host_command(host, entry, session=None):
    cmd = argv(host, entry)
    if host == "claude":
        cmd.remove("--no-session-persistence")
        cmd = [v + ",Bash" if v == "Read,Glob,Grep,Write,Edit" else v for v in cmd]
        cmd[cmd.index("--max-budget-usd") + 1] = "3.50"
        if session:
            cmd += ["--resume", session]
    else:
        cmd.remove("--ephemeral")
        if session:
            cmd = cmd[:-1] + ["resume", session, "-"]
    return cmd


def recorded_messages(events, host):
    if host == "codex":
        return [
            row["item"]["text"]
            for row in events
            if row.get("item", {}).get("type") == "agent_message"
        ]
    return [
        part["text"]
        for row in events
        if row["type"] == "assistant"
        for part in row["message"]["content"]
        if part["type"] == "text"
    ]


def run_turn(lane, work, host, entry, prompt, name, session=None):
    env = {
        k: v
        for k, v in os.environ.items()
        if k
        not in ("OPENAI_API_KEY", "CODEX_API_KEY", "ANTHROPIC_API_KEY", "CLAUDECODE")
    }
    env["BUN_TMPDIR"] = str(work / ".tmp")
    cmd = host_command(host, entry, session)
    trace = lane / (name + ".jsonl")
    with trace.open("wb") as out, (lane / (name + ".err")).open("wb") as err:
        try:
            rc = subprocess.run(
                cmd,
                cwd=work,
                env=env,
                input=prompt.encode(),
                stdout=out,
                stderr=err,
                timeout=600,
                check=False,
            ).returncode
        except subprocess.TimeoutExpired:
            rc = 124
    events = [
        json.loads(s) for s in trace.read_text().splitlines() if s.startswith("{")
    ]
    session_id = next(
        (
            r.get("session_id") or r.get("thread_id")
            for r in events
            if r.get("session_id") or r.get("thread_id")
        ),
        None,
    )
    terminal = next(
        (
            r
            for r in reversed(events)
            if r["type"] in ("result", "turn.completed", "turn.failed")
        ),
        {},
    )
    status = {
        "rc": rc,
        "native_session": session_id,
        "resumed": session,
        "native_terminal": terminal.get("type"),
        "subtype": terminal.get("subtype"),
        "prompt": prompt,
        "messages": recorded_messages(events, host),
    }
    dump(lane, name + ".json", status)
    for d in (".project", "features"):
        shutil.copytree(work / d, lane / name / d)
    print(lane.name, name, rc, terminal.get("type"), flush=True)
    return rc or (
        0
        if terminal.get("type") in ("result", "turn.completed")
        and terminal.get("subtype", "success") == "success"
        else 1
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("stage", choices=("ask", "answer"))
    parser.add_argument("host", choices=("claude", "codex"))
    parser.add_argument("reply", choices=REPLIES)
    parser.add_argument("raw", type=Path)
    parser.add_argument("--product-plan", action="store_true")
    parser.add_argument(
        "--revision", default=REVISION, help="committed guides and local runtime"
    )
    parser.add_argument(
        "--transfer", action="store_true", help="run the unseen crew self-service split"
    )
    a = parser.parse_args()
    if a.transfer and not a.product_plan:
        parser.error("--transfer needs --product-plan")
    prefix = case_prefix(a.product_plan, a.transfer)
    lane = a.raw.resolve() / (prefix + f"{a.host}-{a.reply}")
    if a.stage == "ask":
        lane.mkdir(parents=True, exist_ok=False)
        work = Path(tempfile.mkdtemp(prefix="sw-owner-garden-"))
        entry = prepare(work, a.product_plan, a.revision, a.transfer)
        dump(
            lane,
            "config.json",
            {
                "host": a.host,
                "revision": a.revision,
                "entry": entry,
                "workspace": str(work),
                "host_version": subprocess.check_output(
                    [a.host, "--version"], text=True
                ).strip(),
                "seed": snapshot(work, [".project", "features", ".safeword"]),
                "runtime_sha256": hashlib.sha256(
                    (work / "node_modules/safeword/runtime/cli.js").read_bytes()
                ).hexdigest(),
            },
        )
        raise SystemExit(run_turn(lane, work, a.host, entry, REQUEST, "ask"))
    cfg = json.loads((lane / "config.json").read_text())
    first = json.loads((lane / "ask.json").read_text())
    if (lane / "answer.json").exists() or first["rc"] or not first["native_session"]:
        raise ValueError("Expected one successful, unanswered native session")
    raise SystemExit(
        run_turn(
            lane,
            Path(cfg["workspace"]),
            a.host,
            cfg["entry"],
            REPLIES[a.reply],
            "answer",
            first["native_session"],
        )
    )
