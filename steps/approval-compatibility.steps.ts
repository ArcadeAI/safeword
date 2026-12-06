import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { After, Given, Then, When } from '@cucumber/cucumber';
import {
  assertPriorApprovalContinues,
  inFlightProject,
  invoke,
  recordPriorApproval,
} from '../packages/cli/tests/fixtures/approval-compatibility.js';
import { cleanupTrustedReviewerDirectories } from '../packages/cli/tests/review-fixtures.js';
import type { SafewordWorld } from './world.js';

interface ApprovalWorld extends SafewordWorld {
  approvalProject: string;
}

Given(
  'a feature is already implementing the exact plan approved under the previous contract',
  { timeout: 120_000 },
  async function (this: ApprovalWorld) {
    this.approvalProject = inFlightProject();
    await recordPriorApproval(this.approvalProject);
  },
);

When(
  'Safeword activates the new approval checks and resumes the inventoried feature',
  async function (this: ApprovalWorld) {
    const activation = await invoke(
      this.approvalProject,
      'project',
      'activate-approval-compatibility',
    );
    this.result = {
      exitCode: activation.exitCode ?? -1,
      stdout: activation.stdout,
      stderr: activation.stderr,
    };
  },
);

Then(
  'Execution and Delivery Checklist recognize the prior approval without granting merge authority',
  async function (this: ApprovalWorld) {
    await assertPriorApprovalContinues(this.approvalProject);
    assert.equal(this.result.exitCode, 0, this.result.stdout);
  },
);

After(
  { tags: '@preserve-in-flight-approval-compatibility.TBU1.R1' },
  function (this: ApprovalWorld) {
    if (this.approvalProject) rmSync(this.approvalProject, { recursive: true, force: true });
    cleanupTrustedReviewerDirectories();
  },
);
