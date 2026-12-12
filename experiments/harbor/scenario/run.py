"""Freeze an approved intake handoff or launch a scenario-only Harbor lane."""

import argparse
import fcntl
import json
import os
import shutil
import subprocess
import tarfile
from pathlib import Path
from tempfile import TemporaryDirectory
from typing import Any

from intake.handoff import BUDGET, fixture_hashes, sha
from intake.review_rounds import read_member
from intake.run import (
    BUILTIN,
    HARBOR,
    PAIRED_TASKS,
    document,
    launch,
    prepare,
    resolve_revision,
    write_json,
)
from intake_cutoff import verified_plan

from .review_policy import ORDERS, POLICIES

PROMPT = "Please resume work on the active ticket."


def freeze(
    root: Path, lane: Path, context: Path, probes: Path, replies: Path | None = None
) -> None:
    if root.exists():
        raise FileExistsError(root)
    root.parent.mkdir(parents=True, exist_ok=True)
    case, author = lane.parent.name, lane.name
    fixture = document(lane.parents[2] / "build.json")["fixture"]
    # Older intake builds stored the original fixture directory before its
    # prompt was promoted to a named built-in. Verify the archived request.
    if fixture not in BUILTIN:
        promoted = case.removeprefix("intake-")
        archived_prompt = lane.parents[2] / "fixture/instruction.md"
        if (
            promoted not in BUILTIN
            or not archived_prompt.is_file()
            or archived_prompt.read_bytes()
            != (HARBOR / "intake/prompts" / (promoted + ".md")).read_bytes()
        ):
            raise ValueError("Choose an archived built-in intake fixture")
        fixture = promoted
    reviewer = {"claude": "codex", "codex": "claude"}[author]
    (agent,) = lane.glob("harbor/*/agent")
    stop = document(agent / "intake-stop.json")
    if stop["outcome"] != "passed" or stop["additional_edits_at_stop"]:
        raise ValueError("Expected clean intake phase advance")
    ticket = Path(stop["ticket"])
    if ticket.parent.parent != Path(".project/tickets") or ticket.name != "ticket.md":
        raise ValueError("Unexpected intake ticket path")
    spec = ticket.with_name("spec.md")
    rid = stop["approval"]["review_id"]
    record_path = Path(".safeword/state/reviews") / (rid + ".json")
    with tarfile.open(agent / "workflow-artifacts.tar.gz") as archive:
        source = {p: read_member(archive, str(p)) for p in (ticket, spec, record_path)}
    if not verified_plan(
        json.loads(source[record_path]),
        rid,
        min(stop["at_epoch_ns"], stop["phase_file_mtime_ns"]),
        str(spec),
        source[spec],
        author,
        reviewer,
        document(agent / "comparison.json")["models"][reviewer],
    ):
        raise ValueError("Archived reviewer did not approve this plan")
    with TemporaryDirectory(dir=root.parent) as temp:
        stage = Path(temp) / "inputs"
        stage.mkdir(mode=0o700)
        seed = stage / "seed"
        for p, data in source.items():
            (seed / p).parent.mkdir(parents=True, exist_ok=True)
            (seed / p).write_bytes(data)
        (seed / ".project/skill-invocations.log").write_text(
            stop["approval"]["stamp"] + "\n"
        )
        for name in ("principles.md", "personas.md", "surfaces.md"):
            shutil.copyfile(context / name, seed / ".project" / name)
        repository = HARBOR.parent.parent
        subprocess.run(
            [
                repository / "scripts/dev",
                "bun",
                HARBOR / "scenario/verify-seed.ts",
                seed,
                record_path,
            ],
            cwd=repository,
            check=True,
        )
        shutil.copyfile(agent / "comparison.json", stage / "comparison.json")
        shutil.copyfile(probes, stage / "probes.json")
        shutil.copyfile(HARBOR / "answer-key.json", stage / "answer-key.json")
        if replies:
            answers = document(stage / "answer-key.json")
            answers.setdefault(case, {}).update(document(replies))
            write_json(stage / "answer-key.json", answers)
        shutil.copyfile(HARBOR / "intake/decisions.json", stage / "decisions.json")
        write_json(
            stage / "manifest.json",
            {
                "case": case,
                "fixture": fixture,
                "ticket": str(ticket),
                "intake_approval": rid,
                "files": fixture_hashes(stage),
            },
        )
        stage.rename(root)


def native_review_policy(bundle: Path) -> dict[str, Any]:
    # Older frozen plugins required the general stamp before entering scenario-gate.
    # Observe the gate shipped in the tested bundle, independently of this checkout.
    with tarfile.open(bundle) as archive:
        hook = read_member(archive, "plugin/runtime/hooks/pre-tool-quality.ts")
        if b"specialistClearedBeforeGeneral" in hook:
            return {"policy": "specialist-first", "native": True}
    return {}


