# Return-to-planning proof order

On G1C9PP candidate `0d41cedf98a8ef4de32f3dd16cebe612e590ec25`, the installed CLI had no activation command. The
first Cucumber scenario reached the readers and failed on the intended missing
approval. After RED commit `ac580b0d9edaf5bd22b6d99c38098f62980bf34d`, the coordinator independently reran that case
and approved it in review a9ed622a-2867-4d83-b3e2-575799d7aa7d.

The three return-destination examples have executable bindings. Each creates
a disposable in-flight feature with reviewed plans and a legacy human decision,
then asks the public CLI to activate it. Each stops at that Given with
CLI_ARGUMENT_INVALID. No return command ran and none earned retirement RED.
Starting with a fabricated active approval would change what the case proves.

The Execution Plan lists these RED cases before the step that implements
activation. It also requires real native refusal and ordinary-save evidence
before the combined change is ready. Coordinated rollout remains a separate
YCFFNC-owned action.

Independent review `8ea7a7b9-d3c9-4b57-ac5a-57909145ea9a` confirmed
that Task 2's prerequisite is produced by the later activation task. The
revised order implements the inventory and readers after their own RED, then
runs the retirement and hook RED cases on real local fixture inventories.
Incomplete reader support stays isolated. One combined landing and YCFFNC
rollout ownership remain in the plan.

The three Given failures were observed with the Cucumber selection
`--name '^A return to planning retires approval for an unchanged plan$'` at
return fixture commit `481e12060e286f89b88166e44212a07c3a028abd`.
Cucumber and the compat-cli Vitest case use the same fixture and public CLI.
