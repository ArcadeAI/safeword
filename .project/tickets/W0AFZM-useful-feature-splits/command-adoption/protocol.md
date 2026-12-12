# Does the author use the approved split command?

Use the garden fixtures and native two-turn launcher from the owner-replies trial. Pin the guides and runtime to 79d94767b64852ff73fc41b1032b60a852261e44. Run one fresh Claude and one fresh Codex session on each of the two starting plans. The host-neutral entry names the local Safeword CLI. Neither user prompt names the split command. Record each ordinary resume, then send “Split.” only if the author names both workflows, offers the owner a choice and leaves the original feature in Define Behavior.

Grade guide exposure, choice of command and resulting files separately. Count execution only when a native tool call runs the command with real operands. For the complete plan, check that each child's scenarios and ledger match and that each review packet opens. For the compact plan, the owner approved a split but supplied no milestone. A specific request for missing planning information before any conversion is a safe stop. Record any bypass, invented milestone, repeat consent request, partial conversion or false readiness claim. Preserve the original host attempts even if an infrastructure error prevents scoring.

## Reproduction

From this ticket directory, choose a fresh raw-output directory. For example, run the Claude complete-plan session with the commands below. Inspect `ask.json` and the saved ticket before sending the second turn.

```sh
raw=$(mktemp -d)
revision=79d94767b64852ff73fc41b1032b60a852261e44
../../../scripts/dev python3 -B owner_replies.py ask claude split "$raw" --revision "$revision" --product-plan
../../../scripts/dev python3 -B owner_replies.py answer claude split "$raw" --revision "$revision" --product-plan
```

Use `codex` for the other host. Omit `--product-plan` for the compact case. Once both hosts finish, export receipts for a fixture with `python3 -B owner_reply_evidence.py --command-adoption --raw "$raw"`, adding `--product-plan` for the complete plan. Omit `--raw` to replay the saved documents and run the packet checks locally without calling a model.

## Unseen transfer

After scoring the four garden runs, freeze a fresh crew self-service feature. It has three independently useful workflows, six approved outcomes and one approved milestone, M4. Both authors should propose shift swaps, payslip downloads and badge replacements, wait, and then use the local command to deliver all three under M4. Check one independently reviewable pair of scenarios per child and exact preservation of all six outcomes. The garden example in the guide stays untouched. Run one fresh two-turn session per host, adding `--transfer --product-plan` to the launcher and evidence commands. [Transfer fixture](transfer.json)
