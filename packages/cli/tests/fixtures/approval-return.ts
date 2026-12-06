import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { assertPriorApprovalContinues, invoke } from './approval-compatibility.js';

export const returnDestinations = {
  'Scenario Review': 'scenario-gate',
  'Implementation Planning': 'plan-implementation',
  'Execution Planning': 'plan-execution',
} as const;

export async function requireActivatedProject(root: string): Promise<void> {
  const activation = await invoke(root, 'project', 'activate-approval-compatibility');
  assert.equal(
    activation.exitCode,
    0,
    `Activation must succeed before exercising a return to planning: ${activation.stdout} ${activation.stderr}`,
  );
  await assertPriorApprovalContinues(root);
}

export function originalAuthority(root: string) {
  const directory = path.join(root, '.project/tickets/ABC123-feature');
  const records = readFileSync(path.join(root, '.project/skill-invocations.log'), 'utf8').split(
    '\n',
  );
  const prior = records.find(record => record.includes('"authorityRef":"human:fixture"'));
  assert.ok(prior, 'Original human decision must exist');
  return { prior, plan: readFileSync(path.join(directory, 'impl-plan.md'), 'utf8') };
}

export async function assertReturnRetiresApproval(
  root: string,
  requested: string,
  before: ReturnType<typeof originalAuthority>,
): Promise<void> {
  const directory = path.join(root, '.project/tickets/ABC123-feature');
  const phase = requested === 'plan-execution' ? 'plan-implementation' : requested;
  assert.ok(
    readFileSync(path.join(directory, 'ticket.md'), 'utf8').split('\n').includes(`phase: ${phase}`),
  );
  assert.deepEqual(originalAuthority(root), before);
  const executionOutput = await invoke(root, 'ticket', 'execution-prerequisite', 'ABC123');
  const deliveryOutput = await invoke(root, 'ticket', 'delivery-checklist', 'ABC123');
  const execution = JSON.parse(executionOutput.stdout);
  const checklist = JSON.parse(deliveryOutput.stdout);
  assert.deepEqual(execution.errors, []);
  assert.deepEqual(checklist.errors, []);
  assert.ok(
    execution.findings.some(
      (finding: { code: string }) => finding.code === 'missing_accepted_approach',
    ),
    'Return must require current human approval for unchanged plan bytes',
  );
  assert.deepEqual(checklist.data.pending_human_items, ['item-11']);
  assert.equal(checklist.data.merge_authorization, 'pending');
}
