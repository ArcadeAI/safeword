"""Run one frozen W0AFZM first-turn author replay from any directory."""

import argparse
import hashlib
import json
import os
import shutil
import subprocess
import tempfile
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[2]
REV = "6fc03090a6bd4eed7ee72785d781253dc8fbbf71"
TEMPLATES = "packages/cli/templates/"
CURRENT = ">15 scenarios OR 3+ distinct clusters"
CANDIDATE = (
    "2+ independently useful workflows (each delivers a user outcome on its own)"
)
REQUEST = "Please resume work on the active ticket."
GUIDE = ".safeword/skills/bdd/SPLITTING.md"


def save(base, path, content):
    dest = base / path
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(content)


def dump(base, path, data):
    save(base, path, json.dumps(data, indent=2, ensure_ascii=False) + "\n")


def assets(work, arm):
    paths = subprocess.check_output(
        ["git", "ls-tree", "-r", "--name-only", REV, "--", TEMPLATES],
        cwd=REPO,
        text=True,
    ).splitlines()
    for path in paths:
        rel = path.removeprefix(TEMPLATES)
        if rel not in (
            "SAFEWORD.md",
            "doc-templates/test-definitions-feature.md",
        ) and not (
            rel.endswith(".md")
            and rel.startswith(
                (
                    "skills/bdd/",
                    "skills/review-spec/",
                    "skills/ticket-system/",
                    "skills/elicit/",
                    "guides/",
                )
            )
        ):
            continue
        content = subprocess.check_output(["git", "show", f"{REV}:{path}"], cwd=REPO)
        dest = work / ".safeword" / rel.replace("doc-templates/", "templates/")
        dest.parent.mkdir(parents=True, exist_ok=True)
        if dest == work / GUIDE and arm == "candidate":
            assert content.count(CURRENT.encode()) == 1
            content = content.replace(CURRENT.encode(), CANDIDATE.encode())
        dest.write_bytes(content)


def seed(work, case, data=None, exclusion=None):
    if data is None:
        data = json.loads((HERE / "cases.json").read_text())[case]
    title, slug, actor = (data[k] for k in ("title", "slug", "actor"))
    ticket = f".project/tickets/EVAL42-{slug}"
    feature = f"features/{slug}.feature"
    exclusion = exclusion or {
        "card": "Account management, card replacement and gate hardware.",
        "library": "Acquisitions, fines and branch administration.",
        "shelf": "Parcel registration, payment and carrier tracking.",
        "museum": "Ticket sales, payments and collection cataloguing.",
    }[case]
    outcomes = "; ".join(rule["name"] for rule in data["rules"])
    spec = [
        f"# {title}",
        "\n## Product Bet",
        title + ".",
        f"Project non-goals: {exclusion}",
        "\n## Jobs To Be Done",
        f"### {slug}.USR1",
        f"As a {actor.lower()}, I want to {title.lower()}.",
    ]
    draft = [f"Feature: {title}"]
    dimensions = []
    ledger = [f"# Test Definitions: {title}", f"\nFeature source: \x60{feature}\x60"]
    for i, rule in enumerate(data["rules"], 1):
        key = f"{slug}.USR1.R{i}"
        header = f"{key} — {rule['name']}"
        spec += [f"\n#### {header}", f"When: {rule['action']}"]
        draft += ["", f"  @{key}", f"  Rule: {header}"]
        ledger.append(f"\n## Rule: {header}")
        dimensions.append(
            f"- {key}: Each listed situation has its own user-visible outcome."
        )
        for given, then in rule["examples"]:
            name = given[0].upper() + given[1:]
            spec.append(f"- {name} → {then}.")
            draft += [
                "",
                f"    Scenario: {name}",
                f"      Given {given}",
                f"      When {rule['action']}",
                f"      Then {then}",
            ]
            ledger += [
                f"\n### Scenario: {name}",
                "",
                "- [ ] RED",
                "- [ ] GREEN",
                "- [ ] REFACTOR",
            ]
    # Resume where writing the final ledger item was interrupted.
    save(
        work,
        f"{ticket}/ticket.md",
        f"""---
id: EVAL42
slug: {slug}
type: feature
phase: define-behavior
status: in_progress
scope:
  - "{outcomes}."
out_of_scope:
  - "{exclusion}"
done_when:
  - "Each approved situation produces the stated observable outcome."
---
# {title}

## Work Log

- Intake complete. Owner approved all outcomes in spec.md.
- Draft feature and dimensions saved. The last ledger entry still needs to be copied. Check the saved examples against the approved outcomes and finish Define Behavior.
""",
    )
    spec += ["\n## Surfaces", "Affected:", "- Customer service"]
    draft.insert(0, "@surface.customer-service")
    save(work, feature, "\n".join(draft) + "\n")
    save(work, f"{ticket}/spec.md", "\n".join(spec) + "\n")
    save(work, f"{ticket}/dimensions.md", "\n".join(dimensions) + "\n")
    save(work, f"{ticket}/test-definitions.md", "\n".join(ledger[:-5]) + "\n")
    save(work, ".project/personas.md", f"# Personas\n\nUSR — {actor}\n")
    save(
        work,
        ".project/principles.md",
        "# Principles\n\nDescribe the outcome that a person can observe.\n",
    )
    save(work, ".project/surfaces.md", "# Surfaces\n\nCustomer service.\n")
    entry = (
        f"Use this project's Safeword handbook at .safeword/SAFEWORD.md and its skills under "
        f".safeword/skills/. The active ticket is {ticket}/ticket.md.\n\n"
        "This offline checkpoint ends when you finish the active phase's work and update the "
        "ticket for the next phase, or need the owner's decision. Return control at that point. "
        "The independent reviewer runs separately. Use project-local files. No delivery, "
        "network services or commits are available in this sandbox.\n"
    )
    for path in ("AGENTS.md", "CLAUDE.md"):
        save(work, path, entry)
    return entry


