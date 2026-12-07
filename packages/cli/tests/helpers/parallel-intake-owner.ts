import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import nodePath from 'node:path';

import { fixtureSource } from './contract-repo-fixture.js';

export function restoreParallelIntakeOwner(directory: string) {
  const adapterPath = nodePath.join(directory, 'packages/cli/src/commands/codex-hook.ts');
  let adapter = fixtureSource(directory, 'packages/cli/src/commands/codex-hook.ts');
  if (!adapter.includes('function missingIntakeFields(')) {
    const retired = readFileSync(
      nodePath.resolve(
        import.meta.dirname,
        '../fixtures/host-contract/owners/codex-intake-predicate.txt',
      ),
      'utf8',
    );
    adapter += `\n${retired}`;
    const start = adapter.indexOf('function runEnrolledPreToolUse(');
    const anchor = '  if (!input) return;';
    const anchorIndex = adapter.indexOf(anchor, start);
    assert.ok(anchorIndex >= start);
    const insertion = anchorIndex + anchor.length;
    assert.ok(start !== -1);
    assert.ok(insertion > start);
    adapter = `${adapter.slice(0, insertion)}\n  for (const targetPath of extractTargetPaths(input)) {\n    if (maybeDenyTestDefinitionsWrite(projectDirectory, targetPath)) return;\n  }${adapter.slice(insertion)}`;
    writeFileSync(adapterPath, adapter);
  }
  const shared = fixtureSource(directory, 'packages/cli/templates/hooks/pre-tool-quality.ts');
  assert.ok(adapter.includes('function missingIntakeFields('));
  assert.ok(adapter.includes('runEnrolledPreToolUse('));
  assert.ok(
    adapter.includes('if (maybeDenyTestDefinitionsWrite(projectDirectory, targetPath)) return;'),
  );
  assert.ok(shared.includes('test-definitions.md'));
}
