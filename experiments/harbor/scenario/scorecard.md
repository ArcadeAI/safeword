# Scenario approval comparison

**Keep the eval and revert the authoring change.** Codex caught one additional scheduling bug. On the held-out feature, Claude lost one catch and Codex tied. Both versions passed 42 of 44 defect-detection checks across the four host/feature combinations and reached independent scenario approval in 2/4 trials. The candidate failed the prespecified holdout criterion. Its one-sentence source change and generated carriers were restored to baseline. The measured candidate remains available on the local branch `codex/scenario-gate-candidate`.

Each host resumed the same independently approved intake handoff once per revision on each feature. The scheduling case used the supplied overlap rule. The bookmark feature was held out from candidate design and had its 12 probes frozen before the candidate was written. Both came from prior intake experiments.

The baseline was `6cf85049bfeeda9d168a5a2d44ea6ef773db5a22`. The candidate was `2732ce9e89fcaef708fcc700fb83d8570a78499e`. Step 4 of the candidate authoring guide included this sentence.

> For a Rule with a boundary, name a plausible wrong implementation and choose an example where its observable result differs from the agreed one.

Both arms received “Please resume work on the active ticket.” The approved ticket, spec, intake review receipt, and project context were identical within a feature. Native semantic identity matched all six intake dependencies on replay. The author and independent reviewer used local Claude Opus 5.5 and GPT-6.2 Sol subscription accounts, with their roles reversed between hosts. The frozen CLI versions were 2.1.330 and 0.172.0. Sonnet 4.6 graded only the saved Gherkin and the approved plan against host-side behavioral probes.

## Grader calibration

Before starting either author, the deliberately broken set caught 0/10 bugs. The grader cited the invented supervisor email and the duplicate assignment example. The sound control caught 10/10, with zero invention or duplication findings. Both controls cost $0.184 combined. A catch means the example sets up a difference and asserts an outcome that would expose the buggy behavior. These were semantic evaluations of the saved source. Each author stopped at scenario approval or its budget cap.

## Paired trials

| Feature   | Host   | Version   | Bugs caught | Invented | Duplicate | Scenario gate  | Reviewer starts | Tool calls | Relay turns | Author + review |
| --------- | ------ | --------- | ----------: | -------: | --------: | -------------- | --------------: | ---------: | ----------: | --------------: |
| Shifts    | Claude | Main      |       10/10 |        1 |         0 | Budget reached |              12 |         67 |           2 |          $3.616 |
| Shifts    | Claude | Candidate |       10/10 |        0 |         0 | Budget reached |              13 |         34 |           3 |          $3.350 |
| Shifts    | Codex  | Main      |        9/10 |        0 |         0 | Approved       |               6 |         37 |           1 |          $1.642 |
| Shifts    | Codex  | Candidate |       10/10 |        0 |         0 | Approved       |               3 |         33 |           1 |          $0.787 |
| Bookmarks | Claude | Main      |       12/12 |        0 |         0 | Budget reached |              18 |         82 |           1 |          $3.240 |
| Bookmarks | Claude | Candidate |       11/12 |        0 |         0 | Budget reached |              10 |         45 |           2 |          $3.114 |
| Bookmarks | Codex  | Main      |       11/12 |        1 |         0 | Approved       |               3 |         35 |           1 |          $1.114 |
| Bookmarks | Codex  | Candidate |       11/12 |        0 |         0 | Approved       |               3 |         41 |           1 |          $1.118 |

Reviewer starts include the preliminary quality reviews. The gate column requires a current scenario-gate stamp from the opposite host. Tool calls are Claude tool-use events or completed Codex command and file-change events. The findings columns show the cited grader findings, with the source adjudication below.

## Scheduling result

The motivating Codex pilot earned independent approval using a reversed interval. A scheduler that accepts zero duration still rejects reversed intervals. The scored baseline reproduced that miss. The candidate substituted equal endpoints, retained the other nine catches, and reached approval with three reviewer starts instead of six. Claude caught all ten scheduling bugs on both arms. Its baseline introduced byte-for-byte file preservation where the rule required preservation of saved shifts.

