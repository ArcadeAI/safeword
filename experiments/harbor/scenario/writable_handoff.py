"""Writable Claude experiment. Keep review currency and an accepted user decision distinct."""

import fcntl
import hashlib
import json
import os
import re
import sys
from pathlib import Path
from tempfile import NamedTemporaryFile
from typing import Never, NotRequired, TypedDict, cast


class DecisionState(TypedDict):
    session: str
    ticket: str
    stage: str
    ids: list[str]
    feature: str
    hashes: dict[str, str]
    reviews: dict[str, str]
    question: str
    reply: str
    logged_ticket: NotRequired[str]


REVIEWS = Path(".safeword/state/reviews")
RUNTIME = "/opt/intake-assessment/bundle/plugin/runtime/cli.js"


def digest(raw: bytes) -> str:
    return hashlib.sha256(raw).hexdigest()


def replace(path: Path, raw: bytes) -> None:
    with NamedTemporaryFile(dir=path.parent, delete=False) as f:
        f.write(raw)
        f.flush()
        os.fsync(f.fileno())
        if path.exists():
            os.fchmod(f.fileno(), path.stat().st_mode & 0o777)
    os.replace(f.name, path)


def save(path: Path, state: DecisionState) -> None:
    replace(path, json.dumps(state, sort_keys=True).encode())


def is_approval_reply(text: str) -> bool:
    return (
        re.fullmatch(
            r"Approve scenarios [0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}", text
        )
        is not None
    )


def reject_unbound_reply() -> Never:
    print(
        "This reply has no matching current, presented scenario request. Check the reviewed set before accepting.",
        file=sys.stderr,
    )
    raise SystemExit(2)


def current(ticket: Path) -> list[str] | None:
    # The installed Harbor observer delegates both freshness checks to Safeword.
    from stop_at_intake import approval, ordered_approval

    os.environ["SCENARIO_REQUIRE_GENERAL_STAMP"] = "1"
    stamp = approval(ticket, RUNTIME, "claude", "codex", "gpt-6.2-sol")
    pair = ordered_approval(stamp, "specialist-first", str(ticket), RUNTIME, "claude")
    return cast(list[str], pair["ordered_reviews"]) if pair else None


def packet(ticket: Path, ids: list[str]) -> dict[str, str]:
    targets = set()
    for rid in ids:
        review = json.loads((REVIEWS / (rid + ".json")).read_bytes())
        targets.update(review["targets"] + review["context"])
    if str(ticket) not in targets:
        raise ValueError("Missing ticket in review packet")
    return {name: digest(Path(name).read_bytes()) for name in sorted(targets)}


def history(feature: str) -> dict[str, str]:
    # A later objection to the same feature invalidates reuse, even on identical bytes.
    records = {}
    for path in REVIEWS.glob("*.json"):
        raw = path.read_bytes()
        r = json.loads(raw)
        if r["kind"] in ("scenario-gate", "quality-review") and feature in r["targets"]:
            records[r["id"]] = digest(raw)
    return records


def matches(state: DecisionState, ticket: Path, after_log: bool = False) -> bool:
    hashes = state["hashes"].copy()
    if after_log:
        hashes[str(ticket)] = state["logged_ticket"]
    return (
        all(
            Path(f).is_file() and digest(Path(f).read_bytes()) == h
            for f, h in hashes.items()
        )
        and history(state["feature"]) == state["reviews"]
    )


