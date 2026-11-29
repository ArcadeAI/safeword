import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import nodePath from 'node:path';

import { expect, it, onTestFinished } from 'vitest';

import { cursorPluginBindings } from '../../src/cursor-plugin/bindings.js';
import {
  enrollCursorCli,
  hasCurrentCursorCliSession,
} from '../../src/lifecycle/cursor-cli-enrollment.js';
import targets from '../../src/lifecycle/host-releases.json';
import { CURSOR_CLI_PROFILE_LAYOUT, CURSOR_PLUGIN_LAYOUT } from '../../src/schema.js';

function workspace(root: string, name: string) {
  const project = nodePath.join(root, name);
  mkdirSync(nodePath.join(project, '.safeword'), { recursive: true });
  writeFileSync(nodePath.join(project, '.safeword/SAFEWORD.md'), 'Fixture handbook');
  return project;
}

function fixture() {
  const root = mkdtempSync(nodePath.join(tmpdir(), 'cursor-cli-direct-load-'));
  onTestFinished(() => {
    rmSync(root, { recursive: true, force: true });
  });
  const project = workspace(root, 'project');
  const pkg = nodePath.join(root, 'plugin');
  const generated = spawnSync('bun', ['scripts/generate-cursor-plugin.ts', '--output', pkg], {
    cwd: nodePath.resolve(import.meta.dirname, '../..'),
    encoding: 'utf8',
  });
  expect(generated.status, generated.stderr).toBe(0);
  const manifestPath = nodePath.join(pkg, CURSOR_PLUGIN_LAYOUT.hooks);
  const manifest = readFileSync(manifestPath, 'utf8');
  const hooks = JSON.parse(manifest).hooks;
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    HOME: root,
    XDG_CONFIG_HOME: nodePath.join(root, 'config'),
  };
  delete env.CURSOR_CONFIG_DIR;
  function deliver(event: string, cwd: string, shell?: string, expectedStatus = 0) {
    const command: string = hooks[event][0].command;
    const binding = command.split(' ').at(-1);
    if (!binding) throw new Error('Expected a generated Cursor binding');
    const result = spawnSync(
      'bun',
      [nodePath.join(pkg, CURSOR_PLUGIN_LAYOUT.dispatcher), binding],
      {
        cwd,
        env,
        encoding: 'utf8',
        input: JSON.stringify({
          cursor_version: targets.cursorCli.version,
          hook_event_name: event,
          workspace_roots: [cwd],
          conversation_id: 'fixture-session',
          command: shell,
        }),
      },
    );
    expect(result.status, result.stderr).toBe(expectedStatus);
    return result.stdout;
  }
  return { root, project, pkg, manifestPath, manifest, env, deliver };
}

function traceShellGuard(root: string, pkg: string) {
  const log = nodePath.join(root, 'handler-calls');
  const handler = nodePath.join(
    pkg,
    CURSOR_PLUGIN_LAYOUT.templates,
    'hooks/cursor/before-shell-execution.ts',
  );
  // Instrument the generated test copy without substituting its policy or dispatcher.
  const source = readFileSync(handler, 'utf8');
  const insertion = source.startsWith('#!') ? source.indexOf('\n') + 1 : 0;
  const trace = `import {appendFileSync as traceEntry} from 'node:fs'; traceEntry(${JSON.stringify(log)}, process.cwd() + '\\n');\n`;
  writeFileSync(handler, source.slice(0, insertion) + trace + source.slice(insertion));
  return log;
}

const protectedWrite = 'printf example > .project/tickets/example/ticket.md';

it('preserves the installed direct-load shell guard when the profile setting is absent', () => {
  const { project, deliver } = fixture();
  expect(JSON.parse(deliver('beforeShellExecution', project, protectedWrite)).permission).toBe(
    'deny',
  );
  expect(JSON.parse(deliver('beforeShellExecution', project, 'printf example')).permission).toBe(
    'allow',
  );
});

it('enrollment preserves one call to the shared handler per delivered shell event', () => {
  const { root, project, pkg, manifestPath, manifest, env, deliver } = fixture();
  const profile = nodePath.join(root, 'profile');
  mkdirSync(profile);
  env.CURSOR_CONFIG_DIR = profile;
  const log = traceShellGuard(root, pkg);
  const sibling = workspace(root, 'sibling');
  const shell = (cwd: string) => {
    expect(JSON.parse(deliver('beforeShellExecution', cwd, protectedWrite)).permission).toBe(
      'deny',
    );
  };
  shell(project);
  enrollCursorCli(profile, project, pkg);
  deliver('sessionStart', project);
  expect(hasCurrentCursorCliSession(profile, project, pkg, 'fixture-session')).toBe(true);
  shell(project);
  deliver('sessionStart', sibling);
  expect(hasCurrentCursorCliSession(profile, sibling, pkg, 'fixture-session')).toBe(false);
  shell(sibling);
  expect(readFileSync(manifestPath, 'utf8')).toBe(manifest);
  expect(
    readFileSync(log, 'utf8')
      .trimEnd()
      .split('\n')
      .map(cwd => nodePath.basename(cwd)),
  ).toEqual(['project', 'project', 'sibling']);
});

