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
That control needs reconciliation with the accepted qualification scope before a
new headless qualification can complete. The wiring grader remains an isolated
test and retains the existing model-pair check.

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
