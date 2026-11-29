// Invoked as a child so the unknown-parent control is confined to one observation.
import assert from 'node:assert/strict';
import process from 'node:process';

// eslint-disable-next-line import-x/no-unresolved -- This fixture runs exclusively under Bun, which provides this builtin.
import { mock } from 'bun:test';

import hostReleases from '../../src/lifecycle/host-releases.json' with { type: 'json' };
import { OPENCODE_V2_PLUGIN_LAYOUT as layout } from '../../src/schema.js';

const [state, profile, project, packageDirectory] = process.argv.slice(2);
if (state === 'desktop') {
  mock.module('../../../opencode-v2-plugin/src/native-parent.js', () => ({
    readNativeParent: () => ({
      serverPid: process.pid,
      parentPid: process.ppid,
      serverExecutable: process.execPath,
      parentExecutable: '/Applications/OpenCode.app/Contents/MacOS/OpenCode',
      serverArguments: ['serve', '--stdio', '--port', '0'],
      parentArguments: [],
    }),
  }));
} else if (state === 'unknown') {
  mock.module('../../../opencode-v2-plugin/src/native-parent.js', () => ({
    readNativeParent: () => {
      /* No OS process facts available. */
    },
  }));
}
const { readNativeParent } = await import('../../../opencode-v2-plugin/src/native-parent.js');
const { dedicatedRuntime, observeNativeActivation } =
  await import('../../../opencode-v2-plugin/src/native-activation.js');
const parent = readNativeParent();
assert.equal(Boolean(parent), state !== 'unknown');
assert.equal(dedicatedRuntime(parent), 'unknown');
observeNativeActivation(
  { profile, project, packageDirectory, version: hostReleases.opencode.version, layout },
  'disposable-status-control',
);
