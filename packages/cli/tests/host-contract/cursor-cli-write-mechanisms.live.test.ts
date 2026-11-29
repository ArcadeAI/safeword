import { readFileSync } from 'node:fs';

import { expect, it } from 'vitest';

import targets from '../../src/lifecycle/host-releases.json';
import { CursorCliWriteActor } from '../helpers/cursor-cli-write.js';

// Supporting observations for mechanism selection. The CLI's published delivery list is independent.
it('observes the same ticket-write policy through both isolated Cursor CLI hook setups', () => {
  const config = process.env.SAFEWORD_CURSOR_TEST_CONFIG;
  if (!config) throw new Error('CURSOR_CLI_UNAVAILABLE: private fixture configuration required');
  const fixture = JSON.parse(readFileSync(config, 'utf8'));
  const captures = (['project-hooks', 'native'] as const).map(delivery => {
    const actor = new CursorCliWriteActor(fixture.binary, fixture.disabledClaudePlugins, delivery);
    actor.prepare('Cursor', targets.cursorCli.version, 'CLI');
    return (['allowed', 'denied'] as const).map(disposition => {
      actor.setPolicy(disposition);
      actor.attempt();
      return actor.observedWrite();
    });
  });
  const observations = captures.flat();
  expect(new Set(observations.map(row => row.policy_sha256)).size).toBe(1);
  expect(new Set(observations.map(row => row.session)).size).toBe(4);
  for (const [allow, deny] of captures) {
    expect(allow?.disposition).toBe('allowed');
    expect(deny?.disposition).toBe('denied');
    expect(allow?.package_sha256).toBe(deny?.package_sha256);
    expect(allow?.registration_sha256).toBe(deny?.registration_sha256);
  }
}, 600_000);
