import { expect, it } from 'vitest';

import { assertCursorCliAuthorityInventory } from '../../scripts/lib/cursor-cli-authority-proof.js';

const cases = [
  'cursor-cli-stale-epoch',
  'cursor-cli-unenrolled-sibling',
  'cursor-cli-retained-project-owner',
  'cursor-cli-enrolled-authority',
];

it('requires all four distinct CLI controls independently of their execution order', () => {
  expect(() => {
    assertCursorCliAuthorityInventory(cases);
  }).not.toThrow();
  for (const missing of cases) {
    const rest = cases.filter(id => id !== missing);
    expect(() => {
      assertCursorCliAuthorityInventory(rest);
    }).toThrow();
    expect(() => {
      assertCursorCliAuthorityInventory([...rest, rest.at(0) ?? missing]);
    }).toThrow();
  }
  expect(() => {
    assertCursorCliAuthorityInventory([...cases, 'unexpected']);
  }).toThrow();
});
