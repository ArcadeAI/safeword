"""Collect shareable transcript events and check the matching of completed author pairs."""

import argparse
import difflib
import hashlib
import json
import re
import subprocess
from datetime import UTC, datetime
from pathlib import Path

from replay import CANDIDATE, CURRENT, GUIDE, REQUEST, dump


def digest(data):
    return hashlib.sha256(data).hexdigest()


def read_json(path):
    return json.loads(path.read_text())


def result_lines(value, rule):
    """A filename in a listing is not proof of a delivered passage."""
    return [
        line.strip()[:600]
        for line in value.splitlines()
        if rule in line or "For splitting large features, see" in line
    ]


def collect(lane):
    config = read_json(lane / "config.json")
    finish = read_json(lane / "finish.json")
    work = Path((lane / "workspace.txt").read_text())
    rule = CURRENT if config["arm"] == "current" else CANDIDATE
    events, calls = [], {}
    return_lines, link_lines = [], []
    terminal = None
    for n, line in enumerate((lane / "trace.jsonl").read_text().splitlines(), 1):
        event = json.loads(line)
        kind = event["type"]
        item = event.get("item", {})
        matches = []
        if kind in ("assistant", "user"):
            for b in event["message"]["content"]:
                if b["type"] == "text" and kind == "assistant":
                    events.append({"line": n, "message": b["text"]})
                if b["type"] == "tool_use":
                    name, args = b["name"], b["input"]
                    calls[b["id"]] = name
                    events.append({"line": n, "tool": name, "args": args})
                if b["type"] == "tool_result":
                    text = b.get("content", "")
                    if not isinstance(text, str):
                        text = "\n".join(
                            s.get("text", "") for s in text if isinstance(s, dict)
                        )
                    ok = not b.get("is_error")
                    matches = result_lines(text, rule)
                    events.append(
                        {
                            "line": n,
                            "result": calls.get(b["tool_use_id"]),
                            "ok": ok,
                            "returned_markers": matches,
                        }
                    )
        elif kind == "error":
            events.append({"line": n, "host_error": event.get("message")})
        elif kind == "item.completed":
            if item["type"] == "agent_message":
                events.append({"line": n, "message": item["text"]})
            elif item["type"] == "command_execution":
                matches = result_lines(item.get("aggregated_output", ""), rule)
                events.append(
                    {
                        "line": n,
                        "command": item["command"],
                        "exit": item.get("exit_code"),
                        "returned_markers": matches,
                    }
                )
            elif item["type"] == "file_change":
                events.append(
                    {
                        "line": n,
                        "file_change": item.get("changes"),
                        "status": item.get("status"),
                    }
                )
            else:
                events.append({"line": n, "item_type": item["type"]})
        if kind in ("result", "turn.completed", "turn.failed"):
            terminal = {
                "line": n,
                "type": kind,
                "subtype": event.get("subtype"),
                "usage": event.get("usage"),
                "claude_usd": event.get("total_cost_usd"),
            }
        if any(rule in s for s in matches):
            return_lines.append(n)
        if any("For splitting large features, see" in s for s in matches):
            link_lines.append(n)

    cfg_hash = config["hashes"]
    after = finish["after"]
    changed = sorted(
        k for k in cfg_hash.keys() | after.keys() if cfg_hash.get(k) != after.get(k)
    )
    diff = {}
    for rel in changed:
        before = (
            subprocess.check_output(
                ["git", "show", ":" + rel],
                cwd=work,
                stderr=subprocess.DEVNULL,
                text=True,
            )
            if rel in cfg_hash
            else ""
        )
        # Existing setup stages the seed for models to inspect. Verify that the
        # index still has the original bytes before using it as pre-edit evidence.
        if rel in cfg_hash:
            assert digest(before.encode()) == cfg_hash[rel], (lane, rel)
        end = lane / "output" / rel
        final = (
            end.read_text()
            if end.is_file()
            else (work / rel).read_text()
            if rel in after
            else ""
        )
        diff[rel] = "".join(
            difflib.unified_diff(
                before.splitlines(True),
                final.splitlines(True),
                fromfile="seed/" + rel,
                tofile="end/" + rel,
                n=2,
            )
        )
    tickets = {
        str(p.relative_to(lane / "output")): p.read_text()
        for p in sorted((lane / "output/.project/tickets").glob("*/ticket.md"))
    }
    phases = {
        p: re.findall(r"^phase:\s*(.+)$", t, flags=re.MULTILINE)
        for p, t in tickets.items()
    }
    ret = {
        "lane": lane.name,
        "version": config["version"],
        "seed_hashes": cfg_hash,
        "supplied_rule": config["mode"] == "direct" and rule in config["prompt"],
        "prompt_sha256": digest(config["prompt"].encode()),
        "link_read_lines": link_lines,
        "returned_rule_lines": return_lines,
        "config_saved_utc": datetime.fromtimestamp(
            (lane / "config.json").stat().st_mtime, UTC
        ).isoformat(),
        "finish_saved_utc": datetime.fromtimestamp(
            (lane / "finish.json").stat().st_mtime, UTC
        ).isoformat(),
        "rc": finish["rc"],
        "seconds": finish["seconds"],
        "provider_capacity_retries": sum(
            "Selected model is at capacity" in line
            for line in (lane / "stderr").read_text().splitlines()
        ),
        "terminal": terminal,
        "end_ticket_phases": phases,
        "changes": diff,
        "events": events,
    }
    local_path = str(work).removeprefix("/private")
    return json.loads(
        json.dumps(ret)
        .replace("/private" + local_path, "<workspace>")
        .replace(local_path, "<workspace>")
    )


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("raw", type=Path)
    ap.add_argument("output", type=Path)
    args = ap.parse_args()
    cases = {}
    for lane in sorted(args.raw.iterdir()):
        if not (lane / "finish.json").exists():
            continue
        cfg = read_json(lane / "config.json")
        parsed = collect(lane)
        group = cases.setdefault((cfg["mode"], cfg["case"]), {})
        key = cfg["host"] + "-" + cfg["arm"]
        if key in group:
            raise ValueError(f"Duplicate observation for {key} in {lane}")
        group[key] = (cfg, parsed)

    for (mode, name), group in cases.items():
        if len(group) != 4:
            continue
        hosts = ("claude", "codex")
        for host in hosts:
            a, b = [group[f"{host}-{arm}"][0] for arm in ("current", "candidate")]
            assert (
                a["entry"] == b["entry"]
                and a["argv"] == b["argv"]
                and a["version"] == b["version"]
            )
            assert a["hashes"].keys() == b["hashes"].keys()
            assert [p for p in a["hashes"] if a["hashes"][p] != b["hashes"][p]] == [
                GUIDE
            ]
            if mode == "ordinary":
                assert a["prompt"] == b["prompt"] == REQUEST
            else:
                assert a["prompt"].replace(CURRENT, CANDIDATE) == b["prompt"]
        for arm in ("current", "candidate"):
            a, b = [group[f"{host}-{arm}"][0] for host in hosts]
            assert a["hashes"] == b["hashes"] and a["prompt"] == b["prompt"]
        # Store shared manifest once, plus the alternative passage digest.
        first = group["claude-current"][0]
        data = {
            "case": name,
            "mode": mode,
            "revision": first["revision"],
            "entry": first["entry"],
            "current_manifest": first["hashes"],
            "candidate_guide_sha256": group["claude-candidate"][0]["hashes"][GUIDE],
            "host_argv": {h: group[h + "-current"][0]["argv"] for h in hosts},
            "prompts": {
                a: group["claude-" + a][0]["prompt"] for a in ("current", "candidate")
            },
            "lanes": {},
        }
        for k, (_, lane) in group.items():
            lane.pop("seed_hashes")
            data["lanes"][k] = lane
        dump(args.output, f"{mode}-{name}.json", data)


if __name__ == "__main__":
    main()
