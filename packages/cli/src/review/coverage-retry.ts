import path from 'node:path';

import type { CommandInvocation } from '../cli-protocol/handler.js';
import { createResult } from '../cli-protocol/result.js';
import {
  currentAttempts,
  replacementOffer,
  startConfirmedReplacement,
} from './coverage-attempt.js';
import { confirmPaidReplacement, hasSeparateConfirmation } from './coverage-confirmation.js';
import { coverageInventory } from './coverage-inventory.js';
import { coverageHistoryRoot, reviewJobStatus, withFileLock } from './job.js';
import { readReviewPolicy } from './policy.js';

function wait(message: string) {
  return createResult({
    state: 'action_required',
    findings: [{ severity: 'info', code: 'COVERAGE_RETRY_WAIT', message }],
  });
}

function currentRetry(inventory: ReturnType<typeof coverageInventory>, original: string) {
  const attempts = currentAttempts(inventory.cwd, inventory.owner);
  const source = attempts.find(entry => entry.attempt.id === original);
  if (!source || source.attempt.replacementOf)
    throw new Error('Select an original review registered to this ticket');
  const used = attempts.find(entry => entry.attempt.replacementOf === original && !entry.unsent);
  const settled = used?.attempt.id ?? (source.uncertain ? undefined : original);
  return { source, disposition: settled ? reviewJobStatus(inventory.cwd, settled) : undefined };
}

function canConfirm(invocation: CommandInvocation) {
  return !invocation.json && !invocation.noInput && hasSeparateConfirmation();
}

export function retryCoverage(invocation: CommandInvocation, ticket: string) {
  const original = invocation.options.original;
  if (typeof original !== 'string' || !/^[a-f0-9-]{36}$/u.test(original))
    throw new Error('Select the original uncertain review with --original');
  const inventory = coverageInventory(invocation.cwd, ticket);
  const { source, disposition: prior } = currentRetry(inventory, original);
  if (prior) return prior;
  const offer = replacementOffer(inventory, source.attempt);
  const warning = `Retry review ${original} for ${inventory.ticketFolder}, current scope ${offer.current.identity.slice(0, 12)} (${offer.portion.subjects.length} subjects), once? The original and replacement may both be charged.`;
  if (invocation.offline || readReviewPolicy(inventory.cwd) === 'off')
    return wait('Independent dispatch is unavailable. Waiting for the original review.');
  if (!canConfirm(invocation)) {
    return wait(
      `${warning} To confirm separately, open a local macOS terminal for this checkout and run safeword review coverage retry --ticket ${inventory.ticketFolder} --original ${original}. Closing means wait.`,
    );
  }
  const lock = path.join(coverageHistoryRoot(), inventory.owner, `retry-${original}.lock`);
  try {
    return withFileLock(lock, () => {
      const { disposition: result } = currentRetry(inventory, original);
      if (result) return result;
      const confirmed = confirmPaidReplacement(warning);
      if (!confirmed)
        return wait('Confirmation closed or unavailable. Waiting for the original review.');
      return (
        currentRetry(inventory, original).disposition ??
        startConfirmedReplacement(offer, source.attempt, Date.now() + 120_000)
      );
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST')
      return wait('The selected retry is already being handled.');
    throw error;
  }
}
