# Impl Plan: Record disagreements without false approval

**Status:** revised for independent review
**Planned on:** 2026-11-14, revised 2026-12-05

## Approach

**Architecture at a glance:** Extend the existing review-disposition command,
ticket records and phase admission. Record the author's disagreement and cited
evidence. Send scope choices to the user and currency questions to the existing
provenance comparison. Nonblocking advice permits progress; disputed blocking
correctness or relevance remains unresolved. After material correction, admission
requires a fresh passing verdict. Only disputed optional classification needs
a fresh adjudicator; correctness disagreement does not launch arbitration.

**Riskiest assumption:** A reviewer can distinguish a correction to the original
blocking decision from an unrelated change, and the admission gate can verify
that judgment when another review repeats the same wording. Within one review, identical severity and message produce the same fingerprint; this design cannot distinguish those entries by position. Ambiguous origin evidence must remain unresolved. Use the real
coordinator signing path with a controlled reviewer, a material correction
and paired fresh verdicts that omit or address the exact original finding.
A separate local native session must recover the pending question and plan.
Compare a mismatched plan and verify that the host withholds approval.

### Proof strategy

| Scenarios | Real boundary and proof | Limit |
| --- | --- | --- |
| R1 identity and optional adjudication | Installed CLI with authenticated coordinator receipts; self-adjudication refusal paired with fresh-adjudicator success | Simulated reviewers prove routing, not judgment |
| R2 disagreement, classes, evidence and currency | CLI integration using real config, finding selection, identity comparison and writer; current/stale and invalid/valid controls | Citation relevance requires semantic review |
| R2/R3 user scope and optional advice | Installed admission permits unaccepted advice and refuses accepted unfinished work or unresolved in-scope defects; real user interaction | NTB1.R4 owns the comprehension walkthrough |
| R4 pending and recovery | Separate real-process no-input exit and later-session recovery on each affected host | Proves only the participating local host and verified handoff |
| R5 results and retry | Installed disposition/action matrix, fresh-verdict admission and unchanged retry refusal; variable-count lower-level proof | Logging alone never proves correction or approval |

Claude Code and local Codex require installed interactive and headless proof.
Cloud delivery and qualification are deferred. The November 22 decision assigns
Cursor local and Cloud Agents to XCJY86. OpenCode remains with #7491.

Admission proof also pairs two tickets to prove unrelated work remains eligible,
and exercises the implementing agent proposing a narrowing at the real scope
decision boundary. TypeScript and the installed testing guide apply; add no dependency.

The Technical Builder gets evidence and one action without a third-provider
requirement for logging. The Non-Technical Builder gets a plain scope choice;
tests establish mechanics. This child supplies its pending-scope and dispute
messages to the parent NTB1.R4 walkthrough owner for the understanding check;
this child cannot claim comprehension proof before that evidence exists.
The Maintainer gets one shared writer/router and mixed-version/parity proof.

**Delivery boundary.** This plan describes the accepted child. PR #9101 delivers
the evidence-backed blocking-disagreement path through both planning admissions.
Its existing implementation at 57549891f supplies the writer, unchanged retry
guard and signed per-finding resolution. 26FK42 owns the remaining delivery of R1 independent optional adjudication,
R3 scope and optional-classification routing, R4 local Claude Code and Codex
pending-question recovery, and the rest of the R5 outcome matrix. 5F5ZZA owns
the underlying optional-strengthening policy. It does not discharge this
child’s obligation to use and prove that policy. The later 26FK42 slices and
their local-host evidence must finish before this child can close. For a blocked user show what decision remains disputed, why
the review cannot advance it and one action in plain language.

### Decision status on the delivery revision

| Decision | Implemented and observed at 57549891f | Remaining design or evidence |
| --- | --- | --- |
| Extend disposition and admission | The CLI records a blocking dispute; both gates withhold admission on a generic fresh pass and use an addressed judgment for the exact origin. The paired public CLI proof used a controlled reviewer. | The complete classification and scope decision matrix remains proposed for the remaining 26FK42 deliveries. Review found a retry gap after a generic corrected pass: a repeated request must launch zero reviewers until a further material change. |
| Portable question, current authority | The ticket stores the origin and evidence. The coordinator authenticates the fresh verdict. | Authenticated scope handoff and recovery across separate local host sessions require their own delivery and evidence. |
| Atomic history and stable admission | The writer rechecks its input and preserves the earlier entry. An unchanged retry is refused. | Reusing a human approval after accepted requirements change is a known dependency defect on this revision. A positive legacy control and closure require joint verification. |

