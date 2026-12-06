import { rmSync } from 'node:fs';

import { afterEach, expect, it } from 'vitest';

import {
  assertPriorApprovalContinues,
  inFlightProject,
  invoke,
  recordPriorApproval,
} from '../fixtures/approval-compatibility.js';
import { cleanupTrustedReviewerDirectories } from '../review-fixtures.js';

const projects: string[] = [];
afterEach(() => {
  for (const root of projects.splice(0)) rmSync(root, { recursive: true, force: true });
  cleanupTrustedReviewerDirectories();
});

it('recognizes an inventoried approval during uninterrupted implementation in both readers', async () => {
  const root = inFlightProject();
  projects.push(root);
  await recordPriorApproval(root);
  const activation = await invoke(root, 'project', 'activate-approval-compatibility');
  await assertPriorApprovalContinues(root);
  expect(activation.exitCode, activation.stdout).toBe(0);
});
