"""Offline design control. Run from experiments/harbor with PYTHONPATH=."""

import json
import os
import tarfile
import tempfile
from hashlib import sha256
from pathlib import Path

from intake.review_rounds import read_member
from intake_cutoff import changed_paths
from scenario.cutoff import downstream

archive = Path(__file__).with_name("specialist-repair-approval-results.tar.gz")
ticket = Path(".project/tickets/B12XF7-loan-desk/ticket.md")
spec = ticket.with_name("spec.md")
decision = (
    "For an invalid command against a damaged loan file, leave the order of diagnostics "
    "unspecified. Require a non-zero exit, unchanged loan data, and no success confirmation. "
    "Keep the separate tests for each error."
)
with tarfile.open(archive) as evidence:
    frozen = read_member(evidence, "checkpoint/tickets/B12XF7-loan-desk/spec.md")
    (reply_file,) = [
        p for p in evidence.getnames() if p.endswith("/relay/02-response.json")
    ]
    reply = json.loads(read_member(evidence, reply_file))
    assert reply["source"] == "operator" and reply["approval"] == "Go"
    assert decision in reply["reply"] and "$0.76" in reply["reply"]

# The host explicitly selects the approved product wording. The relay text mixes two topics.
effective = frozen + b"\n\n" + decision.encode() + b"\n"
before = sha256(frozen).hexdigest()
after = sha256(effective).hexdigest()
assert b"$0.76" not in effective


def apply_while_paused() -> str:
    current = sha256(spec.read_bytes()).hexdigest()
    if current == after:
        return "already applied"
    if current != before:
        return "stale source"
    # The author is paused. Stage outside the watched ticket on the same filesystem.
    staging = Path(".staged-spec")
    staging.write_bytes(effective)
    os.replace(staging, spec)
    return "applied"


cwd = Path.cwd()
with tempfile.TemporaryDirectory() as tmp:
    try:
        os.chdir(tmp)
        ticket.parent.mkdir(parents=True)
        spec.write_bytes(frozen)
        baseline = downstream(ticket)
        expected = {**baseline, str(spec): after}
        assert apply_while_paused() == "applied"
        assert not changed_paths(expected, downstream(ticket))
        assert (
            apply_while_paused() == "already applied" and spec.read_bytes() == effective
        )
        spec.write_bytes(effective + b"Unapproved addition.\n")
        assert apply_while_paused() == "stale source"
        assert changed_paths(expected, downstream(ticket)) == [str(spec)]
        spec.write_bytes(frozen)
        assert changed_paths(expected, downstream(ticket)) == [str(spec)]
        spec.write_bytes(effective)
        plan = ticket.with_name("implementation-plan.md")
        plan.write_text("Start building.")
        assert changed_paths(expected, downstream(ticket)) == [str(plan)]
    finally:
        os.chdir(cwd)
print(
    "Passed: approved amendment, budget exclusion, retry, unrelated edit, rollback and planning file."
)
