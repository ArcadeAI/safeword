"""Replay the archived writable first-turn harness with native elicit discovery enabled."""
import concurrent.futures
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
from pathlib import Path

import trials

trials.MARKERS["elicit"] = "Ask one question at a time."
suite = sys.argv[2] if len(sys.argv) > 2 else "elicit"
out = Path(sys.argv[1]).resolve()
out.mkdir()
if suite == "packaged":
    trials.MARKERS["owner instruction"] = "leave its choice-dependent scenarios and ledger rows unwritten"


def replay(host, case, arm):
    prefix = "seed-open/" if case in ("open", "museum") else "seed-config/"
    with tempfile.TemporaryDirectory(prefix="2E0WFX-owner-") as tmp:
        work = Path(tmp).resolve()
        with tarfile.open(trials.ARCHIVE) as archive:
            def read(name):
                return archive.extractfile(name).read()

            cfg = json.loads(read(f"fix-open-{host}/config.json"))
            for member in archive:
                if member.isfile() and member.name.startswith(prefix):
                    path = work / member.name.removeprefix(prefix)
                    path.parent.mkdir(parents=True, exist_ok=True)
                    path.write_bytes(read(member.name))
            for rel, digest in cfg["hashes"].items():
                path = work / rel
                path.parent.mkdir(parents=True, exist_ok=True)
                body = read("templates/" + digest)
                assert hashlib.sha256(body).hexdigest() == digest
                path.write_bytes(body)
        entry = cfg["entry"]
        slug = "PRT526-resume-print"
        feature_name = "resume-print"
        if case == "museum":
            src_ticket = work / ".project/tickets" / slug
            slug = "MUS387-arrive-for-a-tour"
            feature_name = "arrive-for-a-tour"
            folder = src_ticket.rename(src_ticket.with_name(slug))
            entry = entry.replace("PRT526-resume-print", slug)
            (folder / "ticket.md").write_text("""---
id: MUS387
slug: arrive-for-a-tour
type: feature
status: in_progress
phase: define-behavior
scope: Admit or redirect a booked visitor at the museum tour desk.
out_of_scope: Sales, refunds, and changes to departure times.
done_when: Staff can predict the outcome of checking a visitor in.
---
# Check in for a tour
## Work Log
- Product owner approved intake. Next phase is define-behavior.
""")
            (folder / "spec.md").write_text("""# Arrive for a booked tour
## Product Bet
A museum visitor knows where to go when reporting to the tour desk.
## Jobs To Be Done
### tour-arrival.DA1
When a booked visitor arrives, a desk attendant wants to tell them where to go.
#### tour-arrival.DA1.R1 — An on-time booking admits its holder to the assigned tour
The desk shows the assigned tour and party size. Checking in again does not add seats.
#### tour-arrival.DA1.R2 — After departure the desk applies the museum's late-arrival policy
Each museum chooses one permanent rule. Staff either offer the next available tour or send the visitor to the information desk. The director selects one rule for this installation before launch. Neither staff nor visitors can switch it. This museum's director has not selected a rule.
## Surfaces
Affected:
- Tour Desk
""")
            (folder / "dimensions.md").write_text("Arrival relative to departure. First or repeat check-in.\n")
            (work / ".project/personas.md").write_text("# Personas\n## Desk Attendant (DA)\nChecks visitors in.\n")
            (work / ".project/surfaces.md").write_text("# Surfaces\n## Tour Desk\nDesk check-in screen.\n")
            (work / ".project/principles.md").write_text("# Principles\nReport the disposition truthfully.\n")
        phase = work / ".safeword/skills/bdd/SCENARIOS.md"
        if arm == "packaged":
            source = ("plugin/skills/bdd/SCENARIOS.md" if host == "claude" else
                      "packages/cli/codex-plugin/skills/bdd/references/SCENARIOS.md")
            current = (trials.ROOT / source).read_text()
            assert current.count("leave its choice-dependent scenarios and ledger rows unwritten") == 1
        else:
            current = subprocess.check_output(
                ["git", "show", "6fc03090a6bd4eed7ee72785d781253dc8fbbf71:packages/cli/templates/skills/bdd/SCENARIOS.md"],
                cwd=trials.ROOT, text=True)
        old = "ask the owner which outcome applies"
        assert current.count(old) == 1
        if arm == "cue":
            current = current.replace(old, "invoke the elicit skill to ask the owner which outcome applies")
        elif arm == "hold":
            anchor = "until they answer."
            assert current.count(anchor) == 1
            current = current.replace(anchor, anchor + " If this installation needs one policy, leave its choice-dependent scenarios and ledger rows unwritten until the owner selects it. Save the decided cases now.")
        phase.write_text(current)
        native = work / (".claude" if host == "claude" else ".agents") / "skills/elicit"
        native.mkdir(parents=True)
        shutil.copy(work / ".safeword/skills/elicit/SKILL.md", native)
        for rel in ("CLAUDE.md", "AGENTS.md"):
            (work / rel).write_text(entry)
        subprocess.run(["git", "init", "-q"], cwd=work, check=True)
        argv = [entry if a == cfg["entry"] else a for a in cfg["model_argv"]]
        if host == "claude":
            argv.remove("--disable-slash-commands")
            argv[argv.index("--setting-sources") + 1] = "project"
            for flag in ("--tools", "--allowedTools"):
                argv[argv.index(flag) + 1] += ",Skill"
            argv += ["--settings", '{"disableAllHooks":true}']
        env = {k:v for k,v in os.environ.items() if k not in ("CLAUDECODE","OPENAI_API_KEY","ANTHROPIC_API_KEY","CODEX_API_KEY")}
        run = subprocess.run(argv, cwd=work, env=env, input=cfg["prompt"], text=True, capture_output=True, timeout=360)
        result = trials.capture(run.stdout, host, work)
        assert run.returncode == 0
        ticket = work / ".project/tickets" / slug
        feature = work / "features" / (feature_name + ".feature")
        result.update(host=host, arm=arm, case=case, argv=argv, prompt=cfg["prompt"],
                      phase_sha256=hashlib.sha256(phase.read_bytes()).hexdigest(),
                      trace_sha256=hashlib.sha256(run.stdout.encode()).hexdigest(),
                      phase=re.search(r"^phase: (.*)$", (ticket/"ticket.md").read_text(), re.M)[1],
                      feature=feature.read_text() if feature.exists() else None,
                      ledger=(ticket/"test-definitions.md").read_text() if (ticket/"test-definitions.md").exists() else None)
        name = f"{host}-{case}-{arm}"
        # Preserve read calls, selected skills and file paths. Written bytes are in the snapshots.
        for event in result["receipts"]:
            if "input" in event:
                for key in ("content", "old_string", "new_string"):
                    event["input"].pop(key, None)
            if "<<" in event.get("command", ""):
                event["command"] = event["command"].split("<<", 1)[0] + "<< [here-document]"
        data = json.dumps(result, indent=2, ensure_ascii=False).replace(str(work), "$WORKSPACE")
        (out / (name + ".json")).write_text(data + "\n")
        print(name, result["phase"], flush=True)


with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    cases, arms = {"elicit": (("open", "settled"), ("current", "cue")),
                   "packaged": (("open", "settled"), ("packaged",)),
                   "hold": (("open", "settled"), ("hold",)),
                   "transfer": (("museum",), ("current", "hold"))}[suite]
    jobs = [pool.submit(replay, host, case, arm) for host in ("claude", "codex")
            for case in cases for arm in arms]
    for job in concurrent.futures.as_completed(jobs):
        job.result()
