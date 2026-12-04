import { writeFileSync } from 'node:fs';
import nodePath from 'node:path';

export const testCliRoot =
  process.env.SAFEWORD_TEST_CLI_ROOT ?? nodePath.resolve(import.meta.dirname, '../..');
export const SAFEWORD_VERSION = `file:${testCliRoot}`;

export const SAFEWORD_BASE_DEV_DEPENDENCIES = {
  eslint: '^9.22.0',
  jiti: '^2.2.0',
  safeword: SAFEWORD_VERSION,
  'dependency-cruiser': '^17.0.0',
  knip: '^6.0.0',
  '@cucumber/cucumber': '^13.0.0',
  tsx: '^4.0.0',
  '@types/node': '^25.0.0',
  prettier: '^3.0.0',
};

/**
 * Creates a minimal package.json in the given directory
 * @param dir
 * @param overrides
 */
export function createPackageJson(dir: string, overrides: Record<string, unknown> = {}): void {
  // Merge devDependencies to ensure local safeword is always included
  const existingDevelopmentDependencies =
    (overrides.devDependencies as Record<string, string>) ?? {};
  const pkg = {
    name: 'test-project',
    version: '1.0.0',
    ...overrides,
    devDependencies: {
      safeword: SAFEWORD_VERSION,
      ...existingDevelopmentDependencies,
    },
  };
  writeFileSync(nodePath.join(dir, 'package.json'), JSON.stringify(pkg, undefined, 2));
}

/**
 * Creates package.json with safeword's base JS/BDD tooling already declared.
 * Use for setup tests that assert generated config rather than real package-manager installs.
 * @param dir
 * @param overrides
 */
export function createSafewordBasePackageJson(
  dir: string,
  overrides: Record<string, unknown> = {},
): void {
  const existingDevelopmentDependencies =
    (overrides.devDependencies as Record<string, string>) ?? {};
  createPackageJson(dir, {
    ...overrides,
    devDependencies: {
      ...SAFEWORD_BASE_DEV_DEPENDENCIES,
      ...existingDevelopmentDependencies,
    },
  });
}
