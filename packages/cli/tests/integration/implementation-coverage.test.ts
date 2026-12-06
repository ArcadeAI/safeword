import { expect, it } from 'vitest';

import { CoverageCheckout } from '../fixtures/implementation-coverage.js';

it('the last approved portion completes a 65-file review', () => {
  const change = new CoverageCheckout(65);
  try {
    expect(change.completeInTwoPortions()).toHaveLength(2);
  } finally {
    change.close();
  }
}, 300_000);

it('holds an unresolved rejection and accepts a linked follow-up after repartitioning', () => {
  const change = new CoverageCheckout(1);
  try {
    expect(change.recoverRejectedPortion()).toEqual(['source-01.txt']);
  } finally {
    change.close();
  }
}, 300_000);
