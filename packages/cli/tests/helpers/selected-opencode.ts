import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import nodePath from 'node:path';

import { installOpenCodeProfile } from '../../src/opencode/profile.js';
import { OPENCODE_V2_PLUGIN_LAYOUT as layout } from '../../src/schema.js';

export function selectOpenCodePackage(root: string, project: string) {
  const profile = nodePath.join(root, 'profile');
  const candidate = nodePath.join(root, 'candidate');
  const bin = nodePath.join(root, 'bin');
  mkdirSync(profile);
  mkdirSync(bin);
  for (const [relativePath, bytes] of [
    [
      layout.manifest,
      JSON.stringify({
        name: 'safeword-opencode-v2',
        type: 'module',
        host_contract_version: 1,
      }),
    ],
    [layout.entry, 'export default {};'],
    [layout.runtime, '// Fixture runtime'],
    [layout.dispatcher, '// Fixture dispatcher'],
    [layout.catalogue, '[]'],
  ] as const) {
    const path = nodePath.join(candidate, relativePath);
    mkdirSync(nodePath.dirname(path), { recursive: true });
    writeFileSync(path, bytes);
  }
  // Only the external host version probe is substituted.
  writeFileSync(
    nodePath.join(bin, 'opencode'),
    '#!/bin/sh\nif [ "$1" = "--version" ]; then printf "opencode v%s\\n" "$ADMISSION_HOST_VERSION"; fi\n',
    { mode: 0o755 },
  );
  const enrollment = installOpenCodeProfile(profile, {
    nativeV2: { projectDirectory: project, packageDirectory: candidate, epoch: 'fixture' },
  });
  assert.equal(enrollment.state, 'changed', JSON.stringify(enrollment.errors));

  return (version: string) => ({
    OPENCODE_CONFIG_DIR: profile,
    PATH: `${bin}${nodePath.delimiter}${process.env.PATH ?? ''}`,
    ADMISSION_HOST_VERSION: version,
  });
}