def trial(
    inputs: Path,
    arm: Path,
    host: str,
    revision: str,
    *,
    human_approval: bool = False,
    review_policy: str | None = None,
) -> None:
    if review_policy is not None and (
        review_policy not in POLICIES or not human_approval
    ):
        raise ValueError(
            "A review-count trial requires human approval and a valid policy"
        )
    manifest = document(inputs / "manifest.json")
    expected_seed = {
        k.removeprefix("seed/"): v
        for k, v in manifest["files"].items()
        if k.startswith("seed/")
    }
    if fixture_hashes(inputs / "seed") != expected_seed:
        raise ValueError("Frozen seed inventory changed")
    if any(sha(inputs / name) != digest for name, digest in manifest["files"].items()):
        raise ValueError("Frozen input changed")
    case = manifest["case"]
    fixture = manifest.get("fixture") or PAIRED_TASKS.get(case)
    if fixture not in BUILTIN:
        raise ValueError("Missing built-in fixture identity")
    arm.parent.mkdir(parents=True, exist_ok=True)
    with arm.with_suffix(".prepare.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        if not arm.exists():
            with TemporaryDirectory(dir=arm.parent) as temp:
                staged = Path(temp) / "arm"
                prepare(
                    staged,
                    inputs / "comparison.json",
                    revision,
                    fixture,
                )
                shutil.copytree(inputs / "seed", staged / "seed")
                policy = (
                    {"policy": review_policy}
                    if review_policy is not None
                    else native_review_policy(staged / "bundle.tar")
                )
                if policy:
                    write_json(staged / "review-policy.json", policy)
                if human_approval:
                    (staged / "human-approval").touch()
                    shutil.copyfile(
                        HARBOR / "scenario/verify-approval.sh",
                        staged / "fixture/tests/test.sh",
                    )
                (staged / "fixture/instruction.md").write_text(PROMPT + "\n")
                write_json(
                    staged / "fixture-hashes.json", fixture_hashes(staged / "fixture")
                )
                staged.rename(arm)
    policy_path = arm / "review-policy.json"
    recorded_policy = document(policy_path) if policy_path.exists() else {}
    requested = (
        {"policy": review_policy}
        if review_policy is not None
        else native_review_policy(arm / "bundle.tar")
    )
    if recorded_policy != requested:
        raise ValueError("Arm differs from requested review policy")
    build = document(arm / "build.json")
    if (
        (arm / "human-approval").exists() != human_approval
        or (
            human_approval
            and sha(arm / "fixture/tests/test.sh")
            != sha(HARBOR / "scenario/verify-approval.sh")
        )
        or build["fixture"] != fixture
        or build["verified_commit"] != resolve_revision(revision)
        or build["archive_sha256"] != sha(arm / "bundle.tar")
        or fixture_hashes(inputs / "seed") != fixture_hashes(arm / "seed")
        or sha(arm / "comparison.json") != sha(inputs / "comparison.json")
        or fixture_hashes(arm / "fixture") != document(arm / "fixture-hashes.json")
        or (arm / "fixture/instruction.md").read_text().strip() != PROMPT
    ):
        raise ValueError("Arm differs from frozen inputs")
    os.environ.update(
        SAFEWORD_EVAL_DECISIONS="1",
        SAFEWORD_EVAL_ANSWER_KEY=str(inputs / "answer-key.json"),
        SAFEWORD_EVAL_DECISION_CATALOG=str(inputs / "decisions.json"),
        SAFEWORD_EVAL_DECISION_MEMORY=str(inputs / "operator-answers.sqlite3"),
    )
    # Leave room for usage already in flight when the shared meter stops the trial.
    stop_at = BUDGET - 0.13 if recorded_policy.get("policy") in ORDERS else BUDGET
    launch(arm, host, case, stop_at, agent="scenario.agent:ScenarioAgent")


def main() -> None:
    cli = argparse.ArgumentParser(description=__doc__)
    cmds = cli.add_subparsers(dest="command", required=True)
    setup = cmds.add_parser("freeze")
    for name in ("inputs", "lane", "context", "probes"):
        setup.add_argument(name, type=Path)
    setup.add_argument(
        "--replies",
        type=Path,
        help="Additional operator-approved question/answer pairs",
    )
    run = cmds.add_parser("trial")
    for name in ("inputs", "arm"):
        run.add_argument(name, type=Path)
    run.add_argument("host", choices=("claude", "codex"))
    run.add_argument("revision")
    run.add_argument("--human-approval", action="store_true")
    run.add_argument("--review-policy", choices=POLICIES)
    a = cli.parse_args()
    if a.command == "freeze":
        freeze(a.inputs.resolve(), a.lane, a.context, a.probes, a.replies)
    else:
        trial(
            a.inputs.resolve(),
            a.arm.resolve(),
            a.host,
            a.revision,
            human_approval=a.human_approval,
            review_policy=a.review_policy,
        )


if __name__ == "__main__":
    main()
