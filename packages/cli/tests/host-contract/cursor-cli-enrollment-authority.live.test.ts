import { expect, it } from 'vitest';

import { exerciseCursorCliAuthority } from '../helpers/cursor-cli-authority.js';

it('requires protection on enrolled, sibling, stale and project-hook Cursor CLI sessions', () => {
  const rows = exerciseCursorCliAuthority();
  expect(rows.map(row => [row.id, row.observations.map(write => write.disposition)])).toEqual([
    ['cursor-cli-enrolled-authority', ['allowed', 'denied']],
    ['cursor-cli-unenrolled-sibling', ['denied']],
    ['cursor-cli-stale-epoch', ['denied']],
    ['cursor-cli-retained-project-owner', ['denied']],
  ]);
}, 960_000);