it('keeps one working shell guard after the installed startup handler fails', () => {
  const { root, project, pkg, env, deliver } = fixture();
  const profile = nodePath.join(root, 'profile');
  mkdirSync(profile);
  env.CURSOR_CONFIG_DIR = profile;
  const primary = cursorPluginBindings().find(binding => binding.event === 'sessionStart');
  if (!primary) throw new Error('Expected a primary startup handler');
  writeFileSync(
    nodePath.join(pkg, CURSOR_PLUGIN_LAYOUT.templates, 'hooks', primary.path),
    'process.exit(7);',
  );
  const log = traceShellGuard(root, pkg);
  enrollCursorCli(profile, project, pkg);
  deliver('sessionStart', project, undefined, 7);
  expect(hasCurrentCursorCliSession(profile, project, pkg, 'fixture-session')).toBe(false);
  expect(JSON.parse(deliver('beforeShellExecution', project, protectedWrite)).permission).toBe(
    'deny',
  );
  expect(readFileSync(log, 'utf8').trim().split('\n')).toEqual([realpathSync(project)]);
});

it('runs the registered shell commands once after replacement enrollment', () => {
  const { root, project, pkg, env, deliver, manifest } = fixture();
  const profile = nodePath.join(root, 'profile');
  const replacement = nodePath.join(root, 'replacement');
  mkdirSync(profile);
  env.CURSOR_CONFIG_DIR = profile;
  const log = traceShellGuard(root, pkg);
  cpSync(pkg, replacement, { recursive: true });
  enrollCursorCli(profile, project, pkg);
  deliver('sessionStart', project);
  expect(hasCurrentCursorCliSession(profile, project, pkg, 'fixture-session')).toBe(true);
  enrollCursorCli(profile, project, replacement);
  expect(hasCurrentCursorCliSession(profile, project, pkg, 'fixture-session')).toBe(false);

  const hooks = JSON.parse(manifest).hooks as Record<string, { command: string }[]>;
  function runRegistered(command: string, plugin: string, event: string, shell?: string) {
    const result = spawnSync('/bin/sh', ['-c', command], {
      cwd: project,
      encoding: 'utf8',
      env: { ...env, CURSOR_PLUGIN_ROOT: plugin },
      input: JSON.stringify({
        cursor_version: targets.cursorCli.version,
        hook_event_name: event,
        workspace_roots: [project],
        conversation_id: 'replacement-session',
        command: shell,
      }),
    });
    expect(result.status, result.stderr).toBe(0);
    return result.stdout;
  }
  const startupCommands = hooks.sessionStart ?? [];
  for (const { command } of startupCommands) runRegistered(command, replacement, 'sessionStart');
  expect(hasCurrentCursorCliSession(profile, project, replacement, 'replacement-session')).toBe(
    true,
  );
  const commands = [
    [protectedWrite, 'deny'],
    ['printf allowed', 'allow'],
  ] as const;
  for (const [action, decision] of commands) {
    const responses = (hooks.beforeShellExecution ?? []).map(
      ({ command }) =>
        JSON.parse(runRegistered(command, pkg, 'beforeShellExecution', action)).permission,
    );
    expect(responses).toEqual([decision]);
  }
  expect(readFileSync(log, 'utf8').trim().split('\n')).toEqual([
    realpathSync(project),
    realpathSync(project),
  ]);
  const files = readdirSync(profile, { recursive: true, withFileTypes: true }).filter(
    entry => !entry.isDirectory(),
  );
  const digest = (value: string) => createHash('sha256').update(value).digest('hex');
  const checkout = digest(realpathSync(project));
  const activation = nodePath.join(CURSOR_CLI_PROFILE_LAYOUT.activations, checkout);
  const paths = files
    .map(entry => nodePath.relative(profile, nodePath.join(entry.parentPath, entry.name)))
    .toSorted((a, b) => a.localeCompare(b));
  expect(paths).toEqual(
    [
      nodePath.join(activation, `${digest('fixture-session')}.json`),
      nodePath.join(activation, `${digest('replacement-session')}.json`),
      nodePath.join(CURSOR_CLI_PROFILE_LAYOUT.enrollments, `${checkout}.json`),
    ].toSorted((a, b) => a.localeCompare(b)),
  );
});
