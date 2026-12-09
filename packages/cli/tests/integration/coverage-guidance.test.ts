import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { expect, it } from 'vitest';

import { generateOpenCodeCatalogueAssets } from '../../src/opencode/catalogue.js';

const root = path.resolve(import.meta.dirname, '../../../..');
const read = (relative: string) => readFileSync(path.join(root, relative), 'utf8');

it('ships the waiting and bounded follow-up procedures on all four hosts', () => {
  const cursorRule = read('.cursor/rules/bdd-tdd.mdc');
  expect(cursorRule).toContain('.safeword/skills/bdd/TDD.md');
  const openCode = generateOpenCodeCatalogueAssets(path.join(root, 'packages/cli/templates')).find(
    asset => asset.relativePath === 'skills/safeword-bdd/references/TDD.md',
  );
  expect(openCode).toBeDefined();
  for (const guide of [
    read('plugin/skills/bdd/TDD.md'),
    read('packages/cli/codex-plugin/skills/bdd/references/TDD.md'),
    read('.safeword/skills/bdd/TDD.md'),
    openCode?.content ?? '',
  ]) {
    expect(guide).toContain('COVERAGE_WAITING');
    expect(guide.indexOf('data.report')).toBeGreaterThan(-1);
    expect(guide.indexOf('--preview <data.report_identity>')).toBeGreaterThan(
      guide.indexOf('data.report'),
    );
    expect(guide).toContain('after merging main');
    for (const term of [
      'coverage preview',
      'coverage run',
      'coverage status',
      '--follow-up',
      '--context',
      '--coverage',
      '--review-id',
      'Unsupported inputs',
    ])
      expect(guide).toContain(term);
  }
});

it('publishes the bounded operations and options through packaged help', () => {
  for (const cli of ['packages/cli/codex-plugin/runtime/cli.js', 'plugin/runtime/cli.js']) {
    const help = execFileSync('bun', [path.join(root, cli), 'review', 'coverage', '--help'], {
      encoding: 'utf8',
    });
    for (const option of ['--ticket', '--preview', '--portion', '--context', '--follow-up'])
      expect(help).toContain(option);
    expect(help).not.toContain('--original');
  }
});
