import { rmSync } from 'node:fs';

import { afterEach, expect, it } from 'vitest';

import {
  inFlightProject,
  invoke,
  recordPriorApproval,
} from '../fixtures/approval-compatibility.js';
import {
  assertReturnRetiresApproval,
  originalAuthority,
  requireActivatedProject,
  returnDestinations,
} from '../fixtures/approval-return.js';
import { cleanupTrustedReviewerDirectories } from '../review-fixtures.js';

const projects: string[] = [];
afterEach(() => {
  for (const root of projects.splice(0)) rmSync(root, { recursive: true, force: true });
  cleanupTrustedReviewerDirectories();
});

it.each(Object.entries(returnDestinations))(
  'retires the prior decision on a public return to %s',
  async (_label, requested) => {
    const root = inFlightProject();
    projects.push(root);
    await recordPriorApproval(root);
    await requireActivatedProject(root);
    const before = originalAuthority(root);
    const result = await invoke(
      root,
      'ticket',
      'return-to-planning',
      'ABC123',
      '--phase',
      requested,
    );
    expect(result.exitCode, result.stdout).toBe(0);
    await assertReturnRetiresApproval(root, requested, before);
  },
);
