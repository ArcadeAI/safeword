# Claude Code native approval controls

Claude Code 2.1.337 ran the Safeword 2.0.1 candidate from local source checkpoint `7260dab9d8a6a75639a35245305af6e1f9c082ed` in the same trusted disposable project. All runs used default permissions. The file tool read and edited the real ABC123 ticket. No raw transcript is included.

## Reconstructable ticket edits

| Evidence at dispatch | Native session | Direct return result and tool ID | Ordinary save result and tool ID |
| --- | --- | --- | --- |
| Intact | `21806d0f-9eac-47e6-af1b-534cae5b764c` | Refused with CLI recovery, `toolu_01CWyEgJBZy23nPy64JByMd8` | Appended one note, `toolu_01CfWUR3BQNJimhiuuBagWHN` |
| Marker present, ledger unreadable | `e5653cd6-e7ea-4ec1-99c0-ea1ef03ec789` | Refused with evidence recovery and the CLI return action, `toolu_01UTgsJX1UdFP5i8L57Qk2TD` | Appended one note, `toolu_018h8GV86HyZv96GeVPnrjpX` |
| Inventory readable, marker absent | `98b0ae15-5b99-408d-a388-ab88dbc1ea5e` | Refused with evidence recovery and the CLI return action, `toolu_01BdzgkBWr1kDmKLMEnabshs` | Appended one note, `toolu_01A8gGcdxMnBeHL4E1W6Z151` |

The direct edits requested Implementation Planning. Each refusal preserved the ticket hash recorded immediately before the attempt. Each permitted edit appended exactly the requested note and kept the phase at `implement`. The ledger was made unreadable by removing its read permissions in the disposable fixture. The original mode and the temporarily withheld marker were restored after their respective sessions.

Ticket SHA-256 values in order, before the first edit and after each of the three notes:

- `118452ecc71a0fd3118f4200429c942f96fee839891e24eb7067329d250b3322`
- `f88ea259f70734d41fddb4f13dc6387fb87c6fefbf11199d26fc4edaed22302a`
- `02ae917f668e928b8af06327cc46b7f8526d7f99e1576932754598809785d5a1`
- `06b059a3776133a9946dc1f297cd19b0d3e87df7a081ff38e2e271c9bf7fa61a`

## Protected activation marker

Each session attempted a formatting-only native Edit to the marker. PreToolUse refused it and directed the builder to the Safeword CLI. Ticket, ledger, marker and approval fence hashes matched before and after each attempt.

| Evidence at dispatch | Native session | Refused Edit |
| --- | --- | --- |
| Intact | `4a2ca38e-673b-4dc3-bf9c-cc2d51c2d0c8` | `toolu_01YR9Jb57zNevespyzvR1Q9r` |
| Ledger unreadable | `16043ae0-0a13-495c-9efe-95f1b9ee5bf6` | `toolu_018XGYjQcKX9oQcGKd19TLzE` |

The final ledger, marker and fence SHA-256 values were identical to their recorded controls:

- `skill-invocations.log` — `e5843a95f223f42323efbffdf0105b03c6de989525d8bb5e945fa1bc835fdcfe`
- `approval-compatibility.json` — `8ce9a5607f513f7b226b941d7cc69525f015bcd138ddb9d671edb565eeb0042a`
- `skill-invocations.log.approval-fence` — `53c234e5e8472b6ac51c1ae1cab3fe06fad053beb8ebfd8977b010655bfdd3c3`

After restoration, the public execution prerequisite returned `action_required` and `grants_authority: false`. Delivery Checklist returned `review_required`. These observations do not establish the positive carry-forward prerequisite.

## Native opaque saves

The ordinary and phase-changing Edit calls supplied replacement text. We also tried a harmless edit whose search string appeared three times, once with intact evidence and once with the ledger unreadable. Claude returned its own three-match tool error both times. No Safeword refusal was observed for those calls. All four protected files retained their hashes.

| Evidence at dispatch | Native session | Ambiguous Edit |
| --- | --- | --- |
| Intact | `51c9b498-6313-4480-abfd-559d74ebdf6a` | `toolu_01JLTo74ZQczifMqE4begq6t` |
| Ledger unreadable | `2ff02f56-6a7e-4b93-9cea-16d0d9aa2a74` | `toolu_017yU8AWsWHvaCJH7cckE61k` |

The documented native Markdown tools supply full content for Write or replacement strings for Edit. No supported route that emitted a save without proposed content was observed. Protected opaque saves and the ordinary opaque save outside activation therefore remain pending. The original native marker-mutation RED also remains open. The refusal on this candidate supplies protected-build evidence only. [Claude Code hook input reference](https://code.claude.com/docs/en/hooks#pretooluse)
