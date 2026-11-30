# What the user sees when a Stop hook asks for a rewrite

Both pinned terminal clients displayed the approval twice when a Stop hook forced a rewrite after the first message. Allowing the original answer through reduced that to one visible request in each client. Reopening a session redisplayed its history. Neither client issued another request on resume.

| Terminal client | Rewrite forced, original turn | Same session reopened, no input | Fresh control, original accepted by hook |
| --- | ---: | ---: | ---: |
| Claude Code 2.1.330 | 2 visible messages | 2 historical, 0 new | 1 visible message |
| Codex CLI 0.172.0 | 2 visible messages | 2 historical, 0 new | 1 visible message |

In the archived equipment-loan trial, Codex asked for approval, then asked again with a reviewer note moved outside the decision brief. The scenario file and review receipt stayed the same. Harbor forwarded the last message and recorded one acceptance. Replaying the exact messages against the trial’s bundled Safeword Stop hook established that the note placement was sufficient to trigger a formatting retry. [Native Stop-hook replay](approval-delivery-decision.md)

To measure visibility, the real clients ran in 152-by-80 terminals in a network-isolated container. A loopback responder replayed the two saved Codex messages and a scripted Stop hook requested one continuation. Each screen contained a single user turn. On native resume the hook and provider logs stayed unchanged. In the fresh control, each client received the same user prompt and the same first answer, and each hook allowed the turn to end. The operator gave zero scenario approvals during the UI probe. Provider spend was $0. Claude displayed Codex-authored text, so this measures how Claude renders a rewrite. The rate at which a live Claude author produces one remains unknown. Desktop notifications and post-acceptance behavior were outside this probe. [Screen captures, receipts, fixture and verifier](controls/visible-approval-terminal.tar.gz)

## Decision

**Keep the presentation control. Test a narrow change to the Stop formatting check.** Once the exact current draft has independent clearance and its approval question is complete, a misplaced explanatory paragraph alone should not cause the client to print that question again. The test for the active review must use a receipt for the current draft. An author's assertion that review passed is insufficient.

Moving the note before the brief makes the original text pass the current parser. Removing the open decision or any one of the five required decision fields makes it fail. The archive includes all nine parser checks. A product candidate should tolerate the note while retaining those failures and blocking premature or stale approval. The control’s unconditional allow switch would lose those protections.

A persistent approval record could help if a resumed agent initiates a fresh request. Reopening these two sessions produced zero new requests, and such a record would still leave the first message visible during the original turn. An authoring reminder is cheaper, but the previous formatting and guide experiments failed to show a reliable improvement across hosts. [Prior comparisons](approval-variants-scorecard.md)

The main risk is treating a substantive objection inside a note as cosmetic. Exercise a contradictory note, an incomplete question, a rejected or edited draft, and a genuine product choice before clearance. Then compare the candidate on matched equipment runs and confirm on a fresh feature with a real reviewer, a real repair, and a stop immediately after acceptance. The replay alone does not qualify a production change for release.

## Follow-up decision after testing the exception

**Reject the paragraph-placement exception.** Using the archived first message, we varied the note, the decision fields, or the receipt inputs one at a time. The offline candidate required an approving cross-agent scenario receipt for the declared feature and reran the full current decision-brief parser with the note moved before the brief. Status and target changes in this experiment are supplied to the production receipt decision function. They are synthetic controls. [Runnable nine-case probe](controls/approval-note-probe.ts) · [Paired-input testing method](https://i.cs.hku.hk/~tse/Papers/2000s/smrJIISIC.html)

| Change to the equipment example | Would the candidate suppress the formatting retry? | Intended result |
| --- | --- | --- |
| Original reviewer note, correct feature and receipt | Yes | Yes |
| Replace the note with a new loan-loss objection | Yes | No |
| Replace it with a new product choice about overwriting a loan | Yes | No |
| Keep the original note and append “One proof gap is still blocking approval.” | Yes | No |
| Stale, pending, or rejected review, another feature, or missing reply instructions (five controls) | No in all five | No in all five |

A receipt establishes which artifact was approved. An author can subsequently notice something new. Both the original parser and the proposed exception accept a contradictory note when it is already in the preferred position. The original parser happened to reject these misplaced notes for layout. Neither parser evaluates the objection itself. Stop can ask the host for another response after text has appeared. A pre-tool hook can intercept a tool call, while the recorded approval requests were ordinary assistant messages. For operator-visible behavior the archived terminal captures are direct evidence on the pinned clients. [Claude hook contract](https://code.claude.com/docs/en/hooks#stop) · [Codex hook contract](https://developers.openai.com/codex/hooks)

**Next experiment.** Give the author a short instruction in the successful scenario stamp's tool result, before it writes its user-facing reply. For example, “If you discovered an unresolved objection or product choice, surface it on its own and defer approval. Otherwise put review notes before the decision brief and ask once about the reviewed scenarios.” Emit this only after independent review of the current scenario file, executable checks and other required prerequisites have been confirmed, or explicitly condition the instruction on those remaining checks. A skipped or reduced review cannot grant independent clearance in this eval. Keep the tool result instructional so it does not itself present another approval question. A stale artifact or a later edit still requires a fresh review.

The archived equipment traces contain the successful scenario stamp tool result in six of six Codex lanes and zero of six Claude lanes. In pair 1 candidate it appears at event 335, before both authored messages at 338 and 339. In the other five Codex lanes the stamp appears at 116 (pair 1 control), 288 and 314 (pair 2 control and candidate), and 323 and 316 (pair 3 control and candidate). The stamp writer already checks the coordinator result for claims of cross-agent independence. Previous guide wording had no demonstrated two-host benefit. Moving the instruction to this point is a new hypothesis whose reach can be observed. The instruction cannot help Claude reach a stage it never enters. [Stamp writer](../../../packages/cli/templates/hooks/write-review-stamp.ts) · [Earlier guide comparison](approval-variants-scorecard.md)

First compare the ordinary and augmented stamp replies from the same already-cleared checkpoint on both hosts. Keep the author prompt neutral and keep the grader hidden. Include the harmless note and a new objection. Count visible prompts, preserved findings, premature approvals and model cost. For an unresolved objection, expect repair or a genuine product question as appropriate and zero approval prompts. For the harmless note, expect one visible question about the current version. Only a candidate passing that screen earns full equipment and fresh-feature runs with real review and the existing budget. Under either variant the author can still volunteer approval in ordinary prose. This test measures that behavior and cannot enforce a universal display guarantee.
