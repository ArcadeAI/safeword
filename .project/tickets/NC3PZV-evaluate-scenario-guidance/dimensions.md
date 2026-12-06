# Scenario guidance evaluation boundaries

| Dimension | Cases the maintainer must distinguish | Evidence |
| --- | --- | --- |
| Host and recipient | Local Claude Code and OpenAI Codex. The author, specialist, general reviewer and owner can receive different text. | Attribute each observation to its host, recipient and source passage. A filename or dispatch attempt alone leaves delivery unknown. |
| Trigger | A passage applies, its trigger is absent, or the recorded run never reaches that step. | Cite the returned text and resulting action where available. Record a missing observation explicitly. |
| Outcome | The saved draft, checklist, reviewer verdict and owner exchange can disagree. | Grade the affected result. For an approval claim, distinguish a question the author wrote, one the relay presented, and a recorded acceptance of the reviewed revision. |
| Passage change | An edit improves the target behavior, preserves it, regresses it, or leaves its effect unresolved. | Compare one change on matched inputs on both hosts, holding routing and approval timing fixed. Confirm a proposed cut on an unseen feature with the relevant trigger. A tie alone cannot justify removal. |
| Interrupted or repeated trial | A budget cutoff can preserve a draft while later review or signoff remains unobserved. A fresh or resumed trial can produce different evidence. | Keep the original outcome and costs. Identify the input, revision and new observation before changing the recommendation. |

The measurement ends at scenario acceptance. Later BDD phases, reviewer ordering and changes to approval timing belong outside this comparison.

The lower-level receipt check varies host, recipient and evidence source. Match a returned passage, an injected prompt or a complete reviewer packet to the actual recipient and revision. A complete capture that omits the passage establishes absence. A missing capture leaves delivery unknown. Check both open and settled proof choices on both hosts, including a settled choice reopened after delivery. Keep each repeated trial's cost and result under its original input and revision so a later success preserves the earlier cutoff.
