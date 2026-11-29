import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import hostReleases from '../../src/lifecycle/host-releases.json' with { type: 'json' };
import { createSafewordBasePackageJson } from './base-project-package.js';
import { openCodeModelFixture } from './opencode-native-driver.js';
import {
  type OpenCodeNativeFixture,
  type OpenCodeNativeStatus,
  OpenCodeNativeWriteActor,
} from './opencode-native-write.js';

export function assertHealthyProtection(status: OpenCodeNativeStatus) {
  assert.equal(status.installed, true);
  assert.equal(status.conformant, true);
  assert.equal(status.activated, true);
  assert.equal(status.pre_tool, 'block');
  for (const runtime of ['CLI', 'TUI'] as const) {
    const lane = status.runtime_lanes?.[runtime];
    assert.ok(lane?.activated && lane.conformant, runtime);
    const guard = lane.guarantees.find(row => row.id === 'reject_action');
    assert.equal(guard?.state, 'active', runtime);
    assert.ok(guard?.proof_id?.trim(), runtime);
  }
}

export async function prepareHealthyProtection(fixture: OpenCodeNativeFixture) {
  const actor = new OpenCodeNativeWriteActor(fixture);
  await actor.prepare('OpenCode V2', hostReleases.opencode.version, 'CLI');
  let directory = '';
  let project = '';
  let candidate = '';
  let profile = '';
  await actor.runModelFixture(
    async paths => {
      ({ directory, profile, project, candidate } = paths);
      const manifest = path.join(project, 'package.json');
      const installed = JSON.parse(readFileSync(manifest, 'utf8'));
      createSafewordBasePackageJson(project, {
        ...installed,
        devDependencies: { typescript: '~6.0.0', eslint: '^10.0.0' },
      });
      return openCodeModelFixture('printf status-control', paths.directory);
    },
    ['CLI', 'TUI'],
  );
  const cliOnly = await actor.publicStatus('CLI');
  const status = await actor.publicStatus('TUI');
  assertHealthyProtection(status);
  return { actor, directory, profile, project, candidate, status, cliOnly };
}
