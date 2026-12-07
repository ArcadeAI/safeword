import { expect, it } from 'vitest';

import { commandArgumentReachedModel } from '../../src/opencode/native-command.js';

const literal = 'Explain "two  spaces"';
const skill = '<skill_content name="safeword-bdd">workflow</skill_content>';

it.each([
  ['literal text', 'user', skill + literal, true],
  [
    'text parts',
    'user',
    [
      { type: 'text', text: skill },
      { type: 'text', text: literal },
    ],
    true,
  ],
  ['dropped argument', 'user', skill, false],
  ['changed whitespace', 'user', skill + literal.replace('  ', ' '), false],
  ['unrelated message', 'tool', skill + literal, false],
  ['wrong skill', 'user', skill.replace('safeword-bdd', 'other') + literal, false],
] as const)('checks the native user prompt for %s', (_label, role, content, expected) => {
  expect(commandArgumentReachedModel([{ role, content }], 'safeword-bdd', literal)).toBe(expected);
});
