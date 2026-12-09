import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { afterEach, expect, it, vi } from 'vitest';

import { createResult } from '../../src/cli-protocol/result.js';
import { installLifecycle } from '../../src/lifecycle/commands.js';
import {
  recordScenarioStartup,
  verifiedScenarioStartup,
} from '../../src/lifecycle/scenario-startup.js';
import {
  rememberScenarioUpgrade,
  reportScenarioUpgrade,
} from '../../src/lifecycle/scenario-upgrade.js';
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

it('detects an altered writer list before evaluating startup evidence', () => {
  const cwd = createTemporaryDirectory();
  try {
    vi.stubEnv('SAFEWORD_REVIEW_KEY_ROOT', cwd);
    const writer = { pid: 514, started_at: '2026-12-08T10:00:00.000Z' };
    observe.mockReturnValue([writer]);
    rememberScenarioUpgrade(cwd, { captured_at: new Date().toISOString(), writers: [writer] });
    const pending = path.join(cwd, '.safeword/state/scenario-upgrade/pending.json');
    const saved = JSON.parse(readFileSync(pending, 'utf8'));
    writeFileSync(pending, JSON.stringify({ ...saved, writers: [] }));
    const result = reportScenarioUpgrade(cwd, createResult({ state: 'healthy' }));
    expect(result.findings[0]?.message).toContain('verify the saved upgrade record');
    const active = path.join(path.dirname(pending), 'active.json');
    expect(existsSync(active)).toBe(false);
  } finally {
    removeTemporaryDirectory(cwd);
  }
});

it('reports the outstanding host when only one selected plugin has restarted', () => {
  const cwd = createTemporaryDirectory();
  try {
    vi.stubEnv('SAFEWORD_REVIEW_KEY_ROOT', cwd);
    observe.mockReturnValue([]);
    rememberScenarioUpgrade(cwd, { captured_at: new Date().toISOString(), writers: [] });
    const root = path.resolve(import.meta.dirname, '../../../..');
    const codex = path.join(root, 'packages/cli/codex-plugin');
    const claude = path.join(root, 'plugin');
    recordScenarioStartup(cwd, 'codex', codex, 'fresh-codex');
    const result = reportScenarioUpgrade(cwd, createResult({ state: 'healthy' }), () => ({
      codex,
      claude,
    }));
    expect(result.findings[0]?.message).toContain('Start Claude Code in this project');
    expect(existsSync(path.join(cwd, '.safeword/state/scenario-upgrade/active.json'))).toBe(false);
  } finally {
    removeTemporaryDirectory(cwd);
  }
});

it.each(['codex', 'claude'] as const)(
  'uses only current %s startup evidence from the selected installation',
  host => {
    const cwd = createTemporaryDirectory();
    try {
      vi.stubEnv('SAFEWORD_REVIEW_KEY_ROOT', cwd);
      const root = path.resolve(import.meta.dirname, '../../../..');
      const plugin = path.join(root, host === 'codex' ? 'packages/cli/codex-plugin' : 'plugin');
      rememberScenarioUpgrade(cwd, { captured_at: new Date().toISOString(), writers: [] });
      recordScenarioStartup(cwd, host, plugin, 'new-session');
      const current = verifiedScenarioStartup(cwd, host, plugin);
      expect(current?.bundle_root).toBe(realpathSync(plugin));
      expect(verifiedScenarioStartup(cwd, host, path.dirname(plugin))).toBeUndefined();
      const file = path.join(cwd, '.safeword/state/scenario-upgrade', `${host}-startup.json`);
      const original = readFileSync(file, 'utf8');
      const saved = JSON.parse(original);
      writeFileSync(file, JSON.stringify({ ...saved, tag: 'invalid' }));
      expect(verifiedScenarioStartup(cwd, host, plugin)).toBeUndefined();
      writeFileSync(file, original);
      const pending = path.join(path.dirname(file), 'pending.json');
      writeFileSync(pending, `${readFileSync(pending, 'utf8')}\n`);
      expect(verifiedScenarioStartup(cwd, host, plugin)).toBeUndefined();
    } finally {
      removeTemporaryDirectory(cwd);
    }
  },
);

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
