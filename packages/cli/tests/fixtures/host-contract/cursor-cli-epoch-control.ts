import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

import {
  enrollCursorCli,
  hasCurrentCursorCliSession,
} from '../../../src/lifecycle/cursor-cli-enrollment.js';

const [role, root, workspace, expectedCommand] = process.argv.slice(2);
assert.ok(root && path.isAbsolute(root));
const pending = path.join(root, 'pending-shell.json');
const released = path.join(root, 'epoch-rotated');

async function waitFor(file: string, timeout: number) {
  const end = Date.now() + timeout;
  while (!existsSync(file) && Date.now() < end) await delay(25);
  assert.ok(existsSync(file), 'CURSOR_CLI_UNAVAILABLE: epoch control timed out');
}

if (role === 'observer') {
  const payload = JSON.parse(readFileSync(0, 'utf8'));
  if (payload.tool_name === 'Shell') {
    writeFileSync(
      pending,
      JSON.stringify({ session: payload.conversation_id, command: payload.tool_input.command }),
      { flag: 'wx' },
    );
    await waitFor(released, 8000);
  }
} else {
  assert.equal(role, 'controller');
  assert.ok(workspace && expectedCommand);
  await waitFor(pending, 180_000);
  const { session, command } = JSON.parse(readFileSync(pending, 'utf8'));
  assert.equal(command, expectedCommand);
  assert.equal(typeof session, 'string');
  const profile = path.join(root, 'profile');
  const pkg = path.join(root, 'candidate');
  assert.ok(hasCurrentCursorCliSession(profile, workspace, pkg, session));
  const other = enrollCursorCli(profile, workspace, path.join(root, 'replacement'));
  assert.notEqual(enrollCursorCli(profile, workspace, pkg), other);
  assert.equal(hasCurrentCursorCliSession(profile, workspace, pkg, session), false);
  writeFileSync(released, session, { flag: 'wx' });
}
