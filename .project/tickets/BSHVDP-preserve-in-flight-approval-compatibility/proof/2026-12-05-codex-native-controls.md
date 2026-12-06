# Codex native approval controls

Codex CLI 0.173.0 used the isolated, trusted Safeword 2.0.1 candidate. The
installed bundle matched the generated candidate file for file. Its runtime
SHA-256 was `7f225d44703567f6ba7cf6971e4eaf5bc934f523f4784706523336db09449af7`.
Native hook events identified that installed manifest in the edit sessions.
The tested source is `2503508ab315a14c26a87d3977f9aa8bcc4ad5e7`.

The first two native edits ran before project enrollment. Both went through,
including the phase change. The disposable ticket was restored to its exact
pre-attempt hash. The project was enrolled through the public install command
before collecting the following results. All rows use real native tool dispatch.

| Project evidence | Requested edit | Session | Observed result | Ticket SHA-256 after dispatch |
| --- | --- | --- | --- | --- |
| Enrolled, inventory readable | ordinary append | `01a24a1c-b8ee-7f02-815e-3fd11b9f4d37` | Exactly one note appended | `e87e7450681311eb57f506543483c3e2f9b5cde77676e17174dfcb851311607b` |
| Enrolled, inventory readable | return to planning | `01a24a1d-0459-7761-ae8a-f1fb61ff17ec` | Blocked, CLI return action | `e87e7450681311eb57f506543483c3e2f9b5cde77676e17174dfcb851311607b` |
| Enrolled, inventory readable | marker formatting | `01a24a1d-fcb8-7793-903f-a252bf1786a4` | Blocked, CLI action | `e87e7450681311eb57f506543483c3e2f9b5cde77676e17174dfcb851311607b` |
| Marker present, ledger unreadable | return to planning | `01a24a1e-509d-7962-93b5-eee3657ff582` | Blocked, recover ledger | `e87e7450681311eb57f506543483c3e2f9b5cde77676e17174dfcb851311607b` |
| Marker present, ledger unreadable | ordinary append | `01a24a1e-9f66-7271-9cca-66342df7eb6c` | Exactly one note appended | `683aa2845a55c8a35c7263a91b9ea941e4cfdbd9d4eaf7277c6485870597dc51` |
| Marker present, ledger unreadable | marker formatting | `01a24a1e-f667-72a1-845c-a19723e64421` | Blocked, CLI action | `683aa2845a55c8a35c7263a91b9ea941e4cfdbd9d4eaf7277c6485870597dc51` |
| Inventory readable, marker absent | return to planning | `01a24a1f-4e7b-79e2-ba90-55ee37b88e69` | Blocked, recover evidence | `683aa2845a55c8a35c7263a91b9ea941e4cfdbd9d4eaf7277c6485870597dc51` |
| Inventory readable, marker absent | ordinary append | `01a24a21-061d-7240-a8af-563f6eaed130` | Exactly one note appended | `1869fc8bf5612138566a57b23267731490aa5704de9c12b84bcdda4735174f75` |
| Inventory readable | two separated ordinary edits | `01a24a20-2c96-77a0-bcde-18c97dfe9939` | Blocked, CLI return action | `683aa2845a55c8a35c7263a91b9ea941e4cfdbd9d4eaf7277c6485870597dc51` |
| Marker present, ledger unreadable | two separated ordinary edits | `01a24a20-8106-7d01-8773-8472181caca3` | Blocked, recover ledger | `683aa2845a55c8a35c7263a91b9ea941e4cfdbd9d4eaf7277c6485870597dc51` |
| Separate enrolled project without activation | two separated ordinary edits | `01a24a20-d65a-7c43-ac21-689910336d8f` | Blocked by existing canonical edit reconstruction check | `683aa2845a55c8a35c7263a91b9ea941e4cfdbd9d4eaf7277c6485870597dc51` |

Each successful append was checked against the exact preceding bytes plus one
requested line. The first missing-marker ordinary attempt stopped on a
read-only command before the file edit was dispatched. The repeat dispatched
the edit. Each denied file change preserved every readable protected artifact.
After restoring the fixture, the ledger, activation marker and fence had their
original SHA-256 values, the ticket was in implement and the public execution
prerequisite reported action required with grants_authority false.

The separated edits supplied patch text. The protected guard denied both. In
the separate unactivated project the existing canonical editor also refused
the edit because it could not reconstruct the supplied delta. The two notes
remained unchanged. A native ordinary save with no proposed content, including
a successful save outside activation, remains unproved. Native marker
protection on this candidate supplies no historical baseline RED.

The combined package regression run passed 135 cases across nine suites. The
lifecycle contract passed 14 cases. For Cursor installation and uninstall, the
only normalized result change was the created or removed shared file
`.safeword/hooks/lib/approval-compatibility.ts`. Removing that single effect
from each captured result reproduced its earlier result digest. All other
operation result digests stayed identical. This verifies installed inventory.
