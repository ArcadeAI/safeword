import { readFileSync } from 'node:fs';
import nodePath from 'node:path';

import { describe, expect, it } from 'vitest';

const repoRoot = nodePath.resolve(import.meta.dirname, '../../../..');

const readRepoFile = (relativePath: string): string =>
  readFileSync(nodePath.join(repoRoot, relativePath), 'utf8');

const scenarioGuides = [
  'packages/cli/templates/skills/bdd/SCENARIO_GATE.md',
  '.safeword/skills/bdd/SCENARIO_GATE.md',
  '.claude/skills/bdd/SCENARIO_GATE.md',
  'packages/cli/codex-plugin/skills/bdd/references/SCENARIO_GATE.md',
  'plugin/skills/bdd/SCENARIO_GATE.md',
];

describe('scenario gate decision language', () => {
  it.each(scenarioGuides)('%s asks users about completeness in plain language', path => {
    const content = readRepoFile(path);

    expect(content).toContain(
      'Do these scenarios fully describe the intended behavior and important boundaries, or is anything missing?',
    );
    const ask = content.indexOf('Get human approval of the reviewed set');
    const specialist = content.indexOf('recorded in the `scenario-gate` review stamp');
    const general = content.indexOf('Run the general review second');
    expect(specialist).toBeGreaterThan(0);
    expect(general).toBeGreaterThan(specialist);
    expect(ask).toBeGreaterThan(general);
    expect(content.slice(0, ask)).not.toContain('Do these scenarios fully describe');
    expect(content).not.toContain('### Scenario saturation');
    expect(content).not.toContain('### Coverage saturation');
    expect(content).not.toMatch(/saturated at/iu);
  });
});
