import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import { After, Given, Then, When } from '@cucumber/cucumber';
import {
  inFlightProject,
  invoke,
  recordPriorApproval,
} from '../packages/cli/tests/fixtures/approval-compatibility.js';
import {
  assertReturnRetiresApproval,
  originalAuthority,
  requireActivatedProject,
  returnDestinations,
} from '../packages/cli/tests/fixtures/approval-return.js';
import { cleanupTrustedReviewerDirectories } from '../packages/cli/tests/review-fixtures.js';
import type { SafewordWorld } from './world.js';

interface ReturnWorld extends SafewordWorld {
  approvalProject: string;
  requestedPhase: string;
  original: ReturnType<typeof originalAuthority>;
}

Given(
  'an inventoried feature is implementing with a carried-forward approval',
  { timeout: 120_000 },
  async function (this: ReturnWorld) {
    this.approvalProject = inFlightProject();
    await recordPriorApproval(this.approvalProject);
    await requireActivatedProject(this.approvalProject);
    this.original = originalAuthority(this.approvalProject);
  },
);

When(
  /^the builder uses the supported CLI to request (Scenario Review|Implementation Planning|Execution Planning) without changing the plan$/,
  async function (this: ReturnWorld, destination: keyof typeof returnDestinations) {
    this.requestedPhase = returnDestinations[destination];
    const result = await invoke(
      this.approvalProject,
      'ticket',
      'return-to-planning',
      'ABC123',
      '--phase',
      this.requestedPhase,
    );
    assert.equal(result.exitCode, 0, result.stdout);
  },
);

Then(
  'the older approval remains readable in history and both readers require current approval before work can resume',
  async function (this: ReturnWorld) {
    await assertReturnRetiresApproval(this.approvalProject, this.requestedPhase, this.original);
  },
);

After({ tags: '@preserve-in-flight-approval-compatibility.TBU1.R2' }, function (this: ReturnWorld) {
  if (this.approvalProject) rmSync(this.approvalProject, { recursive: true, force: true });
  cleanupTrustedReviewerDirectories();
});