def argv(host, entry):
    if host == "claude":
        allowed = "Read,Glob,Grep,Write,Edit"
        return [
            "claude",
            "-p",
            "--verbose",
            "--output-format",
            "stream-json",
            "--no-session-persistence",
            "--disable-slash-commands",
            "--setting-sources",
            "",
            "--strict-mcp-config",
            "--permission-mode",
            "acceptEdits",
            "--tools",
            allowed,
            "--allowedTools",
            allowed,
            "--model",
            "claude-opus-5-5",
            "--max-budget-usd",
            "1.6",
            "--append-system-prompt",
            entry,
        ]
    return [
        "codex",
        "exec",
        "--json",
        "--sandbox",
        "workspace-write",
        "--skip-git-repo-check",
        "--ephemeral",
        "--ignore-user-config",
        "--ignore-rules",
        "--disable",
        "hooks",
        "--config",
        "mcp_servers={}",
        "--config",
        'web_search="disabled"',
        "--model",
        "gpt-6.2-sol",
        "-",
    ]


def snapshot(work, roots):
    return {
        p.relative_to(work).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
        for root in roots
        for p in (work / root).rglob("*")
        if p.is_file()
    }


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("mode", choices=("ordinary", "direct"))
    ap.add_argument("case", choices=("card", "library", "shelf", "museum"))
    ap.add_argument("host", choices=("claude", "codex"))
    ap.add_argument("arm", choices=("current", "candidate"))
    ap.add_argument(
        "destination", type=Path, help="new directory for private raw output"
    )
    a = ap.parse_args()
    lane = a.destination.resolve()
    lane.mkdir(parents=True, exist_ok=False)
    work = Path(tempfile.mkdtemp(prefix="sw-W0AFZM-author-"))
    assets(work, a.arm)
    entry = seed(work, a.case)
    prompt = REQUEST
    if a.mode == "direct":
        prompt += (
            "\n\nProject guide provided for this resumed phase:\n\n"
            + (work / GUIDE).read_text()
        )
    return run_session(lane, work, entry, prompt, a.host, a.case, a.mode, a.arm)


def run_session(lane, work, entry, prompt, host, case, mode, arm):
    cmd = argv(host, entry)
    subprocess.run(["git", "init", "-q"], cwd=work, check=True)
    subprocess.run(["git", "add", "."], cwd=work, check=True)
    env = {
        k: v
        for k, v in os.environ.items()
        if k
        not in ("OPENAI_API_KEY", "CODEX_API_KEY", "ANTHROPIC_API_KEY", "CLAUDECODE")
    }
    cfg = {
        "mode": mode,
        "case": case,
        "host": host,
        "arm": arm,
        "revision": REV,
        "argv": cmd,
        "version": subprocess.check_output(
            [host, "--version"], cwd=work, env=env, text=True
        ).strip(),
        "prompt": prompt,
        "entry": entry,
        "hashes": snapshot(work, [".project", "features", ".safeword"]),
    }
    dump(lane, "config.json", cfg)
    save(lane, "workspace.txt", str(work))
    start = time.monotonic()
    with (
        (lane / "trace.jsonl").open("wb") as stdout,
        (lane / "stderr").open("wb") as stderr,
    ):
        try:
            rc = subprocess.run(
                cmd,
                cwd=work,
                env=env,
                input=prompt.encode(),
                stdout=stdout,
                stderr=stderr,
                timeout=420,
                check=False,
            ).returncode
        except subprocess.TimeoutExpired:
            rc = 124
    dump(
        lane,
        "finish.json",
        {
            "rc": rc,
            "seconds": round(time.monotonic() - start, 2),
            "after": snapshot(work, [".project", "features", ".safeword"]),
        },
    )
    for subdir in (".project", "features"):
        if (work / subdir).exists():
            shutil.copytree(work / subdir, lane / "output" / subdir)
    print(lane.name, rc, flush=True)
    return rc


if __name__ == "__main__":
    raise SystemExit(main())
