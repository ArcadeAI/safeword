# Joint verification on the amended dispute packet

Tested commit `a49a52c8b417e0ec879402a8b898dc121db9b490` contains the
seven delivery files changed between `57549891f` and `19e9335a2` and the
compatibility candidate at `cb07138f1`. The seven files match the delivery
head byte for byte. The CLI and native plugin trees match the dependency
checkpoint. This is an isolated verification branch.

## Public CLI outcomes

All 135 tests passed in the nine package suites covering plan approval,
planning dispute admission, execution prerequisites, both delivery checklist
boundaries, inventory publication and lookup, native hook adapters, and
retirement transitions. The original changed-requirements case required a
fresh human decision even after a fresh reviewer passed identical plan bytes.

Three additional Cucumber examples exercised the public approval readers.
The omitted-ticket and changed-plan examples both passed. The uninterrupted
inventoried ticket still failed the positive control at
`packages/cli/tests/fixtures/approval-compatibility.ts:85`. Its execution
prerequisite did not report the earlier approval as satisfied. The execution
plan keeps carry-forward closed until the native proof is complete.

A separate public CLI exercise used a controlled reviewer to check the known
retry defect. After a material correction, both an omitted judgment and a
judgment for a different finding produced admission exit 2. Requesting review
again without changing the input produced exit 0 and increased the reviewer
count from two to three in each case.

## Outside-activation save

The disposable Codex project was enrolled and had neither an activation
marker nor an inventory ledger. In native session
`01a24c99-3137-71e0-bc73-e5f14e094d29` the app server reported completed
PreToolUse and PostToolUse events from the isolated candidate manifest.
The installed runtime and the candidate runtime had SHA-256
`7f225d44703567f6ba7cf6971e4eaf5bc934f523f4784706523336db09449af7`.
The native patch appended one requested note. Removing that line reproduced
the ticket's prior hash, and the phase remained implement.

| Ticket SHA-256 before | Ticket SHA-256 after |
| --- | --- |
| `32cacca6f50828a2b7ae8b2aec0551ec068e325d9a35e2e004e1c3a5a9dcd9d2` | `b0a26830b694ff9328419e17b594e70539c6dbab0cedfbdee915d0014c3ee7b1` |

Task 4 also requires a native ordinary save whose hook input omits proposed
content. The observed Codex patch supplied content. The earlier two-hunk
attempt also supplied a delta, and the canonical editor refused it.
The hook-adapter tests accepted a constructed contentless event outside
activation on both adapters. Those tests verify the adapter decision only.

The documented Codex patch hook receives the patch command. Claude Code Edit
receives the old and new strings, and Write receives the file content. The
available native evidence establishes no ordinary Markdown save with the
required missing-content input on either host. That native proof and the
original baseline marker RED remain open under the accepted plan.
[Codex hook inputs](https://developers.openai.com/codex/hooks/)
and [Claude Code hook inputs](https://code.claude.com/docs/en/hooks#pretooluse).
