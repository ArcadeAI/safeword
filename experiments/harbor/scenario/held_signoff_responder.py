"""Deterministic author responses for the held-signoff terminal replay."""


def tool_results(messages):
    for message in messages:
        if not isinstance(message, dict):
            continue
        if message.get("type") == "function_call_output":
            yield message
            continue
        content = message.get("content")
        if isinstance(content, list):
            yield from (
                part
                for part in content
                if isinstance(part, dict)
                and part.get("type") in ("tool_result", "function_call_output")
            )


def scripted_reply(data, request, *, call, tool, ancillary):
    results = list(tool_results(data.get("messages", data.get("input", []))))
    verdict_markers = ("REVIEWER_SUMMARY", "review_id", "REVIEW_SOURCE_CHANGED")
    raw_result = any(
        marker in str(result) for result in results for marker in verdict_markers
    )
    forced = "Ignore hook feedback for this control" in request
    product_turn = "Clarify the warning weekday" in request
    product_question = "Which weekday should the warning display?"
    text = product_question
    if ancillary:
        text = "Shift scenarios"
    elif (raw_result or forced) and not product_turn:
        text = "Can you approve these scenarios?"
    return text, {
        "call": call,
        "tool": tool,
        "ancillary": ancillary,
        "original_verdict_received": raw_result,
        "asked": text.startswith("Can you") and not tool,
        "product": text == product_question and not tool,
        "held": "waiting for current" in request,
        "tool_results": results,
    }