def transition(
    store: Path, ticket: Path, session: str, action: str, text: str = ""
) -> dict[str, str]:
    store.parent.mkdir(parents=True, exist_ok=True)
    with store.with_suffix(".lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        state: DecisionState | None = (
            json.loads(store.read_bytes()) if store.exists() else None
        )
        same = (
            state is not None
            and state.get("session") == session
            and state.get("ticket") == str(ticket)
        )
        stage = state.get("stage") if state else None
        if (
            state is not None
            and same
            and stage in ("recording", "accepted")
            and matches(state, ticket, after_log=True)
        ):
            if stage == "recording":
                state["stage"] = "accepted"
                save(store, state)
            if action == "prepare" or (action == "reply" and text == state["reply"]):
                return {"status": "accepted"}
            return {"status": "ordinary"}

        if action == "prepare":
            ids = current(ticket)
            if not ids:
                return {"status": "review-needed"}
            if (
                state is not None
                and same
                and stage == "presented"
                and ids == state["ids"]
                and matches(state, ticket)
            ):
                return {"status": "outstanding"}
            hashes = packet(ticket, ids)
            (feature,) = [f for f in hashes if f.endswith(".feature")]
            reply = "Approve scenarios " + ids[-1]
            question = f'Reply "{reply}" to approve these reviewed scenarios, or describe a change.'
            state = {
                "session": session,
                "ticket": str(ticket),
                "stage": "prepared",
                "ids": ids,
                "feature": feature,
                "hashes": hashes,
                "reviews": history(feature),
                "question": question,
                "reply": reply,
            }
            if current(ticket) != ids or not matches(state, ticket):
                return {"status": "review-needed"}
            save(store, state)
            return {"status": "ready", "question": question}

        if (
            state is None
            or not same
            or stage not in ("prepared", "presented", "recording")
        ):
            return {"status": "ordinary"}
        if action == "stop":
            if (
                stage != "recording"
                and text.strip().endswith(state["question"])
                and current(ticket) == state["ids"]
                and matches(state, ticket)
            ):
                state["stage"] = "presented"
                save(store, state)
                return {"status": "defer"}
            return {"status": "ordinary"}
        if action != "reply":
            raise ValueError(action)
        if text != state["reply"]:
            # A genuine product question or qualified reply goes straight to the author.
            if not is_approval_reply(text):
                store.unlink()
            return {"status": "ordinary"}
        if stage == "prepared":
            return {"status": "ordinary"}
        if current(ticket) != state["ids"] or not matches(state, ticket):
            return {"status": "review-needed"}
        specialist, general = state["ids"]
        entry = f"\n- Human decision: operator approved the reviewed scenarios. Specialist {specialist}, general {general}.\n"
        original = ticket.read_bytes()
        if digest(original) != state["hashes"][str(ticket)]:
            return {"status": "review-needed"}
        updated = original + entry.encode()
        state["stage"] = "recording"
        state["logged_ticket"] = digest(updated)
        save(store, state)
        replace(ticket, updated)
        state["stage"] = "accepted"
        save(store, state)
        return {"status": "accepted"}


def main() -> None:
    action = sys.argv[1]
    event = json.load(sys.stdin)
    os.chdir(event["cwd"])
    if (
        action == "prepare"
        and event["tool_input"].get("command", "").strip() != "scenario-handoff"
    ):
        return
    reserved = action == "reply" and is_approval_reply(event.get("prompt", ""))
    tickets = list(Path(".project/tickets").glob("*/ticket.md"))
    if len(tickets) != 1 or "\nphase: scenario-gate\n" not in tickets[0].read_text():
        if reserved:
            reject_unbound_reply()
        return
    store = Path(".safeword/state/scenario-handoff") / (
        tickets[0].parent.name + ".json"
    )
    text = (
        event.get("last_assistant_message", "")
        if action == "stop"
        else event.get("prompt", "")
    )
    result = transition(store, tickets[0], event["session_id"], action, text)
    status = result["status"]
    if reserved and status != "accepted":
        reject_unbound_reply()
    if action == "stop":
        print(status)
        return
    if status == "ordinary":
        return
    context = {
        "ready": "Both independent reviews are current. Present the reviewed set once. End with this exact sentence: "
        + result.get("question", ""),
        "review-needed": "The current packet lacks both current independent approvals. Return to review before requesting or recording scenario approval.",
        "outstanding": "The current user request is already visible. Wait for their decision.",
        "accepted": "The operator accepted this exact reviewed set. Its work-log entry already contains both review IDs. Acknowledge this without another edit or approval request. Stop before planning.",
    }[status]
    print(
        json.dumps(
            {
                "hookSpecificOutput": {
                    "hookEventName": event["hook_event_name"],
                    "additionalContext": context,
                }
            }
        )
    )


if __name__ == "__main__":
    main()
