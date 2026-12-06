import { createHash } from 'node:crypto';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { afterEach, expect, it, vi } from 'vitest';

import { appendDesignDecision } from '../../src/review/approval-ledger.js';
import { inspectLegacyApproval } from '../../src/review/legacy-approval-inventory.js';
import { inFlightProject, recordPriorApproval } from '../fixtures/approval-compatibility.js';
import { admitThroughInstalledCli, featureFixture } from '../fixtures/delivery-cli.js';
import { cleanupTrustedReviewerDirectories } from '../review-fixtures.js';

const projects: string[] = [];
afterEach(() => {
  vi.unstubAllEnvs();
  for (const root of projects.splice(0)) rmSync(root, { recursive: true, force: true });
  cleanupTrustedReviewerDirectories();
});

it('captures only an in-flight ticket with its reviewed bytes and latest legacy approval', async () => {
  const root = inFlightProject();
  projects.push(root);
  await recordPriorApproval(root);
  vi.stubEnv('SAFEWORD_REVIEW_KEY_ROOT', path.join(root, '.review-keys'));
  const ledger = path.join(root, '.project/skill-invocations.log');
  const capture = () => inspectLegacyApproval(root, 'ABC123', readFileSync(ledger, 'utf8'));
  const directory = path.join(root, '.project/tickets/ABC123-feature');
  const planPath = path.join(directory, 'impl-plan.md');
  const ticketPath = path.join(directory, 'ticket.md');
  const plan = readFileSync(planPath, 'utf8');
  const ticket = readFileSync(ticketPath, 'utf8');
  const digest = createHash('sha256').update(plan).digest('hex');
  const approved = capture();
  expect(approved).toMatchObject({
    ticket: 'ABC123',
    planDigest: digest,
    contractDigest: expect.stringMatching(/^[\da-f]{64}$/u),
    reviewId: expect.any(String),
    approvalId: expect.any(String),
  });
  writeFileSync(ticketPath, ticket.replace('phase: implement', 'phase: verify'));
  expect(capture()).toEqual(approved);
  writeFileSync(ticketPath, ticket.replace('phase: implement', 'phase: plan-execution'));
  expect(capture()).toBeUndefined();
  writeFileSync(ticketPath, ticket.replace('status: in_progress', 'status: done'));
  expect(capture()).toBeUndefined();
  writeFileSync(ticketPath, ticket);
  writeFileSync(planPath, `${plan}\nA different approach.\n`);
  expect(capture()).toBeUndefined();
  writeFileSync(planPath, plan);
  expect(
    appendDesignDecision(ledger, {
      ticket: 'ABC123',
      planDigest: digest,
      decision: 'declined',
      authorityRef: 'human:fixture',
    }).status,
  ).toBe('written');
  expect(capture()).toBeUndefined();
});

it('omits an approved historical review with no authenticated plan identity', async () => {
  const root = featureFixture(true, 'implement');
  projects.push(root);
  const directory = path.join(root, '.project/tickets/ABC123-feature');
  const ticketPath = path.join(directory, 'ticket.md');
  writeFileSync(
    ticketPath,
    readFileSync(ticketPath, 'utf8').replace(
      'type: feature',
      'id: ABC123\ntype: feature\nstatus: in_progress',
    ),
  );
  await admitThroughInstalledCli(root, undefined, true);
  vi.stubEnv('SAFEWORD_REVIEW_KEY_ROOT', path.join(root, '.review-keys'));
  const ledgerPath = path.join(root, '.project/skill-invocations.log');
  const planDigest = createHash('sha256')
    .update(readFileSync(path.join(directory, 'impl-plan.md')))
    .digest('hex');
  expect(
    appendDesignDecision(ledgerPath, {
      ticket: 'ABC123',
      planDigest,
      decision: 'approved',
      authorityRef: 'human:fixture',
    }).status,
  ).toBe('written');
  expect(inspectLegacyApproval(root, 'ABC123', readFileSync(ledgerPath, 'utf8'))).toBeUndefined();
});
