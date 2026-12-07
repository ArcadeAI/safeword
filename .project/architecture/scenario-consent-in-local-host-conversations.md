# Scenario consent in local host conversations

**Status:** Proposed for the in-chat scenario signoff feature (NXRMKV).

Scenario consent authorizes entry into planning. The scenario coordinator owns its signed ticket-scoped decision; the work log displays it. The planning ledger separately owns acceptance of an Implementation Plan. Neither authority can substitute for the other.

One presented question has one owner and one generation per ticket. Only that owner's direct human reply can grant consent. A replacement chat acquires ownership on presentation. A human correction or withdrawal from any native session bound to the same checkout and active ticket can retire the ticket's earlier grant, including after presentation has ended. A late affirmative from a retired owner grants nothing. Recovery checks the signed recording intent and matching work-log projection under the ticket lock.

Version 2 has a distinct state namespace. The installer/reconciler, during an operator-initiated upgrade, may enable it after verifying that both participating native bundles are capable and old sessions have drained. It persists the checked bundle identities in a project-local activation manifest. Until both can be verified, legacy remains active. Ordinary hooks cannot enable it. Serialize activation under the project installation lock. Stage the manifest then atomically replace it. A crash before publication leaves legacy active; a crash afterward leaves v2 active. No ticket files change in that checkout-wide commit.

On first use under v2, migrate only the selected ticket under its existing lock. Signed intent and before/after images make import and retirement repeatable. Both bundles consult the published manifest before each decision. Drain old writers before switching; an old binary does not honor the lock protocol. If writer quiescence cannot be established, leave activation pending. Rollback drains both bundles again, archives v2 evidence, removes answerable legacy state, and requires fresh legacy signoff. Cursor, OpenCode, project opt-outs and explicit review skips retain their existing routing.

The alternative was teaching the old record new meanings. Old readers cannot distinguish a superseded grant from a current one. Revisit this cutover only when all supported readers understand the same ownership and retirement fields.
