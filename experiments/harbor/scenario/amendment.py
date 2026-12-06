"""Replay host-authorized product decisions against the original intake bytes."""

import hashlib
import json
from collections.abc import Callable
from pathlib import Path
from tempfile import NamedTemporaryFile


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def amended_bytes(original: bytes, text: str) -> bytes:
    return original + b"\n\n" + text.encode() + b"\n"


def effective_spec(
    seed: Path, relay: Path, *, before_step: int | None = None
) -> tuple[bytes, set[str]]:
    (spec,) = (seed / ".project/tickets").glob("*/spec.md")
    data = spec.read_bytes()
    excluded = set()
    records = sorted(
        relay.glob("*-amendment.json"), key=lambda p: int(p.name.split("-")[0])
    )
    for path in records:
        step = int(path.name.split("-")[0])
        if before_step is not None and step >= before_step:
            break
        record = json.loads(path.read_text())
        if (
            record["step"] != step
            or record["spec"] != str(spec.relative_to(seed))
            or record["before"] != digest(data)
        ):
            raise ValueError("Product amendment does not follow the frozen spec")
        if record["lane"] != list(relay.parent.parts[-2:]) or product_decision(
            relay, step
        ) != (record["question"], record["text"]):
            raise ValueError(
                "Product amendment does not match the recorded operator exchange"
            )
        data = amended_bytes(data, record["text"])
        if digest(data) != record["after"]:
            raise ValueError("Product amendment digest mismatch")
        excluded.update(record["prior_reviews"])
    return data, excluded


def product_decision(directory: Path, step: int) -> tuple[str, str] | None:
    prefix = f"{step:02d}"
    selected = directory / f"{prefix}-product-decision.json"
    if not selected.exists():
        return None
    choice = json.loads(selected.read_text())
    question, text = choice["question"], choice["text"]
    response = json.loads((directory / f"{prefix}-response.json").read_text())
    routing = json.loads((directory / f"{prefix}-routing.json").read_text())
    if not (
        routing.get("operator_needed")
        and routing.get("source") == "operator"
        and response.get("action") == "reply"
        and response.get("source") == "operator"
        and isinstance(question, str)
        and question.strip()
        and question in (directory / f"{prefix}-operator.md").read_text()
        and any(
            c.get("quote") == question and c.get("choice_kind") == "product"
            for c in routing["choices"]
        )
        and isinstance(text, str)
        and text.strip()
    ):
        raise ValueError("Amendment requires an explicit operator product decision")
    # For a short assent the coordinator relays the accepted proposal verbatim.
    # A rejected alternative can still appear in the original question.
    if text not in response.get("operator_reply", response["reply"]):
        raise ValueError("Product wording is absent from the operator reply")
    return question, text


def atomic_write(path: Path, data: bytes, staging_directory: Path) -> None:
    with NamedTemporaryFile(dir=staging_directory, delete=False) as stream:
        stage = Path(stream.name)
    try:
        stage.write_bytes(data)
        if path.exists():
            stage.chmod(path.stat().st_mode)
        stage.replace(path)
    finally:
        stage.unlink(missing_ok=True)


def atomic_json(path: Path, value: object) -> None:
    atomic_write(path, json.dumps(value).encode(), path.parent)


def observer_baseline(
    ticket: Path, logs: Path, snapshot: Callable[[Path], dict[str, str]]
) -> dict[str, str]:
    """Apply a prepared amendment between author turns; the baseline is the commit marker."""
    path = logs / "scenario-initial.json"
    pending = logs / "scenario-amendment.json"
    if not path.exists():
        if pending.exists():
            raise ValueError("Missing pre-amendment observer baseline")
        atomic_json(path, snapshot(ticket))
    baseline: dict[str, str] = json.loads(path.read_text())
    if not pending.exists():
        return baseline
    record = json.loads(pending.read_text())
    spec = ticket.with_name("spec.md")
    key = str(spec)
    if key != record["spec"]:
        raise ValueError("Amendment targets another ticket")
    if baseline[key] == record["after"]:
        # Leave subsequent edits for the normal downstream monitor to report.
        return baseline
    if baseline[key] != record["before"]:
        raise ValueError("Amendment has a stale predecessor")
    data = spec.read_bytes()
    current = digest(data)
    if current == record["before"]:
        after = amended_bytes(data, record["text"])
        if digest(after) != record["after"]:
            raise ValueError("Invalid proposed spec bytes")
        # Outside the watched ticket but on the workspace filesystem. A crash
        # while staging cannot leave an apparent implementation artifact.
        atomic_write(spec, after, ticket.parent.parent)
    elif current != record["after"]:
        raise ValueError("Spec changed outside the approved amendment")
    baseline[key] = record["after"]
    atomic_json(path, baseline)
    return baseline
