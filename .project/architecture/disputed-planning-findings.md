# Disputed planning findings

The builder records the original review, finding, rationale and cited accepted
evidence in the ticket. The existing locked writer rechecks its input before
atomic replacement. The coordinator alone authenticates the judgment. Admission
for the affected ticket and phase joins the original review ID and finding
fingerprint to the fresh signed verdict. The fingerprint is SHA-256 of the
UTF-8 JSON serialization of the ordered severity and message fields. A
correction preserves that original identity. An addressed judgment can clear
the matched blocker. Missing, mismatched and unresolved judgments leave it open.

The portable ticket preserves history. Local review jobs and their integrity
keys remain under the coordinator's access controls. The user retains ownership
of scope and design approval. Existing records remain readable and require no
backfill. An earlier runtime may ignore the new fields. Activate only with
matching readers and writers on all participating hosts and retain those
versions while any dispute remains unresolved. Stop activation and repair
with a capable reader if history or enforcement is lost.

A separate resolution ledger would introduce a cross-store commit. Matching
only the plan digest cannot identify which finding was resolved. Reading the
signed judgment at admission avoids both problems. Revisit if a host cannot
recover the pending question with the correct plan.

## User-owned scope decisions

When a proposal changes a parent Rule or a boundary inherited by children,
the parent Product Plan owns the decision. A child-local boundary is recorded
on its ticket only within that parent scope. A pending question references the
ticket, review kind and ID, original finding fingerprint, exact proposal and
previous accepted-boundary digest. The scope owner records the authorized
change and decision reference together. Recovery checks both the binding and
the authenticated host-user decision or user-gated Product Plan approval for
those exact bytes. Missing proof, an agent-authored binding or an unrelated
matching edit leaves the question pending. Recovery reports a matching
authenticated decision idempotently. Scope acceptance requires fresh reviews
of affected work and grants no plan approval. Older records carry history
without this authority. Keep readers capable of verifying the binding until
pending decisions have been resolved.
