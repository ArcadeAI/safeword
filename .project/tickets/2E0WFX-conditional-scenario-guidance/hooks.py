"""Run through scripts/dev python3 so each hook and its children inherit pinned Bun."""
import json
import os
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
HOOKS = ROOT / "packages/cli/templates/hooks"
SPEC = """# Spec

## Jobs To Be Done

### feat.PO1 — title

**Persona:** Platform Operator (PO)

> When I do x, I want y, so I can z.

#### feat.PO1.AC1 — a capability

The capability.
"""
TICKET = """---
id: ABC123
type: feature
phase: define-behavior
status: in_progress
scope: does a thing
out_of_scope: another thing
done_when: the thing works
---
"""
receipts = []


def run_host(host, root, packaged):
    project = root / ".project"
    ticket = project / "tickets/ABC123-fixture"
    ticket.mkdir(parents=True)
    (root / ".safeword").mkdir()
    (root / ".safeword/enrolled").touch()
    (ticket / "ticket.md").write_text(TICKET)
    (ticket / "spec.md").write_text(SPEC)
    (ticket / "dimensions.md").write_text("skip: one obvious dimension")
    (project / "personas.md").write_text("# Personas\n\n## Platform Operator (PO)\n\n**Role:** Owns infra.\n")
    for args in (["init", "-q"], ["-c", "user.name=Fixture", "-c", "user.email=test@example.invalid",
                                  "-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null",
                                  "commit", "--allow-empty", "-qm", "Fixture"]):
        subprocess.run(["git", *args], cwd=root, check=True)

    def check(event, label, path, expected):
        add = event == "pre"
        text = "# Test definitions" if add else "# edit"
        if host == "claude":
            tool, params = ("Write" if add else "Edit"), {"file_path": str(path)}
            params.update({"content": text} if add else {"old_string": "# prior", "new_string": text})
            hook = HOOKS / f"{event}-tool-quality.ts"
        else:
            change = f"Add File: {path}\n+{text}" if add else f"Update File: {path}\n@@\n-# prior\n+{text}"
            tool, params = "apply_patch", {"command": f"*** Begin Patch\n*** {change}\n*** End Patch"}
            hook = HOOKS / "codex" / f"{event}-tool-quality.ts"
        payload = {"cwd": str(root), "session_id": f"2E0WFX-{host}", "tool_name": tool, "tool_input": params}
        env = {**os.environ, "CLAUDE_PROJECT_DIR": str(root), "SAFEWORD_AGENT_RUNTIME": host,
               "TMPDIR": str(root)}
        argv = ["bun", str(hook)]
        if packaged:
            plugin = ROOT / ("plugin" if host == "claude" else "packages/cli/codex-plugin")
            env.update(CLAUDE_PLUGIN_ROOT=str(plugin), CLAUDE_PLUGIN_DATA=str(root / "claude-data"),
                       CLAUDE_CONFIG_DIR=str(root / "claude-config"), CODEX_HOME=str(root / "codex-config"))
            if host == "claude":
                argv = ["bun", "--no-env-file", "--cwd", str(plugin), str(plugin / "runtime/dispatch.js"),
                        "PreToolUse" if add else "PostToolUse", "--", "bun",
                        str(plugin / "runtime/hooks" / f"{event}-tool-quality.ts")]
            else:
                argv = ["bun", "--no-env-file", "--cwd", str(plugin), str(plugin / "runtime/cli.js"),
                        "hook", "codex", f"{event}-tool-use", "--plugin-hook"]
        response = subprocess.run(argv, cwd=root, env=env, text=True,
                                  input=json.dumps(payload), capture_output=True, check=True)
        output = json.loads((response.stdout or "{}").replace(str(root), "$WORKSPACE")).get("hookSpecificOutput", {})
        receipts.append({"host": host, "packaged": packaged, "case": label, "path": str(path.relative_to(root)),
                         "event": event, "tool": tool, "output": output, "stderr": response.stderr})
        actual = (output.get("permissionDecision") == "deny" and "/self-review" in output.get("permissionDecisionReason", "")
                  if event == "pre" else "Phase: define-behavior." in output.get("additionalContext", ""))
        assert actual == expected and (event == "post" or expected or not output), receipts[-1]

    ledger = ticket / "test-definitions.md"
    for enabled, stamp, blocked in [(True, "missing", True), (True, "current", False),
                                     (True, "stale", True), (False, "missing", False)]:
        (root / ".safeword/config.json").write_text(json.dumps({"reviewGate": enabled}))
        (project / "skill-invocations.log").write_text("")
        if stamp in ("current", "stale"):
            (ticket / "spec.md").write_text(SPEC if stamp == "current" else "old spec")
            helper = (["bun", str(HOOKS / "write-review-stamp.ts"), "spec"] if not packaged else
                      ["bun", str(ROOT / "plugin/runtime/hooks/write-review-stamp.ts"), "spec"] if host == "claude" else
                      ["bun", str(ROOT / "packages/cli/codex-plugin/runtime/cli.js"), "project", "runtime",
                       "write-review-stamp", "--", "spec"])
            stamp_result = subprocess.run(helper, cwd=root, env={**os.environ, "CLAUDE_PROJECT_DIR": str(root),
                                          "SAFEWORD_AGENT_RUNTIME": host,
                                          ("CLAUDE_SESSION_ID" if host == "claude" else "CODEX_THREAD_ID"): f"2E0WFX-{host}"},
                                          text=True, capture_output=True)
            assert stamp_result.returncode == 0 and "✓" in stamp_result.stdout, stamp_result
            (ticket / "spec.md").write_text(SPEC)
        check("pre", f"gate={enabled}, stamp={stamp}", ledger, blocked)

    for label, path, reminder in [("feature", root / "features/example.feature", False),
                                  ("ledger", ledger, False), ("unrelated", root / "notes.md", False),
                                  ("ticket in define-behavior", ticket / "ticket.md", True),
                                  ("same phase again", ticket / "ticket.md", False)]:
        path.parent.mkdir(parents=True, exist_ok=True)
        if path.suffix == ".feature":
            path.write_text("Feature: Claim a locker\n  Scenario: Claim succeeds\n    Given a free locker\n    When it is claimed\n    Then it is occupied\n")
        with path.open("a") as target:
            target.write("\n# edit\n")
        check("post", label, path, reminder)


for host in ("claude", "codex"):
    for packaged in (False, True):
        with tempfile.TemporaryDirectory(prefix="2E0WFX-") as directory:
            run_host(host, Path(directory).resolve(), packaged)
print(json.dumps(receipts, indent=2))