This design uses the November 14 child and parent decision preserved at
dea530159. The parent amendment at 19e9335a2 restores the accepted TBU5 job from
that revision. Cross-agent Claude Product Plan review
73efe205-83ef-4754-a46a-05a56f25b540 approved the amended spec. The public
reconciliation command recorded the current child binding. R1 excludes the
originating reviewer as sole adjudicator; R3 consumes TBU4.R15 for optional
classification. This amendment changes only 26FK42’s job-bound digest.

## Decisions

### Recorded Decisions

**Decision:** Extend existing disposition and admission.
**Choice:** Extend record-review-disposition with explicit class, reason and
supporting accepted requirement or plan text; preserve the existing decline
invocation. Select findings from authenticated coordinator provenance for this
ticket and review kind, including changes-requested reviews. Reject unknown
classes, absent origin, inconsistent provenance or missing evidence. Use the
coordinator's actual reviewer, not reviewer-authored identity.
**Alternative considered:** Separate arbitration service or command family.
**Rejected because:** Logging correctness disagreement needs no new review engine.
**Evidence reference:** Current review-disposition, job and phase-admission code,
shared scope contract and child R1–R5.
**Retrieval date:** 2026-11-14.
**Applicable version:** Design source fd784a2fd; delivery evidence checked against 57549891f on 2026-12-05.

| Input | Record and gate effect | Next action |
| --- | --- | --- |
| Nonblocking advice | nonblocking-disagreement; otherwise eligible review remains usable | Continue normal review |
| Blocking correctness/relevance | unresolved-blocking; plan unapproved | Material correction and fresh passing review |
| Currency | current or stale from existing provenance | Continue or refresh review |
| Scope proposal without user | pending-user-decision; scope unchanged | Ask user to accept or decline |
| Optional classification | pending-classification; retain supported gate effect | Obtain fresh eligible classification |
| User acceptance | accepted; update authoritative scope and required work | Deliver and freshly review accepted work |
| User decline | declined; boundary unchanged | Fresh review if the disposition materially changes its basis |

An originally nonblocking suggestion stays nonblocking while classification is
pending. An author's optional label cannot clear a blocking in-scope defect.
A grounded classification may remove an incorrect blocking label; adjudicator
scope expansion instead becomes a user-owned pending choice. No classification
result itself approves a plan. After correction, the normal reviewer may review
the new plan; that is not sole adjudication of the original disputed finding.

Optional adjudication excludes the origin's authenticated agent family.
Derive candidates from existing configured routes and retain their actual
independence; reduced author-family feedback is not independent adjudication.
Exhaustion retains pending classification and routes the proposed extra work to
the user's existing scope decision, rather than repeating an unavailable review.
User decline records the exclusion; a fresh review must judge the corrected basis
and still blocks any independently supported in-scope defect. Acceptance updates
scope and requires delivery and fresh review. Record accepted scope through the
existing Product Plan or ticket scope owner, using that owner's normal write
and review workflow. The pending question is the recovery record until the
authoritative scope write succeeds. A session interruption before that write
leaves the old boundary in force and the same question available. Once the
authority changes, the old planning receipts are stale even if the author has
not yet updated dependent Rules, scenarios or plans. Resume the existing
behavior and planning gates from that change. Keep unfinished accepted work
visible and block advancement until the updated artifacts and plan pass those
gates. There is one scope owner and no cross-file transaction.

Show the exact proposed addition, removal or narrowing and its current
boundary to the user. For an eligible existing nonblocking decline, use the
CLI's terminal confirmation. Show the exact proposal, review ID, finding
identity and accepted boundary together. Under the existing ticket lock,
recheck those inputs against the prompt before recording the decline. An
identical saved decline can be recovered from the ticket.

