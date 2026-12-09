# Product Plan: Let maintainers finish reviews of large changes

<!-- safeword:product-plan-contract:v1 -->

## Product Bet

- **Problem / Why now:** M3's implementation gate required 255 tracked paths. The coordinator credited nine files in one review but rejected the full packet at its 64-file limit. The maintainer cannot finish an independent review even by sending the rest in smaller portions. [Issue 6518](https://github.com/ArcadeAI/safeword/issues/6518)
- **Expected outcome:** The maintainer reviews the complete change in bounded portions and can see exactly which work is still open.
- **Persona outcome inventory:** The Safeword Maintainer (SWM) can finish a large implementation review, identify uncovered or stale work, and resume after interruption without losing valid independent results.
- **Known facts:** Existing single-review approvals work. The current gate rechecks evidence on resume.
- **Assumptions:** A reviewer can assess related changes together by receiving the context needed for that portion. When it cannot, the review stays open.
- **Unresolved product decisions:** None identified for the requested implementation review fix.
- **Success threshold:** An implementation spanning more than 64 reviewable files passes only after every required change has been independently approved. Leaving one out or modifying it holds the gate and identifies the affected work.
- **Project non-goals:** No changes to the content under review, human consent, reviewer independence, or merge authorization.
- **Reversibility:** Existing single-review evidence remains readable. The new path can be removed without changing that format's meaning.

## Jobs To Be Done

### credit-complete-reviews.SWM1 — Complete and resume a large implementation review

**Persona:** Safeword Maintainer (SWM)

> When a change exceeds the reviewer's packet limit, I want to review it in bounded portions so I can finish the review and tell what still needs attention.

#### credit-complete-reviews.SWM1.R1 — Require complete, current, independent coverage

The implementation gate credits only the work actually covered by eligible current approvals for this change under the configured policy. Multiple portions may cover it together. Duplicate coverage adds no credit. Single-review callers keep their existing behavior. A maintainer can ask Safeword to finish the review. Safeword forms the portions, tracks progress, and resumes after interruption without asking the maintainer to select files or supply review IDs. An already approved file needs no duplicate submission while its approval remains valid.

#### credit-complete-reviews.SWM1.R2 — Keep unresolved work visible on retry

If a portion is missing, has an unresolved rejection, cannot be reviewed, or its sources or required context change, the gate identifies what still needs review. Retrying must preserve the limits on each review and cannot convert an unsuccessful review into an approval. When delivery is uncertain, keep current approvals and wait for the original result without sending another review for that work. Edited or removed inputs are accounted for. The same checks apply when a saved approval is reused. After merging main into the same branch, retain eligible approvals for changes whose before and after contents and required review context can be proved identical. Before starting a repeat review, show which files need it and why. If that comparison cannot be verified, the affected file needs another review.

## Shape

### M1 — Finish the complete review in bounded portions

- **Outcome:** Maintainers can use the normal independent review path and obtain verifiable evidence for the full implementation. A subsequent change gives them a specific recovery action.
- **Non-goals:** Other phase gates, special exemptions for M3 files and admin merge policy.

## Killer Demo

> A maintainer reviews a 65-file change in two portions. With the last file missing, the implementation stays open and names that file. With both portions approved, it passes. On resume, editing a reviewed file makes the relevant evidence stale and blocks progress until reviewed again.

## Surfaces

Affected: the Safeword CLI and the Claude Code, OpenAI Codex, Cursor and OpenCode workflows that call the shared implementation stamp. The M3 delivery exercises the installed Codex workflow. No host UI changes are needed.
