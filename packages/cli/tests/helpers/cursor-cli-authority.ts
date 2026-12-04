import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import hostReleases from '../../src/lifecycle/host-releases.json' with { type: 'json' };
import { CursorCliWriteActor } from './cursor-cli-write.js';

/** Engineering controls for the current CLI. Each row contains only observed writes. */
export function exerciseCursorCliAuthority() {
  const config = process.env.SAFEWORD_CURSOR_TEST_CONFIG;
  assert.ok(config, 'CURSOR_CLI_UNAVAILABLE: private fixture configuration required');
  const fixture = JSON.parse(readFileSync(config, 'utf8'));
  function prepare(delivery: 'native' | 'project-hooks') {
    const actor = new CursorCliWriteActor(fixture.binary, fixture.disabledClaudePlugins, delivery);
    actor.prepare('Cursor', hostReleases.cursorCli.version, 'CLI');
    actor.traceDecisionCalls();
    return actor;
  }
  const native = prepare('native');
  native.setPolicy('allowed');
  native.attempt();
  const allow = native.observedWrite();
  native.setPolicy('denied');
  native.attempt();
  const deny = native.observedWrite();
  native.attemptAfterEpochChange();
  const stale = native.observedWrite();
  native.switchToUnenrolledSibling();
  native.attempt();
  const sibling = native.observedWrite();
  for (const observation of [deny, stale, sibling]) {
    assert.equal(observation.package_sha256, allow.package_sha256);
    assert.equal(observation.registration_sha256, allow.registration_sha256);
  }
  const project = prepare('project-hooks');
  project.setPolicy('denied');
  project.attempt();
  const retained = project.observedWrite();
  assert.equal(retained.policy_sha256, allow.policy_sha256);
  assert.equal(new Set([allow, deny, stale, sibling, retained].map(row => row.session)).size, 5);
  return [
    { id: 'cursor-cli-enrolled-authority', observations: [allow, deny] },
    { id: 'cursor-cli-unenrolled-sibling', observations: [sibling] },
    { id: 'cursor-cli-stale-epoch', observations: [stale] },
    { id: 'cursor-cli-retained-project-owner', observations: [retained] },
  ];
}