For a scope change, the Product Plan or ticket scope owner presents the exact
proposal and records the authorized decision in the authoritative artifact.
Use one write for the accepted scope and its decision reference in that same
artifact. The reference binds the pending question's ticket, review kind and ID,
finding fingerprint, exact proposal and prior accepted-boundary digest. The
reader reports that question as accepted only when the current owner artifact
contains that exact binding and the existing user-gated decision authenticates it.
The reader verifies the host-user decision or the user-gated Product Plan approval
for those exact bytes. A builder-authored binding without this authority stays
pending, including one proposing a narrower scope. Pair that refusal with a
genuine accepted user decision. The disposition command does not write acceptance
or infer it from matching scope text. It preserves the pending record as history.
There is no second decision write or cross-file transaction. Before the owner
write, recovery presents the pending question; after the write, recovery finds
the accepted binding and does not ask again. If a retry finds an identical
binding it reports the recorded acceptance without reapplying scope. A missing
or conflicting binding gives no approval and requires the current owner's
decision path. Changed Rules and artifacts still go through normal review;
accepting scope grants no plan approval. Prove the before- and after-write
cases and an unrelated scope edit with the same text and no matching binding.

A user scope choice is not an independent classification verdict. In particular,
do not write a 5F5ZZA nonblocking decline for a blocking-origin finding. If
classification is exhausted, preserve that finding at its original severity.
The existing scope owner may record the user's exclusion as a Product Plan
decision, which a fresh review can assess as changed upstream context. The
original finding stays unresolved until that review distinguishes the excluded
proposal from any genuine defect. If the exclusion is already authoritative and
unchanged, repeating the choice does not qualify another dispatch.

Headless work preserves the exact question
and returns that human action without approval. Do not install providers,
alter qualification, add counters or impose a fixed correction-pass cap.

User decisions use the existing host-user boundary: interactive confirmation or
an actual user response authorizing the specific scope change. An agent assertion
or noninteractive supplied choice is not a user decision. Preserve earlier
explicit authorization rather than ask again. Acceptance updates the ticket or
parent and its Rules/scenarios through the existing behavior workflow; the gate
names accepted unfinished work. A decline never clears unrelated correctness.
This reuses user-owned scope across all stages, not a second dispute-only policy.

CLI outcomes: changed/0 for a new nonblocking record or confirmed choice;
healthy/0 for an identical nonblocking result or current currency;
action_required/2 for pending authority, unresolved blockers, staleness, unchanged
redispatch, contention or unavailable handoff; failed/1 for invalid input or
provenance. JSON returns disposition, finding identity, gate effect and one action.
No-input/non-TTY never prompts. Offline permits local recording and comparison,
but required network classification/handoff returns action required. Only
classification dispatch or existing host handoff has a network effect.

