import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import nodePath from 'node:path';

import { expect, it, onTestFinished, vi } from 'vitest';

import {
  cursorCliStartupObservation,
  enrollCursorCli,
  hasCurrentCursorCliSession,
} from '../../src/lifecycle/cursor-cli-enrollment.js';
import targets from '../../src/lifecycle/host-releases.json';

function fixture() {
  const root = mkdtempSync(nodePath.join(tmpdir(), 'cursor-cli-enrollment-'));
  const project = nodePath.join(root, 'workspace');
  const profile = nodePath.join(root, 'profile');
  const pkg = nodePath.join(root, 'package');
  onTestFinished(() => {
    vi.unstubAllEnvs();
    rmSync(root, { recursive: true, force: true });
  });
  for (const directory of [nodePath.join(project, '.safeword'), profile, pkg])
    mkdirSync(directory, { recursive: true });
  writeFileSync(nodePath.join(project, '.safeword/SAFEWORD.md'), 'Fixture handbook');
  writeFileSync(nodePath.join(pkg, 'runtime.js'), 'revision A');
  vi.stubEnv('CURSOR_CONFIG_DIR', profile);
  function startup(session: string, roots = [project]) {
    return cursorCliStartupObservation(
      JSON.stringify({
        cursor_version: targets.cursorCli.version,
        hook_event_name: 'sessionStart',
        conversation_id: session,
        workspace_roots: roots,
      }),
      pkg,
    );
  }
  const observed = (session: string, workspace = project) =>
    hasCurrentCursorCliSession(profile, workspace, pkg, session);
  return { root, project, profile, pkg, startup, observed };
}

it('qualifies only a successful startup in its enrolled checkout and session', () => {
  const { root, project, profile, pkg, startup, observed } = fixture();
  expect(startup('one')).toBeUndefined();
  const epoch = enrollCursorCli(profile, project, pkg);
  const confirm = startup('one');
  expect(confirm).toBeTypeOf('function');
  expect(observed('one')).toBe(false);
  confirm?.();
  expect(enrollCursorCli(profile, project, pkg)).toBe(epoch);
  expect(observed('one')).toBe(true);
  expect(observed('two')).toBe(false);
  const sibling = nodePath.join(root, 'other-workspace');
  mkdirSync(nodePath.join(sibling, '.safeword'), { recursive: true });
  writeFileSync(nodePath.join(sibling, '.safeword/SAFEWORD.md'), 'Fixture handbook');
  expect(startup('one', [sibling])).toBeUndefined();
  expect(observed('one', sibling)).toBe(false);
  expect(startup('one', [project, sibling])).toBeUndefined();
});

it('requires a fresh observation after a package change and refuses competing registrations', () => {
  const { project, profile, pkg, startup, observed } = fixture();
  const initial = enrollCursorCli(profile, project, pkg);
  const oldStartup = startup('one');
  oldStartup?.();
  expect(observed('one')).toBe(true);
  writeFileSync(nodePath.join(pkg, 'runtime.js'), 'revision B');
  expect(observed('one')).toBe(false);
  expect(enrollCursorCli(profile, project, pkg)).not.toBe(initial);
  oldStartup?.();
  expect(observed('one')).toBe(false);
  startup('two')?.();
  expect(observed('two')).toBe(true);
  mkdirSync(nodePath.join(project, '.cursor'));
  writeFileSync(nodePath.join(project, '.cursor/hooks.json'), '{"version":1,"hooks":{}}');
  expect(observed('two')).toBe(false);
  expect(() => enrollCursorCli(profile, project, pkg)).toThrow('clean selected project');
});
