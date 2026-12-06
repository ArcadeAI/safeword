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
