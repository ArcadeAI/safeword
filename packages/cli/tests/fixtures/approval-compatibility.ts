import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { appendDesignDecision } from '../../src/review/approval-ledger.js';
import { runCli } from '../helpers.js';
import { admitThroughInstalledCli, executionPlan, featureFixture } from './delivery-cli.js';

export function inFlightProject(): string {
  const digest = createHash('sha256').update('# Implementation Plan\n').digest('hex');
  const checklist = executionPlan().replace(
    /^\| item-11 .*$/mu,
    () =>
      `| item-11 | completion evidence | Deliver completion evidence. | human | | pending_human | missing | | design-approval:ABC123:${digest} |`,
  );
  return featureFixture(true, 'implement', checklist);
}

export async function recordPriorApproval(root: string): Promise<void> {
  await admitThroughInstalledCli(root, undefined, true);
  const plan = readFileSync(path.join(root, '.project/tickets/ABC123-feature/impl-plan.md'));
  const decision = appendDesignDecision(path.join(root, '.project/skill-invocations.log'), {
    ticket: 'ABC123',
    planDigest: createHash('sha256').update(plan).digest('hex'),
    decision: 'approved',
    authorityRef: 'human:fixture',
  });
  assert.equal(decision.status, 'written');
}

export function invoke(root: string, ...args: string[]) {
  return runCli([...args, '--cwd', root, '--json', '--no-input'], {
    cwd: root,
    env: { SAFEWORD_REVIEW_KEY_ROOT: path.join(root, '.review-keys') },
  });
}

export async function assertPriorApprovalContinues(root: string): Promise<void> {
  const execution = await invoke(root, 'ticket', 'execution-prerequisite', 'ABC123');
  const delivery = await invoke(root, 'ticket', 'delivery-checklist', 'ABC123');
  const prerequisite = JSON.parse(execution.stdout);
  const checklist = JSON.parse(delivery.stdout);
  assert.deepEqual(prerequisite.errors, [], execution.stdout);
  assert.deepEqual(checklist.errors, [], delivery.stdout);
  if (prerequisite.data.prerequisite_status !== 'satisfied') {
    assert.deepEqual(
      prerequisite.findings.map((finding: { code: string }) => finding.code),
      ['missing_accepted_approach'],
      execution.stdout,
    );
    assert.deepEqual(checklist.data.pending_human_items, ['item-11'], delivery.stdout);
  }
  assert.equal(
    prerequisite.data.prerequisite_status,
    'satisfied',
    'inventoried approval did not survive uninterrupted implementation',
  );
  assert.equal(prerequisite.data.grants_authority, false);
  assert.deepEqual(checklist.data.pending_human_items, []);
  assert.equal(checklist.data.merge_authorization, 'pending');
}
