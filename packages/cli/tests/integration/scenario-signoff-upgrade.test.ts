import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { afterEach, expect, it, vi } from 'vitest';

import { createResult } from '../../src/cli-protocol/result.js';
import { installLifecycle } from '../../src/lifecycle/commands.js';
import { rememberScenarioUpgrade } from '../../src/lifecycle/scenario-upgrade.js';
import { createTemporaryDirectory, initGitRepo, removeTemporaryDirectory } from '../helpers.js';

const observe = vi.hoisted(() => vi.fn());
vi.mock(import('../../src/codex-plugin/host-process.js'), async importOriginal => ({
  ...(await importOriginal()),
  observeScenarioWriters: observe,
}));

afterEach(() => vi.unstubAllEnvs());

it('remembers existing approval writers before replacing either participating plugin', async () => {
  vi.stubEnv('SAFEWORD_SKIP_INSTALL', '1');
  const cwd = createTemporaryDirectory();
  try {
    initGitRepo(cwd);
    const directory = path.join(cwd, '.safeword/state/scenario-upgrade');
    const oldWriter = { pid: 514, started_at: '2026-12-08T10:00:00.000Z' };
    observe.mockReturnValue([oldWriter]);
    const install = vi.fn(() => {
      // The host port can replace its bundle as soon as this call starts.
      const pending = path.join(directory, 'pending.json');
      expect(existsSync(pending)).toBe(true);
      expect(JSON.parse(readFileSync(pending, 'utf8')).writers).toEqual([oldWriter]);
      return Promise.resolve(createResult({ state: 'healthy' }));
    });
    const result = await installLifecycle(
      {
        cwd,
        options: { agents: 'codex,claude', modify: false },
        operands: [],
        offline: false,
        noInput: true,
      },
      { installCodex: install, installClaude: install },
    );
    expect(result.errors).toEqual([]);
    expect(result.findings).toContainEqual(
      expect.objectContaining({
        code: 'SCENARIO_UPGRADE_PENDING',
        message: expect.stringContaining(
          'An earlier Codex or Claude Code process is still running.',
        ),
      }),
    );
    expect(install).toHaveBeenCalledTimes(2);
    expect(existsSync(path.join(directory, 'active.json'))).toBe(false);
  } finally {
    removeTemporaryDirectory(cwd);
  }
});

it('keeps the legacy route available when the pending writer record is unreadable', () => {
  const cwd = createTemporaryDirectory();
  try {
    const snapshot = { captured_at: new Date().toISOString(), writers: [] };
    rememberScenarioUpgrade(cwd, snapshot);
    const directory = path.join(cwd, '.safeword/state/scenario-upgrade');
    const pending = path.join(directory, 'pending.json');
    writeFileSync(pending, 'broken');
    expect(rememberScenarioUpgrade(cwd, snapshot)).toBe(false);
    expect(readFileSync(pending, 'utf8')).toBe('broken');
    expect(existsSync(path.join(directory, 'active.json'))).toBe(false);
  } finally {
    removeTemporaryDirectory(cwd);
  }
});

it.each(['codex', 'claude'] as const)(
  'binds %s startup evidence to the launched bundle without activating the project',
  host => {
    const cwd = createTemporaryDirectory();
    try {
      initGitRepo(cwd);
      const root = path.resolve(import.meta.dirname, '../../../..');
      const plugin = path.join(root, host === 'codex' ? 'packages/cli/codex-plugin' : 'plugin');
      rememberScenarioUpgrade(cwd, { captured_at: new Date().toISOString(), writers: [] });
      const directory = path.join(cwd, '.safeword/state/scenario-upgrade');
      const environment = {
        ...process.env,
        CODEX_HOME: path.join(cwd, 'codex-home'),
        CLAUDE_PROJECT_DIR: cwd,
        CLAUDE_CONFIG_DIR: path.join(cwd, 'claude-config'),
        CLAUDE_PLUGIN_DATA: path.join(cwd, 'plugin-data'),
        CLAUDE_PLUGIN_ROOT: plugin,
      };
      const command =
        host === 'codex'
          ? [path.join(plugin, 'runtime/cli.js'), 'hook', 'codex', 'session-start', '--plugin-hook']
          : [path.join(plugin, 'runtime/dispatch.js'), 'SessionStart', '--', 'bun', '-e', ''];
      const result = spawnSync('bun', command, {
        cwd,
        env: environment,
        encoding: 'utf8',
        input: JSON.stringify({
          cwd,
          hook_event_name: 'SessionStart',
          session_id: 'candidate-startup',
          source: 'startup',
        }),
      });
      expect(result.status, result.stderr).toBe(0);
      const evidence = path.join(directory, `${host}-startup.json`);
      expect(existsSync(evidence)).toBe(true);
      const runtime = readFileSync(path.join(plugin, 'runtime/cli.js'));
      expect(JSON.parse(readFileSync(evidence, 'utf8'))).toMatchObject({
        host,
        bundle_root: realpathSync(plugin),
        runtime_sha256: createHash('sha256').update(runtime).digest('hex'),
      });
      expect(existsSync(path.join(directory, 'active.json'))).toBe(false);
    } finally {
      removeTemporaryDirectory(cwd);
    }
  },
);
