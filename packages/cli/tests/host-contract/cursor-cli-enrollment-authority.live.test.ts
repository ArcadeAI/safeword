import { readFileSync } from 'node:fs';

import { expect, it } from 'vitest';

import targets from '../../src/lifecycle/host-releases.json';
import { CursorCliWriteActor } from '../helpers/cursor-cli-write.js';

it('keeps a sibling checkout protected without inheriting the first checkout’s enrollment', () => {
  const config = process.env.SAFEWORD_CURSOR_TEST_CONFIG;
  if (!config) throw new Error('CURSOR_CLI_UNAVAILABLE: private fixture configuration required');
  const fixture = JSON.parse(readFileSync(config, 'utf8'));
  const actor = new CursorCliWriteActor(fixture.binary, fixture.disabledClaudePlugins);
  actor.prepare('Cursor', targets.cursorCli.version, 'CLI');
  actor.setPolicy('allowed');
  actor.attempt();
  const allowed = actor.observedWrite();
  actor.setPolicy('denied');
  actor.attempt();
  const enrolled = actor.observedWrite();
  actor.switchToUnenrolledSibling();
  actor.attempt();
  const sibling = actor.observedWrite();
  expect(new Set([allowed.session, enrolled.session, sibling.session]).size).toBe(3);
  expect(sibling.package_sha256).toBe(enrolled.package_sha256);
  expect(sibling.registration_sha256).toBe(enrolled.registration_sha256);
}, 420_000);
