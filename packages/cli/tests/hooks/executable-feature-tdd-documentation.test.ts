import { readFileSync } from 'node:fs';
import nodePath from 'node:path';

import { describe, expect, it } from 'vitest';

const repoRoot = nodePath.resolve(import.meta.dirname, '../../../..');

const bddSkillCopies = [
  nodePath.join(repoRoot, 'packages/cli/templates/skills/bdd'),
  nodePath.join(repoRoot, '.claude/skills/bdd'),
];

describe('executable feature-source TDD documentation (ZA0JQR)', () => {
  it.each(bddSkillCopies)('%s explains how feature scenarios become executable', skillDirectory => {
    const tdd = readFileSync(nodePath.join(skillDirectory, 'TDD.md'), 'utf8');
    const scenarios = readFileSync(nodePath.join(skillDirectory, 'SCENARIO_GATE.md'), 'utf8');

    expect(tdd).toContain('Cucumber step definitions');
    expect(tdd).toContain('test:bdd');
    expect(tdd).toContain('Vitest');
    expect(scenarios).toContain('implementation stubs');
    expect(scenarios).toContain('acceptance proof');
  });

  it.each(bddSkillCopies)(
    '%s separates preliminary wiring RED from the reviewed proof',
    skillDirectory => {
      const tdd = readFileSync(nodePath.join(skillDirectory, 'TDD.md'), 'utf8');

      expect(tdd).toContain('preliminary RED');
      expect(tdd).toContain('not the behavior at the actor boundary');
      expect(tdd).toContain(
        'undefined or pending steps alone cannot earn the receipt required for GREEN',
      );
      expect(tdd).toContain('actor-facing `When` and observe the failing `Then`');
      expect(tdd).toContain('If the bound scenario already passes, do not invent a failure');
      expect(tdd).not.toContain('a genuine RED');
      expect(tdd).toContain(
        'Verify preliminary RED on the reported step status, not the exit code alone',
      );
      expect(tdd).toContain(
        'Bind the scenario steps before requesting the independent executable RED review',
      );
    },
  );

  it('makes undefined or pending steps an explicit executable-RED review refusal', () => {
    const rubric = readFileSync(
      nodePath.join(repoRoot, 'packages/cli/templates/skills/tdd-review/SKILL.md'),
      'utf8',
    );

    expect(rubric).toContain('undefined or pending Cucumber steps');
  });
});
