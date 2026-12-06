import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { Given, Then, When } from '@cucumber/cucumber';
import {
  inFlightProject,
  invoke,
  recordPriorApproval,
} from '../packages/cli/tests/fixtures/approval-compatibility.js';
import { admitThroughInstalledCli } from '../packages/cli/tests/fixtures/delivery-cli.js';
import type { SafewordWorld } from './world.js';

interface ApprovalWorld extends SafewordWorld {
  approvalProject: string;
  pendingApproval?: { missingApproach: boolean; pending: string[]; merge: string };
}

Given(
  /^rollout has completed and (the old approval matches the plan but the feature is outside the inventory|the feature is inventoried but the plan differs from its accepted plan)$/,
  { timeout: 120_000 },
  async function (this: ApprovalWorld, eligibility: string) {
    const root = inFlightProject();
    this.approvalProject = root;
    await recordPriorApproval(root);
    const file = path.join(root, '.project/tickets/ABC123-feature/impl-plan.md');
    const original = readFileSync(file, 'utf8');
    const changed = original.replace(
      '# Implementation Plan',
      '# Implementation Plan\n\nReview the adjusted work sequence.',
    );
    assert.notEqual(changed, original);
    const omitted = eligibility.startsWith('the old approval');
    if (omitted) writeFileSync(file, changed);
    const result = await invoke(root, 'project', 'activate-approval-compatibility');
    assert.equal(result.exitCode, 0, result.stdout);
    assert.deepEqual(JSON.parse(result.stdout).data.tickets, omitted ? [] : ['ABC123']);
    writeFileSync(file, omitted ? original : changed);
    if (!omitted) {
      const checklist = path.join(path.dirname(file), 'execution-plan.md');
      const digest = createHash('sha256').update(changed).digest('hex');
      writeFileSync(
        checklist,
        readFileSync(checklist, 'utf8').replace(
          /design-approval:ABC123:[a-f0-9]{64}/u,
          `design-approval:ABC123:${digest}`,
        ),
      );
      await admitThroughInstalledCli(root, ['plan-execution'], true);
    }
  },
);

When(
  'Execution and Delivery Checklist evaluate that feature',
  async function (this: ApprovalWorld) {
    const execution = await invoke(
      this.approvalProject,
      'ticket',
      'execution-prerequisite',
      'ABC123',
    );
    const checklist = await invoke(this.approvalProject, 'ticket', 'delivery-checklist', 'ABC123');
    const prerequisite = JSON.parse(execution.stdout);
    const delivery = JSON.parse(checklist.stdout);
    assert.deepEqual(prerequisite.errors, []);
    assert.deepEqual(delivery.errors, []);
    this.pendingApproval = {
      missingApproach: prerequisite.findings.some(
        (finding: { code: string }) => finding.code === 'missing_accepted_approach',
      ),
      pending: delivery.data.pending_human_items,
      merge: delivery.data.merge_authorization,
    };
  },
);

Then('both report that a current approval is required', function (this: ApprovalWorld) {
  assert.deepEqual(this.pendingApproval, {
    missingApproach: true,
    pending: ['item-11'],
    merge: 'pending',
  });
});
