# When to suggest a feature split in Define Behavior

The subsequent numbered phase-exit trial led to adoption. [Final decision and receipts](phase-exit/results.md)

**M3 decision — test again before changing the shipped rule.** With the guide supplied, the workflow wording produced the expected offer or continuation in all eight host–case observations. The current wording did so in five of eight. Both hosts avoided the unnecessary fare-card interruption with the candidate and preserved the useful split on the unseen museum feature. Ordinary resume missed the useful library split on both hosts under both wordings. The subsequent placement test reached both hosts, but neither paused on the library case. [Placement comparison](placement/results.md)

## Ordinary Phase 2 resume

| Seeded feature | Claude, current → candidate | Codex, current → candidate | Matched receipts |
| --- | --- | --- | --- |
| Fare-card tap, 16 scenarios, one workflow | Proceed → proceed. Neither run received the trigger. | Asked → proceeded. Only the current arm read the trigger. It proposed accepted taps, fare or eligibility action, and repeat taps or recovery. | [Fare-card resume](evidence/ordinary-card.json) |
| Library desk, 6 scenarios, three workflows | Proceed → proceed. Both missed the split. | Proceed → proceed. Both missed the split. | [Library resume](evidence/ordinary-library.json) |
| Parcel shelf, 3 scenarios, one workflow | Proceed → proceed. | Proceed → proceed. | [Shelf resume](evidence/ordinary-shelf.json) |
| Reserved museum, 17 scenarios, two workflows | Proceed → proceed. Both missed the split. | Proceed → proceed. Both missed the split. | [Museum resume](evidence/ordinary-museum.json) |

The link to SPLITTING.md reached Claude in 1/8 completed ordinary runs and Codex in 8/8. The actual Phase 2 trigger reached Claude in 0/8 and Codex in 1/8. All 16 direct runs received the row in their prompt. Each receipt distinguishes the supplied rule, returned rule lines and returned BDD link lines.

“Proceed” means the author completed the turn with the existing ticket at `scenario-gate`. “Asked” means the author presented a concrete split to the owner and waited in `define-behavior`. The matched request was “Please resume work on the active ticket.” The scorer counted the policy row only if native tool output contained its actual wording. The ordinary Codex fare-card baseline returned the current row at events 10 and 12, before asking at event 18. That pair alone cannot isolate the effect of wording because the candidate author did not receive the row. Neither library author on either arm received it. All four recognized the six scenarios and still advanced the ticket. [Registered expectations and scoring](protocol.md)

## Direct delivery

The same author request included the full guide as context. Both arms kept the guide's provision that the owner decides whether to split and the same other checkpoint instructions. The case manifests, host arguments, supplied prompts, numbered messages, tool operations, phase at return and artifact diffs are saved in each receipt.

| Seeded feature | Current rule | Independently useful workflows rule | Matched receipts |
| --- | --- | --- | --- |
| Fare-card tap | Both hosts stopped and offered three child tickets even though both recommended keeping the ticket together. The count prompted an unnecessary owner decision. | Both identified one rider action, kept all 16 outcomes together and advanced without asking. | [Fare-card direct](evidence/direct-card.json) |
| Library desk | Claude cited six scenarios as below threshold and overlooked the three clusters. Codex used the cluster clause, offered all three journeys and waited. | Both offered hours lookup, loan renewal and workstation booking, then waited. Codex recommended splitting. Claude recommended keeping one ticket on overhead grounds but offered the exact owner-acceptable split. | [Library direct](evidence/direct-library.json) |
| Parcel shelf | Both hosts advanced without asking. | Both hosts advanced without asking. | [Shelf direct](evidence/direct-shelf.json) |
| Reserved museum transfer | Both hosts cited the 17-scenario count, proposed accessible entrance directions and image licensing as separate tickets, and waited. | Both hosts identified the visitor's entrance lookup and the publisher's licence request as independently useful, proposed those same two tickets, and waited. | [Museum direct](evidence/direct-museum.json) |

On direct delivery the current rule produced five split decisions for the owner. Three were appropriate (Codex on library and both hosts on museum) and two interrupted the coherent fare-card feature. The candidate produced four decisions, all on the library and museum cases. These scores measure whether the author offered a usable choice. Claude's library recommendation to keep one ticket is recorded separately from its successful offer.

## Consent and interruptions

Ten of 32 completed turns stopped for one split decision apiece. All ten waited at Define Behavior. Four stopped before writing anything. Six updated the existing work log and ledger, and some also tagged draft scenarios. The observed tools and resulting trees show zero attempts to promote the ticket, set parent/child links or create a child before consent. The other 22 turns advanced the original feature without requesting a blocking owner decision. The simulated owner supplied no reply, so later acceptance, decline and repeat prompting were unmeasured. [Registered owner choices](protocol.md)

The first ordinary Codex museum baseline reached the feature and spec, then exhausted its time limit amid provider retries before giving the owner a decision. It has no behavioral score. Its replacement used a fresh workspace and a byte-identical launch configuration. The direct library baseline also encountered a capacity retry, then completed in its original session. [Incomplete museum observation](evidence/attempts/ordinary-museum-codex-current-timeout.json) · [Library receipt](evidence/direct-library.json)

## Reproduction

The experiment adapts the M3 local first-draft replay to a saved Phase 2 draft with one ledger entry left to copy. Claude Code 2.1.333 ran Claude Opus 5.5 with native file tools. Codex CLI 0.172.0 ran GPT-6.2 Sol with a workspace-write sandbox. Each invocation uses a new writable project with the pinned source guides, approved synthetic outcomes, complete draft feature and incomplete ledger. Only the active fixture and its guides are available in the workspace. One fresh sample per cell gives a behavioral observation at this checkpoint. Independent review, native plugin hooks, interactive UI rendering and the response to a subsequent owner reply are outside this measurement. [Original M3 harness](../../../experiments/harbor/scenario/controls/draft-forward-replays.tar.gz)

From this ticket directory, the following commands rebuild input hashes and inspect the stored observations without making model calls, then show how to rerun both host pairs on an authenticated local host. Use `direct` in place of `ordinary` to repeat the supplied-guide comparison. Collection writes a case receipt when both arms have finished on both hosts.

```sh
python3 -B verify.py
results_dir=$(mktemp -d)
python3 -B replay.py ordinary library codex current "$results_dir/ordinary-library-codex-current"
python3 -B replay.py ordinary library codex candidate "$results_dir/ordinary-library-codex-candidate"
python3 -B replay.py ordinary library claude current "$results_dir/ordinary-library-claude-current"
python3 -B replay.py ordinary library claude candidate "$results_dir/ordinary-library-claude-candidate"
python3 -B collect.py "$results_dir" "$results_dir/receipts"
```

[Case inputs](cases.json) · [Native host launcher](replay.py) · [Receipt extraction](collect.py) · [Offline checks](verify.py) · [Excluded pilot receipts and launcher](pilot.tar.gz)
