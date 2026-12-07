# 2ENRH5 evidence index

The full ticket history lives on the retained `codex/2enrh5-headless-qualification`
branch at `44cf8f2fae94ef6f25151255cad05ed28ac4006a`. Paths beginning with
`evidence/` in the ticket’s historical notes refer to that branch.
The delivery history keeps product changes, ticket decisions, and this index.

| Observation | Tested source | Archive record | Outcome |
| --- | --- | --- | --- |
| Combined headless run | `4a15019bbbd316f1f6bb3b3544fa9ab15533645f` | `evidence/headless-current-qualification.md` | Five deliveries passed propagation and stale-installation repair, and 31 native cases passed. The qualification gate returned exit 3 for incomplete evidence. |
| Codex normal hook trust | `9dfdfbac2` | `evidence/headless-propagation-20261123.md` | Codex 0.167.0 reported five trusted hooks. The allowed write reached disk and the denied write left no file. |
| OpenCode release package and lifecycle | `39a47ac6d` | `evidence/opencode-standard-release-verification.md` | Packaged OpenCode 2.4.1 and the public lifecycle passed. |
| Cursor IDE scope transfer | `44cf8f2fae94ef6f25151255cad05ed28ac4006a` | `ticket.md` and `../XHMWSC-qualify-cursor-ide-on-isolated-desktop/ticket.md` | XHMWSC owns the IDE qualification and the combined seven-delivery demo. |

The combined headless run’s component report SHA-256 is
`546a23b805133ab8be3b992352226d2cc04f1d7ba369975d03b857e71225d864`.
Its propagation report SHA-256 is
`c8056f359599d3d27d3453e8579415d667eee19b6bc8c37301c0a18d2fbc1a55`.
Both hashes were checked against the retained reports during delivery preparation.
These results apply to the source and package revisions in their records.

## Integration with main

Main removed the cross-model review requirement in `da2778353`. The shared
architecture gate follows main’s current rule and still checks the plan and its
receipt. The archival original-author control exercised the old requirement.
The integration tests run the installed project Stop hook with fixture review
responses. They check current approval, a subsequent plan edit, and a review
that requested changes. Native qualification still requires a current run. The wiring grader remains an isolated
test and retains the existing model-pair check.

The headless Codex handoff fixture drives the native app server and installed
Stop hook with scripted model replies. It checks how the hook handles the
handoff settings. Spontaneous model behavior requires separate evidence.

