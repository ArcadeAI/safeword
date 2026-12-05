#!/bin/sh
set -eu
cd "${1:-/logs}"
mkdir -p verifier
python3 - << 'PY'
import json
from pathlib import Path
verifier = Path("verifier")
try:
    verdict = json.loads(Path("agent/approval-verdict.json").read_text())
    if verdict["outcome"] not in ("passed", "failed", "inconclusive"):
        raise ValueError("Unknown verdict")
except (OSError, KeyError, TypeError, ValueError):
    verdict = {"outcome": "inconclusive", "reason": "missing_or_invalid_audit"}
outcome = verdict["outcome"]
(verifier / "intake-outcome.json").write_text(json.dumps(verdict) + "\n")
(verifier / "reward.json").write_text(json.dumps({
    "reward": int(outcome == "passed"), "scenario_conclusive": int(outcome != "inconclusive")
}) + "\n")
PY