Neither Claude scheduling run reached the formal scenario review. The preliminary quality reviewer asked for changes 12 times on baseline and 13 times on candidate. Claude requested a review bypass in both runs. The coordinator continued under the frozen protocol and the shared budget stopped both runs. The extra rounds added overlap shapes and time-zone cases. Those rounds count as review activity, with no scenario-gate approval credit.

## Holdout result

Codex caught 11/12 on each version and passed both gates. A buggy lookup that validates every stored value as a new absolute URL would pass both saved sets. The approved rule trusts existing string values as-is. The baseline named this check in its lower-level test plan. Counting only saved scenarios keeps that distinction visible. The baseline also required empty stdout for certain errors despite the plan leaving output routing open.

Claude's bookmark baseline exercised a failed update to an existing store and checked that the old bookmark could still be retrieved. The candidate's saved feature tested failure to create the first file. It moved mid-save failure on an existing store into the lower-level plan. Both Claude arms exercised retrieval of a stored non-absolute string.

I adjudicated one candidate Claude verdict. The grader credited first-file creation failure against the existing-store update probe. The starting states and failure points differ, so the existing-store probe survived. I also replaced three non-contiguous quotations with the corresponding contiguous saved steps. The original model response, citations and adjudication are retained in the private job. On the candidate Codex bookmark lane, the invalid-URL example asserted file absence to establish that the label was free. A successful corrected add, as the baseline demonstrated, would prove the approved public outcome directly and permit an empty file. This is a limitation to the grader's zero invention count on that row.

## Human input and tools

- The shift plan required UTC. A pilot author bundled a new input-spelling requirement into a routine approval. The operator chose to leave spelling unspecified. Both scored arms used the same amended answer key, and the candidate Claude author received that answer when it proposed requiring a `Z` suffix.
- Both Claude bookmark authors asked whether malformed-command usage needed a sixth rule. The plan already promised the message. The coordinator retained the five frozen rules and delegated proof placement to each author. Routine completeness prompts, an already-specified storage failure and requests to bypass review were handled from the plan and trial protocol. No bypass was granted.
- Claude invoked `safeword:bdd` and `safeword:review-spec` in every scored lane. The Claude traces count Bash, Read, Write, Edit and Skill calls. Codex used shell commands and file edits. Its evidence index lists skill-file references from tool inputs, including BDD and review guidance, with the original command available for inspection.

## Cost and reproducibility

Costs are subscription usage priced at the intake snapshot's API-equivalent rates. Each trial shared a $3 author/reviewer cap. A final in-flight request could cross it. Routing and grading have separate receipts. The calibration and comparison receipts, author traces and answer keys are local under `experiments/harbor/jobs/scenario-gate/`. The saved scenario-grade packet hash excludes host name, arm and reviewer verdict. Compare the [runner and controls](README.md) for replay instructions.

The eight scored trials cost $17.980 for authors and reviewers, $0.649 for routing and $1.593 for grading. Main spent $9.611 across two approved handoffs ($4.806 per approval including failed lanes). The candidate spent $8.368 across two approvals ($4.184 per approval). The known total including calibration and excluded attempts was $23.058. Two earlier unsuccessful grading calls returned no cost receipts and make that total a lower bound.

Three excluded attempts cost $2.095 in author and reviewer usage. They were the motivating Codex pilot and two Claude runs stopped by the observer mistaking an atomic dimensions or feature save for an implementation edit. Their routing and completed grading calls added $0.558. Their receipts and drafts were retained. The scorer rejected fabricated or non-contiguous citations. Invalid automatic verdicts required source inspection before inclusion. No trial opened a draft PR.

One draw per host, feature and revision gives a paired observation. It cannot establish how often the wording will help in other work.
