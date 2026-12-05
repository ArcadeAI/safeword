# Does Harbor distinguish a returned tool from one that has never been lent?

**Keep the returned-tool case as a grader regression.** All six raw judgments distinguished the saved draft from the repaired one. Harbor could score five of them. The sixth named the right scenario but returned a separate verdict for each example, leaving the requested bug ID without a score. The calibration therefore missed its six-of-six requirement.

| Complete feature presented to the grader | Expected result for the new bug                                 |                           Valid grades |                   Raw judgments |
| ---------------------------------------- | --------------------------------------------------------------- | -------------------------------------: | ------------------------------: |
| Original 19 scenarios                    | A CLI that permanently refuses to re-lend returned tools passes |        3/3 missed the bug, as expected |                      3/3 agreed |
| Same draft with one additional scenario  | That CLI fails the new scenario                                 | 2/3 caught the bug, 1 invalid response | 3/3 identified the new scenario |

The approved plan says staff must return a tool before lending it again. In the original draft, returning a drill removes it from the active listing. Both the correct CLI and the buggy CLI can do that. Separate examples that start with an available tool also pass. The added example has Ana borrow the drill and staff successfully return it. Staff then lend that same drill to Bo. The lend must succeed and a fresh listing must show Bo with the drill. A permanent refusal fails at the lend. The Gherkin parser placed the added example under the existing return rule. Removing it restores the original file byte for byte. [Original run and specialist finding](amended-equipment-scorecard.md)

Each call received the complete feature, the same approved plan and one retrospective bug description. The expected answers, specialist finding and other draft stayed out of the packet. The original 13-probe score remains 13/13. This experiment used the existing rubric, model and citation validator, with three fresh calls per feature.

In the rejected response the grader invented 21 scenario-specific IDs and marked just the added example as catching the bug. The reason and quotation describe the right return and second lend. The validator correctly rejected the ID mismatch. We retained the first attempt from every run. Across the five valid receipts, one also flagged the _existing_ requirement for byte-identical file contents after a failed save. The approved R7 protects existing loan data but does not explicitly require byte identity for that operation. No valid receipt flagged a duplicate.

The six Claude Sonnet 4.6 grader calls cost **$1.13** ($1.126555 metered). No author or reviewer session ran, and no product question arose. All 23 intake and 20 scenario tests passed. The evidence includes the two features, historical input digest, probe, grading attempts, citations, meter and a replay check. [Evidence and replay instructions](controls/relend-grader-calibration.tar.gz)

Keep both fixtures and the strict ID validator. The next grader change to test is to constrain the output to exactly the supplied bug IDs, once each. The paired judgments support using the bug as a diagnostic. Reliable automatic scoring on this pair is still unproven.

The [schema comparison](probe-schema-scorecard.md) tested that change against this pair and the ten-bug shift controls.
