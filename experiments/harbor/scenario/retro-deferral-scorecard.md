# Keep the scenario question last while approval is pending

**Keep the state-based deferral for integration.** In two native Codex replays, the café and CSV questions each appeared once, remained the final message, and received one recorded acceptance. The existing Stop hook displaced both questions with retrospective filing. Reopening all six sessions added zero questions.

| Stop behavior                                         | Café visible asks / final asks / acceptances | CSV visible asks / final asks / acceptances |
| ----------------------------------------------------- | -------------------------------------------- | ------------------------------------------- |
| Existing filing hook                                  | 1 / 0 / 0                                    | 1 / 0 / 0                                   |
| Defer filing only on a word-for-word match            | 0 / 0 / 0                                    | 1 / 0 / 0                                   |
| Defer while this turn has a current, pending approval | **1 / 1 / 1**                                | **1 / 1 / 1**                               |

The exact-text café author recommended repairs. It never asked the user to approve. The CSV author did ask, using different wording, so the exact-text guard missed it. In the successful runs, the decision to defer filing used the recorded session, turn, review IDs and reviewed input hashes. Harbor still required the actual final message to request signoff before it would accept anything.

## What happened to the feedback

We seeded one synthetic item through Safeword’s real retrospective queue. In both successful sessions it remained in durable storage with zero filing attempts while the user was deciding. Harbor recorded the routine answer against the reviewed version. Retrying the same acceptance inserted zero additional records. We then invoked a later Stop directly. It requested filing, staged the same bytes, and recorded the first filing attempt. No feedback went to an external tracker.

We also ran 66 offline Stop evaluations across two fixtures, three hook variants and eleven conditions. These fed identical messages to all three variants, including the actual word-for-word café handoff from the previous writable trial and a paraphrased signoff. The state-based guard yielded to ordinary filing for an unrelated turn or session, changed feature, plan or receipt, a new reviewer objection, a prior acceptance, and a missing pending request. A repair message on the original pending turn also retained the foreground. Deferring a background filing request grants no consent.

## Scope, quality and cost

Each arm used a new native Codex session with the same neutral prompt and frozen reviewed inputs. We used the archived Codex Stop source from the writable café trial and changed only its decision to enter the retrospective filing gate. Both reviews and the grades were carried forward. The café draft caught **13/15** hidden bugs. CSV caught **9/10**. Neither had a graded invention or duplicate. This comparison tests the handoff after clearance. The café source reviews ran in order. CSV uses the earlier cleared checkpoint where the two reviews had overlapping runtimes. [Writable café trial](writable-handoff-scorecard.md) · [CSV source and later objection](csv-handoff-scorecard.md)

The relay accepted CSV automatically. For café, it treated an advisory about how to observe concurrent commands in a test as a decision needing an operator. We checked the specialist’s warning and the frozen contract, then applied the existing routine-approval authorization. No new product decision arose. Codex used shell tools in the replays. No explicit skill call was recorded. The six scored author sessions cost $0.0815 and routing cost $0.3796. An initial setup rejected the historical CSV review ordering while the launcher was starting. We excluded all four startup sessions, corrected the fixture assumption, and counted their $0.0401 in recorded usage. **Total recorded cost was $0.5011.** All 23 intake and 21 scenario regression tests passed.

The pending receipt and acceptance record lived inside an isolated replay. The next shipping check is to issue and clear that state through Safeword’s real review coordinator during a writable run, with retrospective feedback already queued. Require the same one-question, one-acceptance result and verify the later filing opportunity. [Frozen inputs, executable controls, terminal captures and receipts](controls/retro-deferral-results.tar.gz)
