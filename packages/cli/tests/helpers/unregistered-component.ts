import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const unregisteredComponents = {
  skill: 'skills/unaccounted-contract/SKILL.md',
  guide: 'guides/unaccounted-contract.md',
  'native command wrapper': 'commands/unaccounted-contract.md',
  'helper-agent entrypoint': 'agents/unaccounted-contract.md',
} as const;

export function addUnregisteredComponent(directory: string, sourcePath: string): string {
  const relativePath = `packages/cli/templates/${sourcePath}`;
  const target = path.join(directory, relativePath);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(
    target,
    '---\nname: unaccounted-contract\ndescription: An unaccounted canonical component.\n---\n\nFollow this canonical workflow.\n',
  );
  return relativePath;
}