**Decision:** Portable question, current local authority.
**Choice:** Versioned ticket records bind ticket/review kind, review ID, finding
fingerprint, authenticated origin family, plan and boundary digests, reason,
evidence, disposition and action. Preserve exact reviewed plan bytes alongside
the ticket in the host's ordinary authorized work handoff. Keep authenticated
jobs in their existing local authority store. Display the same pending question
after recovery, but obtain current authenticated evidence before resolving it
or admitting a plan if the old evidence cannot be verified.
**Alternative considered:** Record acceptance before the scope write or infer acceptance from matching text; export the integrity key, automatically commit only
the ticket, or make an optional external tracker authoritative.
**Rejected because:** An early acceptance can outlive a failed scope write and matching text does not prove user authority. Keys are private; ticket-only export loses plan context;
one-way tracker sync is not an authority/recovery channel.
**Evidence reference:** [NIST MAC overview](https://csrc.nist.gov/projects/message-authentication-codes),
current job key/path binding, [Claude cloud workflow](https://code.claude.com/docs/en/claude-code-on-the-web)
and [Cursor cloud handoff](https://cursor.com/docs/cloud-agent).
**Retrieval date:** 2026-11-14.
**Applicable version:** Current receipt code and host docs checked on that date;
conceptual evidence only, no external code reuse.

The local no-input operation returns pending without reading interactive input.
The host completes its ordinary authorized branch/artifact handoff with ticket
and plan together; confirm their contents before claiming recoverability.
The host workflow's coordinating agent owns confirmation after CLI exit: inspect
the completed handoff's ticket and plan bytes and report their identity and result
in the session handoff. A later session verifies those bytes itself; a prior
success claim is not authority. No new background confirmation service is added.
No automatic ticket-only commit or unrelated-work publication is introduced.
If confirmation fails, return the limitation and one action with approval unchanged;
the pending question remains recoverable and the handoff is unconfirmed.
Use five seconds as the local no-input process proof budget, excluding separately
running review jobs, and 30 seconds for handoff confirmation.

On recovery, compare the saved plan/boundary and retain the same pending record.
If fresh evidence differs or omits the finding, retain pending-user-decision with
approval unchanged. Present the original question and changed evidence. The
action for the original review finding is to recover its authenticated basis or
leave it pending. If the user makes a new scope decision, record that decision
through the existing scope owner and its normal review path. That separate
decision changes scope only through the authoritative record; it leaves the
copied finding pending and supplies no original review or approval authority.
Copied terminal records likewise grant no authority without a current authenticated
basis. Retain any active review ID and collect it instead of launching duplicates.

**Decision:** Atomic history and stable admission.
**Choice:** Reuse ticket locking, compare-before-write and temporary-file rename.
Recheck ticket, boundary and receipt under the lock. Identical retries return
stored state; conflicts require a fresh read. A crash exposes the old or new
ticket; failed writes grant nothing. Pending/log/bookkeeping records are excluded
from approval identity: logging is not material correction. Existing decline
projection stays unchanged: new-flow user declines use that same identity-bearing
record and stale the dependent review; only pending/log bookkeeping is excluded.
Scope changes and completed classification decisions
that materially change review basis invalidate the affected review kind and its
normal downstream dependencies. A fresh passing exact-plan verdict is required
before advancement; an unchanged disagreement refuses redispatch with its owner.
A current authenticated independent classification that removes a mistaken
blocking label changes the review basis for that finding, as does a user decline
through its existing identity-bearing record when it changes the accepted basis.
Use the finding identity and current boundary to bind these dispositions to the
fresh review, even when the plan text is unchanged. Keep all unrelated blockers
unresolved. A classification receipt qualifies fresh review and does not approve
the plan. For other unresolved blockers, cite the finding fingerprint and the
changed decision or accepted-boundary clause with before/after evidence.
Compare decision text after stripping Markdown presentation, comments and
whitespace: presentation-only edits, logs and unrelated changes are ineligible.
This comparison rejects obvious rerolls; it does not prove semantic correction.
The normal fresh reviewer receives the unresolved findings and correction map
and must explicitly judge whether each cited change addresses its defect. An
unaddressed finding stays unresolved even if the new review otherwise passes.
That authenticated judgment, bound to exact plan and boundary bytes, owns
semantic sufficiency; the author cannot self-certify it. Proof pairs cosmetic,
unrelated and real decision changes, and refuses a passing review lacking the
required blocker disposition. Confirming already-nonblocking classification does
not change the basis; changing a finding's supported gate effect does.

Use exact bytes for portable handoff. For admission, use the existing
phase-specific provenance: exact Implementation Plan bytes and normalized
Execution Plan identity. Ordinary checklist progress preserves the latter;
a stable Execution decision edit makes its receipt stale. Test both through
review status and admission.

For the R3 control, start with an otherwise eligible plan whose review marks
an outside-scope suggestion blocking. Bind an eligible independent
classification and fresh passing plan verdict to that finding, then check
advancement through the installed gate without doing the optional work.
Pair the same path with a genuinely in-scope defect that remains blocked.

The configured human design approval remains a separate boundary. An existing
user approval is usable only for its current plan, canonical contract and
accepted upstream context, under TBU1.R16 and TBU2.R11. No-input admission must
return pending human approval with the reviewed approach if this basis changed,
even after a fresh semantic pass over identical plan bytes. An unchanged basis
retains its approval without a second decision after Execution Planning. The
inherited same-bytes, changed-context behavior is owned by G1C9PP. Its
separate candidate has focused evidence but shared admission, compatibility and
joint proof remain open. YCFFNC owns coordinated activation and compatibility
for qualifying work already underway. This child consumes the shared gate and
keeps inherited proof pending until the integrated revision proves both; it
does not add a duplicate authority store. The independent optional-classification
control can be designed and tested separately, with the configured approval gate
disabled in that fixture and a genuine in-scope blocker as its negative control.
**Alternative considered:** Overwrite status or separate host-owned stores.
**Rejected because:** Those lose evidence or split authority.
**Evidence reference:** Current disposition writer and planning identity projector.
**Retrieval date:** 2026-11-14.
**Applicable version:** Design source fd784a2fd; current implementation and known gap at 57549891f, checked 2026-12-05.

**Finding resolution decision.** Scope the original review ID and finding
fingerprint to the ticket and phase. The fingerprint is SHA-256 of the UTF-8
JSON serialization of the ordered fields severity and message. It describes the
original finding and stays fixed when the plan changes. Carry addressed or
unresolved in the fresh authenticated verdict. A plan digest alone identifies
no individual finding. A separate resolution event would need another authority
and a coordinated commit with the verdict. Reading the result at admission
avoids that transaction. A crash before the signed job is durable leaves the
blocker open. Retrying admission reads the same evidence without mutating the
dispute. Retain legacy and superseded records and refuse missing authority.
Changing this design requires coordinated reader and writer upgrades.

### Data applicability

Data applicability: Extend ticket records, not a new store. Ticket owns the
portable question. The parent Product Plan owns scope shared across children
and inherited Rules. The child ticket owns a child-local boundary only within
that parent contract. Read the decision from the owner of the clause that
would change. If both would change, amend the parent first, reconcile the
child and review the dependent scope. A conflicting child field cannot
supersede the parent. If the process stops after the parent write, the parent
retains its authenticated decision; the stale child digest blocks admission
until reconciliation. The host-user provenance dependency belongs to 5F5ZZA.
On a host that cannot authenticate the user decision, preserve the original
boundary and the pending question. The coordinator owns review authority. Record
identity/relationships are specified above. The builder writes the evidence-backed disagreement; the coordinator authenticates the reviewer judgment; admission reads both. Existing project access, privacy and
retention apply; never export private keys or secret-bearing context. Purpose:
preserve an actionable decision without manufacturing approval. Compliance:
retain the existing project audit history and residency; introduce no external
data destination or new compliance claim. Host
handoff is the cross-system flow. Append history and explicitly supersede stale
bindings; no scheduled deletion or backfill. Existing declines remain readable;
unknown record versions are preserved but cannot grant authority. Rollback keeps
new records as history and requires a current runtime to resolve them.

Measurement applicability: skip: no quantitative Product promise. Process budgets
are proof limits, not new user-facing performance targets.

## Design alignment

Architecture applicability: Shared record lifecycle and admission basis change;
[Disputed Planning Findings](../../architecture/disputed-planning-findings.md)
records the lasting ownership and trust boundary and the current verification
limits. Honor its planning-provenance and
approval-ledger decisions. Structure enforces: real admission tests prove blocked
correctness and permitted advice. Automate ceremony, not authority: user scope
choices and NTB1.R4 walkthrough retain control and establish comprehension limits.
One owner: all hosts use the shared router/writer, with installed parity proof.

## Known deviations

The user changed the contract on 2026-11-14: automatic correctness arbitration and
the earlier draft's blanket third-agent requirement are removed. Optional
classification and local host recovery remain required. Vendor documentation is not
real-host proof. #7481 receipt limitations remain; do not
claim stale review evidence is current or alter review policy to progress.

## Doc impact

Document the CLI dispositions, user-owned scope, recovery action and two-agent
optional-classification limit. Explain confirmed versus unavailable handoff and
advisory surfaces.

Rollout and rollback: YCFFNC owns host activation. Release matching readers and
writers together. The user chose on 2026-11-14 to require updated Safeword on
every participating host before using this feature. YCFFNC confirms matching
feature-capable installations before activation; incomplete upgrades leave the
feature inactive. Expand only after installed and recovery proof. Do not roll
back affected projects while dispute records remain unresolved. On false
approval, lost records or incompatible reads, stop feature use, retain history
and repair with the updated runtime before resuming. Older versions do not
enforce these new protections; deliberate old-runtime use and automatic
mixed-version protection are outside the accepted guarantee. This is a
coordinated-upgrade requirement, not a new runtime-version enforcement system.

## Assessment triggers

Reconsider if handoff loses the question or plan, host-user authority cannot be
established, bookkeeping stales its own review, optional classification repeatedly
remains pending, or recovery consumes more review work than the judgment restores.
These trigger design reassessment, not new counters or automatic scope changes.