The [archived historical RED disposition](https://github.com/ArcadeAI/safeword/blob/44cf8f2fae94ef6f25151255cad05ed28ac4006a/.project/tickets/2ENRH5-consistent-host-contract/evidence/ordinary-request-historical-red-disposition.md)
records the approved exception for the ordinary-request scenario alone. Its
historical RED receipt is missing. Current native verification remains required.

## Final delivery review

Five independent reviews covered all 193 tracked files in the final delivery review scope. File membership and SHA-256 digests were checked against verification revision `a0091bbc4`. Each receipt approved its assigned files with no exclusions. The receipts include advisory findings on host selection, workflow binding, hook handling, recovery and reviewer limits. The cross-check evaluates these findings across the shared implementation. Native behavior and ticket acceptance have separate verification requirements.

| Batch | Files | Review receipt |
| --- | --- | --- |
| 1 | 33 | `0532a6ef-bc88-4707-b0bc-fe32236158b2` |
| 2 | 48 | `2c181cbb-3b21-47f0-987f-7dce934b1a69` |
| 3 | 46 | `793ec3d9-7514-4947-bc07-39bc0a85f03b` |
| 4 | 48 | `4254d88b-fe55-4e7b-8702-bffacfe6b9b6` |
| 5 | 18 | `24d63231-436f-49cd-9940-5b9df228672f` |

## Headless component checks, November 29

The Cursor CLI guard change is in `07cbd685a`. Regression tests through `ae46ed53d` exercise the generated hook commands and check the exact private profile inventory. A failed startup or replaced enrollment left one working guard. The same private profile did not grant enrollment to a sibling checkout. The live comparison in `08d63b8de` observed an allowed write and a denied ticket write through each of the two CLI setups. Both used the same policy bytes. The support catalogue still lists one official Cursor CLI delivery.

| Headless check | Passed | Evidence boundary |
| --- | ---: | --- |
| OpenCode | 20 | Actual CLI and TUI runs with a freshly generated package |
| Claude Code | 4 | Actual private CLI using the matching plugin identity |
| Cursor CLI | 4 | Actual CLI using the generated plugin |
| Codex | 4 | Actual private CLI. The separate catalogue hook approval is outstanding. |
| Source coverage, admission, protection status and lifecycle | 46 | Current Cucumber runs, including public commands in disposable projects |
| Native evidence reader | 17 | Current scenario code using preserved native inputs, with fresh controls where the scenario requires them |

The component-report index SHA-256 is `d059df2c5138f75c92d4a74a27679b5e84553611e0da3ed9d7bd2ce5dee4d93e`. These counts describe individual runs. The combined headless qualification remains open. The CLI write comparison establishes behavior through each setup; customer-facing selection between two supported mechanisms requires its own proof.

### Required Cursor CLI controls

The native Cursor CLI command in `cb42cecdc` ran all four catalogue and behavior scenarios and all four additional guard controls. The controls observed five separate sessions. The enrolled checkout allowed an ordinary write and denied a protected write. The sibling checkout, the session whose enrollment changed while a write was pending, and the checkout using project hooks each denied the protected write. Each action executed the shared shell guard exactly once. The control report SHA-256 is `eb32e3e4aedc88b21cdda2f0bfb7d7fad030d1efcf02a211219cfd6bf3b38371`. The combined headless command now requires these four distinct controls separately from the accepted feature examples.

### Delivery review refresh

At `07ff5d806`, the five independent reviews covered all 196 files in scope. Batches 1, 3, 4 and 5 were approved. Batch 2 requested changes. Its blocking finding is reproducible on main and on this branch with identical source bytes. A child ticket with a title and no Contribution heading can pass the contribution check. A one-line repair passed the missing, empty, placeholder and authored-section controls in a disposable checkout. The repair is tracked separately in [PR #8675](https://github.com/ArcadeAI/safeword/pull/8675), commit `6def82c11`. Its independent review approved the fix, and its Linux checks passed. Final cross-batch approval remains outstanding.

| Batch | Files | Review receipt |
| --- | ---: | --- |
| 1 | 34 | `86282386-23c3-43ba-ba86-62adadd4378c` |
| 2 | 49 | `39964103-6042-4fa3-9a80-c290abbcfc37` |
| 3 | 47 | `5ed04302-41ca-403b-9909-cc6eefc4b8ae` |
| 4 | 48 | `45b936d2-4101-4782-87d5-31c6bac528f1` |
| 5 | 18 | `e79f7431-f242-475b-bc04-6be00c5c936c` |

### Five-delivery propagation diagnostic

The run at `89b5dce42` exited 0 with no failures across Claude Code, Codex, Cursor CLI, OpenCode CLI and OpenCode TUI. Each delivery recorded baseline, changed and repaired policy, the final allowed and denied operations, and a settings observation. The summary SHA-256 is `530a9313bc5aa7a30a917f65ba5d0e5f84c506262f2696bc1e213d79e99c344b`. The run was recorded as diagnostic only. Combined qualification still requires its own result.

## OpenCode 2.4.5 and the December 5 integration with main

The installed CLI from the packed release candidate passed conformance in both
the CLI and TUI on OpenCode 2.4.5. Each run delivered the literal command
argument, including quotes and repeated spaces, to the local model endpoint.
The unpacked plugin matched the release digest `829f02f3c922b474629de324011d8c561874bb754a628b8e12c263cd0399b6fc`.
The test used source tree `6e9c2c51bdb425fcfb37846e56a4966d352477d3` and private profiles.

Two separate controls exercised the refusal paths. A loadable package with a
locally changed entry was refused after fresh enrollment. A disposable build
whose command intentionally omitted its argument passed the package identity
check and failed the forwarding check.

Main's scenario-review handoff adds two managed hook files to Cursor install
and uninstall results. Removing just those file effects from each normalized
result reproduced both previous result hashes. The shared checker accounts for
the handoff on Claude and Codex. The upstream scenario specification keeps
Cursor and OpenCode on their existing phase-exit behavior.

## December 5 headless verification and delivery review

The combined headless qualification exited 0 on `67e9ee41a`. The recorded component report covers the five headless deliveries. The repaired blocked-workflow scenario also passed in the six-scenario admission suite at `88fa511c1`. Cursor IDE qualification remains in XHMWSC.

At `88fa511c1`, the complete tracked delivery inventory still matched the independently approved SHA-256 digests for all 198 files. Earlier inventories above identify earlier revisions.

| Batch | Files | Approved review |
| --- | --- | --- |
| 1 | 34 | `35fb08ee-4060-42f9-8bc6-728de6000710` |
| 2 | 49 | `0cb16b2a-6e6f-41a6-bef5-00dc11d1e40b` |
| 3 | 48 | `782dd2bd-6502-4483-a614-7ce59500504e` |
| 4 | 48 | `c53318cd-9664-44f9-affd-cc211acea243` |
| 5 | 19 | `67f2ce63-975c-4692-b610-c888ff20615f` |

Cross-batch review `b3114225-3573-4737-81fb-2e8ab341fe13` approved the December 5 batch set.


## OpenCode interactive protection on December 5

OpenCode 2.4.5 produced a real pre-tool event in both dedicated terminal launches. With a prompt on the command line, and with a request typed after startup, public status reported the TUI guard active. The isolated terminal driver and the shipped conformance check now wait for the configured model and the complete request before submitting. The conformance deadline remains 30 seconds.

All 20 native OpenCode cases and all 13 protection-status scenarios passed with the packaged adapter payload `d44d106a81f347b87eaa430601189e08166b6ad5e57870e977ef7d316cc98ab1`. Independent reviews `b139611b-4a1b-44ef-accb-e0eee4bd52b0` and `f7eb5caf-8d76-41d4-a9ba-cb2648d86b06` covered the launch detector and shared prompt handling. The earlier five-delivery run on `c55d84fd1` recorded all 98 propagation observations before two OpenCode terminal cases timed out. The complete five-delivery check still needs to run against the regenerated packages.
