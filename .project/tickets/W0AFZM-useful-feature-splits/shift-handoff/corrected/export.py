"""Export the terminal checks plus the delivered handoff and owner-facing relay turns."""

import argparse
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from receipt import summarize


def export(study, *, recovered=False):
    receipt = summarize(study, recovered=recovered)
    (relay,) = study.glob("arm/trials/*/claude/relay")
    target = "A separate schedule invocation must show exactly Thursday."
    hits = []
    sessions = []
    for trace in sorted(relay.glob("*-claude.jsonl")):
        for number, line in enumerate(trace.read_text().splitlines(), 1):
            event = json.loads(line)
            if event.get("type") == "system" and event.get("subtype") == "init":
                sessions.append(event["session_id"])
            if event.get("type") != "user":
                continue
            for part in event["message"]["content"]:
                if (
                    isinstance(part, dict)
                    and part.get("type") == "tool_result"
                    and target in str(part["content"])
                ):
                    hits.append(f"{trace.name}:{number}")
    assert hits, "Expected actual tool delivery of the corrected example"
    if recovered:
        assert len(sessions) >= 2 and len(set(sessions)) == 1
        receipt["recovery"] = {
            "same_native_session": True,
            "outer_harbor_result_available": False,
        }
    receipt["handoff_tool_events"] = hits
    receipt["relay_turns"] = []
    for route in sorted(relay.glob("*-routing.json")):
        turn = route.name.split("-")[0]
        routing = json.loads(route.read_text())
        response = relay / f"{turn}-response.json"
        reply = json.loads(response.read_text()) if response.exists() else {}
        receipt["relay_turns"].append(
            {
                "turn": turn,
                "approval_quote": routing.get("scenario_approval_quote"),
                "product_questions": [
                    c["quote"]
                    for c in routing.get("choices", [])
                    if c.get("choice_kind") == "product"
                ],
                "response_source": reply.get("source"),
                "reply": reply.get("reply"),
            }
        )
    return receipt


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("study", type=Path)
    parser.add_argument(
        "--recovered",
        action="store_true",
        help="use the native verifier and spending ledger after an interrupted outer Harbor job",
    )
    args = parser.parse_args()
    print(json.dumps(export(args.study.resolve(), recovered=args.recovered), indent=2))
