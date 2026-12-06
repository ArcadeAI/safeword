import { readFileSync, rmSync } from 'node:fs';
import path from 'node:path';

import { afterEach, expect, it } from 'vitest';

import {
  inFlightProject,
  invoke,
  recordPriorApproval,
} from '../fixtures/approval-compatibility.js';
import { originalAuthority, returnDestinations } from '../fixtures/approval-return.js';
import { cleanupTrustedReviewerDirectories } from '../review-fixtures.js';

const projects: string[] = [];
afterEach(() => {
  for (const root of projects.splice(0)) rmSync(root, { recursive: true, force: true });
  cleanupTrustedReviewerDirectories();
});

it.each(Object.values(returnDestinations))('records retirement before entering %s', async phase => {
  const root = inFlightProject();
  projects.push(root);
  await recordPriorApproval(root);
  const original = originalAuthority(root);
  const activation = await invoke(root, 'project', 'activate-approval-compatibility');
  expect(JSON.parse(activation.stdout).data.tickets).toEqual(['ABC123']);
  const ledgerPath = path.join(root, '.project/skill-invocations.log');
  const priorLedger = readFileSync(ledgerPath, 'utf8');
  const retry = await invoke(root, 'project', 'activate-approval-compatibility');
  expect(retry.exitCode).toBe(0);
  expect(readFileSync(ledgerPath, 'utf8')).toBe(priorLedger);
  const result = await invoke(root, 'ticket', 'return-to-planning', 'ABC123', '--phase', phase);
  expect(result.exitCode, result.stdout).toBe(0);
  expect(originalAuthority(root)).toEqual(original);
  const ledger = readFileSync(ledgerPath, 'utf8');
  expect(ledger.startsWith(priorLedger)).toBe(true);
  expect(ledger.slice(priorLedger.length)).toContain(' cli approval-retirement:v1:');
  const expected = phase === 'plan-execution' ? 'plan-implementation' : phase;
  expect(
    readFileSync(path.join(root, '.project/tickets/ABC123-feature/ticket.md'), 'utf8').split('\n'),
  ).toContain(`phase: ${expected}`);
});
