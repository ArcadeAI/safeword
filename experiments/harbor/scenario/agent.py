"""Use the intake accounts, plugin setup, relay, meters and evidence collector."""

import asyncio
import shlex
import tarfile
import time
from collections.abc import Iterator
from pathlib import Path
from tempfile import TemporaryDirectory

from harbor.environments.base import BaseEnvironment
from harbor.models.agent.context import AgentContext
from intake.agent import BASE, CODEX_HOME, HARBOR, LOG, IntakeAgent
from intake.run import document, write_json

from .amendment import (
    amended_bytes,
    atomic_json,
    digest,
    effective_spec,
    product_decision,
)
from .approval_order import amended_reviews_cleared
from .protocol import verdict
from .relay import route
from .review_policy import ORDERS, gates, routing_instruction


def workspace_seed_files(seed: Path) -> Iterator[Path]:
    # The frozen intake receipt stays available to the host-side verifier. Its
    # signing key and workspace identity belong to the original intake lane.
    reviews = Path(".safeword/state/reviews")
    for path in sorted(seed.rglob("*")):
        relative = path.relative_to(seed)
        if path.is_file() and not relative.is_relative_to(reviews):
            yield relative


class ScenarioAgent(IntakeAgent):
    async def route(
        self, directory: Path, step: int, message: str
    ) -> tuple[str, str | None]:
        if not (self.bundle / "human-approval").exists():
            return await route(directory, step, message)
        # A lost acknowledgment may leave a host receipt before the workspace
        # has its copy. Re-deliver the same transition without reclassifying it.
        recorded = directory / f"{step:02d}-amendment.json"
        if recorded.exists():
            if (directory / f"{step:02d}-request.md").read_text() != message:
                raise ValueError("Cannot replay an amendment for a different request")
            if any(
                int(p.name.split("-")[0]) > step
                for p in directory.glob("*-amendment.json")
            ):
                raise ValueError("A newer amendment supersedes this turn")
            plan, _ = effective_spec(self.bundle / "seed", directory, before_step=step)
            choice = product_decision(directory, step)
            if not choice:
                raise ValueError("Missing operator decision for amendment replay")
            snapshot = document(directory / f"{step:02d}-checkpoint.json")
            await self.prepare_amendment(
                directory, step, snapshot["ticket"], plan, choice
            )
            return "reply", document(directory / f"{step:02d}-response.json")["reply"]
        checkpoint = directory / f"{step:02d}-checkpoint.json"
        await self.environment.download_file(
            f"{LOG}/scenario-checkpoint.json", checkpoint
        )
        snapshot = document(checkpoint)
        seed = self.bundle / "seed"
        plan, excluded = effective_spec(seed, directory, before_step=step)
        (spec,) = (seed / ".project/tickets").glob("*/spec.md")
        if snapshot["ticket"] != str(spec.relative_to(seed).with_name("ticket.md")):
            raise ValueError("Checkpoint belongs to another ticket")
        cleared = bool(snapshot["approval"]) and not snapshot["changed"]
        order = self.env.get("SCENARIO_REVIEW_ORDER")
        if cleared and plan != spec.read_bytes():
            records = snapshot.get("amended_contract_reviews", {})
            current = {k: v for k, v in records.items() if k not in excluded}
            setting = self.bundle / "review-policy.json"
            policy = order or (
                document(setting)["policy"] if setting.exists() else None
            )
            cleared = amended_reviews_cleared(
                snapshot, current, self.host, policy, plan
            )
        elif order and cleared:
            ids = snapshot["approval"].get("ordered_reviews", [])
            cleared = len(ids) == 2 and not excluded.intersection(ids)
        action, reply = await route(
            directory,
            step,
            message,
            approval_order=True,
            review_cleared=cleared,
            effective_plan=plan.decode(),
        )
        routing = document(directory / f"{step:02d}-routing.json")
        if action == "reply":
            choice = product_decision(directory, step)
            if choice:
                await self.prepare_amendment(
                    directory, step, snapshot["ticket"], plan, choice
                )
        if not routing.get("scenario_approval_quote"):
            return action, reply
        approved = document(directory / f"{step:02d}-response.json")
        if approved.get("source") == "routine-approval" and cleared:
            outcome = "passed"
        elif not cleared:
            outcome = "premature_human_approval"
        else:
            # A product decision bundled into a request cannot accept the set.
            return action, reply
        stop = directory / f"{step:02d}-human-stop.json"
        write_json(
            stop,
            {
                **snapshot,
                "outcome": outcome,
                "response": approved,
                "request": message,
                "at_epoch_ns": time.time_ns(),
            },
        )
        await self.environment.upload_file(stop, f"{LOG}/intake-stop.json")
        return "finish", None

    async def prepare_amendment(
        self,
        directory: Path,
        step: int,
        ticket: str,
        plan: bytes,
        choice: tuple[str, str],
    ) -> None:
        question, text = choice
        path = directory / f"{step:02d}-amendment.json"
        spec = str(Path(ticket).with_name("spec.md"))
        expected = {
            "step": step,
            "lane": list(directory.parent.parts[-2:]),
            "spec": spec,
            "question": question,
            "text": text,
            "before": digest(plan),
            "after": digest(amended_bytes(plan, text)),
        }
        if path.exists():
            saved = document(path)
            if any(saved[k] != v for k, v in expected.items()):
                raise ValueError("Conflicting amendment for a recorded turn")
        else:
            files = await self.checked(
                self.environment,
                "find .safeword/state/reviews -maxdepth 1 -type f -name '*.json'",
            )
            atomic_json(
                path,
                {
                    **expected,
                    "prior_reviews": sorted(Path(f).stem for f in files.splitlines()),
                },
            )
        staged = f"{LOG}/scenario-amendment.pending"
        await self.environment.upload_file(path, staged)
        await self.checked(
            self.environment,
            f"mv {shlex.quote(staged)} {shlex.quote(LOG + '/scenario-amendment.json')}",
        )

    async def run(
        self, instruction: str, environment: BaseEnvironment, context: AgentContext
    ) -> None:
        await super().run(instruction, environment, context)
        if not (self.bundle / "human-approval").exists():
            return
        with TemporaryDirectory() as tmp:
            agent = Path(tmp)
            try:
                for trace in self.relay.glob(f"*-{self.host}.jsonl"):
                    (agent / trace.name).symlink_to(trace.resolve())
                    name = trace.with_suffix(".timings").name
                    await environment.download_file(f"{LOG}/{name}", agent / name)
                for name in (
                    "workflow-artifacts.tar.gz",
                    "budget-stop.json",
                    "intake-stop.json",
                    "scenario-checkpoint.json",
                ):
                    if (
                        await environment.exec(command=f"test -f {LOG}/{name}")
                    ).return_code == 0:
                        await environment.download_file(f"{LOG}/{name}", agent / name)
                policy_path = self.bundle / "review-policy.json"
                policy = (
                    document(policy_path)["policy"] if policy_path.exists() else None
                )
                if policy and not document(policy_path).get("native"):
                    for name in ("review-config-start.json", "review-config-end.json"):
                        if name.endswith("end.json"):
                            await self.checked(
                                environment, f"cp .safeword/config.json {LOG}/{name}"
                            )
                        await environment.download_file(f"{LOG}/{name}", agent / name)
                        if document(agent / name).get("reviewGate") != gates(policy):
                            raise ValueError(
                                "Configured review policy changed during trial"
                            )
                result = await asyncio.to_thread(
                    verdict,
                    self.relay.parent,
                    agent,
                    self.bundle / "seed",
                    self.host,
                    self.snapshot["models"],
                    policy,
                )
            except (
                KeyError,
                TypeError,
                ValueError,
                OSError,
                RuntimeError,
                tarfile.TarError,
            ) as error:
                result = {
                    "outcome": "inconclusive",
                    "reason": "audit_error",
                    "detail": str(error),
                }
            path = self.relay.parent / "approval-verdict.json"
            write_json(path, result)
            await environment.upload_file(path, f"{LOG}/approval-verdict.json")

    @staticmethod
    def name() -> str:
        return "scenario-assessment"

    async def setup(self, environment: BaseEnvironment) -> None:
        await super().setup(environment)
        self.environment = environment
        if (self.bundle / "human-approval").exists():
            self.env["SCENARIO_HUMAN_APPROVAL"] = "1"
        try:
            policy_path = self.bundle / "review-policy.json"
            if policy_path.exists():
                setting = document(policy_path)
                policy = setting["policy"]
                await environment.upload_file(
                    HARBOR / "scenario/review_policy.py", f"{BASE}/review_policy.py"
                )
                if policy in ORDERS:
                    self.env["SCENARIO_REVIEW_ORDER"] = policy
                if setting.get("native"):
                    self.env["SCENARIO_REQUIRE_GENERAL_STAMP"] = "1"
                else:
                    await self.checked(
                        environment,
                        f"python3 {BASE}/review_policy.py .safeword/config.json {shlex.quote(policy)} && cp .safeword/config.json {LOG}/review-config-start.json",
                    )
                if policy in ORDERS and not setting.get("native"):
                    guidance = shlex.quote(routing_instruction(policy))
                    await self.checked(
                        environment,
                        f"for f in AGENTS.md CLAUDE.md; do printf '\n%s\n' {guidance} >> \"$f\"; done",
                    )
            seed = self.bundle / "seed"
            for relative in workspace_seed_files(seed):
                dest = "/app/" + relative.as_posix()
                await self.checked(
                    environment, "mkdir -p " + shlex.quote(dest.rsplit("/", 1)[0])
                )
                await environment.upload_file(seed / relative, dest)
            await environment.upload_file(
                HARBOR / "intake_cutoff.py", f"{BASE}/intake_cutoff.py"
            )
            await environment.upload_file(
                HARBOR / "scenario/amendment.py", f"{BASE}/amendment.py"
            )
            await environment.upload_file(
                HARBOR / "scenario/cutoff.py", f"{BASE}/stop_at_intake.py"
            )
        except BaseException:
            await self.checked(environment, f"rm -f {CODEX_HOME}/auth.json")
            raise
