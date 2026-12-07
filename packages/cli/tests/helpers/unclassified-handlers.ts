import { writeFileSync } from 'node:fs';
import path from 'node:path';

import { fixtureSource } from './contract-repo-fixture.js';

export const handlers = [
  'hooks/session-cleanup-quality.ts',
  'hooks/session-auto-upgrade.ts',
  'hooks/stop-retro.ts',
  'hooks/pre-tool-git-bare-fix.sh',
];

export function removeHandlerClassifications(directory: string) {
  const bindingsPath = 'packages/cli/templates/hooks/lib/behavior-contract.ts';
  const originalBindings = fixtureSource(directory, bindingsPath);
  writeFileSync(
    path.join(directory, bindingsPath),
    `${originalBindings}\nfor (let index = SHARED_BEHAVIOR_BINDINGS.length - 1; index >= 0; index -= 1) {\n  if (${JSON.stringify(handlers)}.includes(SHARED_BEHAVIOR_BINDINGS[index].owner) || SHARED_BEHAVIOR_BINDINGS[index].id === 'session.auto-upgrade') SHARED_BEHAVIOR_BINDINGS.splice(index, 1);\n}\n`,
  );
  return () => {
    writeFileSync(path.join(directory, bindingsPath), originalBindings);
  };
}
