import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { After, Given, When, Then } from '@cucumber/cucumber';
import { nativeHooks } from '../packages/cli/tests/helpers/codex-internal-workflows.js';

interface World {
  disposable?: string;
  project: string;
  profile: string;
  binary: string;
  install(): {
    state: string;
    changed: boolean;
    next_actions: { kind: string; instruction?: string; requires_human: boolean }[];
  };
  recovery: ReturnType<World['install']>;
}
async function untrustedHooks(world: World) {
  const hooks = await nativeHooks(world.binary, world.profile, world.project);
  assert.deepEqual(hooks.map(hook => hook.eventName).sort(), [
    'postToolUse',
    'preToolUse',
    'sessionStart',
    'stop',
    'userPromptSubmit',
  ]);
  for (const hook of hooks) {
    assert.equal(hook.enabled, true);
    assert.equal(hook.trustStatus, 'untrusted');
  }
}
Given(
  "a required host hook needs the user's trust decision before it can run",
  { timeout: 120_000 },
  async function (this: World) {
    const config = process.env.SAFEWORD_CODEX_TEST_CONFIG;
    assert.ok(config);
    this.binary = JSON.parse(readFileSync(config, 'utf8')).binary;
    assert.ok(path.isAbsolute(this.binary));
    this.disposable = mkdtempSync(path.join(tmpdir(), 'safeword-trust-recovery-'));
    this.project = path.join(this.disposable, 'project');
    this.profile = path.join(this.disposable, 'profile');
    const home = path.join(this.disposable, 'home'),
      bin = path.join(this.disposable, 'bin');
    for (const dir of [home, bin, this.project, this.profile]) mkdirSync(dir);
    symlinkSync(this.binary, path.join(bin, 'codex'));
    writeFileSync(
      path.join(this.project, 'package.json'),
      '{"name":"trust-check","version":"0.0.0"}',
    );
    const env = {
      ...process.env,
      HOME: home,
      CODEX_HOME: this.profile,
      PATH: bin + path.delimiter + process.env.PATH,
    };
    const init = spawnSync('git', ['init', '-q'], { cwd: this.project, env });
    assert.equal(init.status, 0);
    this.install = () => {
      const run = spawnSync(
        process.execPath,
        [
          path.resolve(import.meta.dirname, '../packages/cli/dist/cli.js'),
          'codex',
          'install',
          '--json',
          '--no-input',
        ],
        { cwd: this.project, env, encoding: 'utf8', timeout: 60_000 },
      );
      assert.ifError(run.error);
      assert.equal(run.status, 2, run.stderr || run.stdout);
      return JSON.parse(run.stdout);
    };
    const repo = path.resolve(import.meta.dirname, '..');
    for (const args of [
      ['plugin', 'marketplace', 'add', repo, '--json'],
      ['plugin', 'add', 'safeword', '--marketplace', 'safeword', '--json'],
    ]) {
      const setup = spawnSync(this.binary, ['--enable', 'plugins', ...args], {
        cwd: this.project,
        env,
        encoding: 'utf8',
        timeout: 30_000,
      });
      assert.ifError(setup.error);
      assert.equal(setup.status, 0, setup.stderr);
    }
    await untrustedHooks(this);
  },
);
When(
  'Safeword attempts automatic integration recovery',
  { timeout: 60_000 },
  function (this: World) {
    this.recovery = this.install();
  },
);
Then(
  'it directs the user to the supported trust action and does not bypass that decision',
  { timeout: 60_000 },
  async function (this: World) {
    assert.equal(this.recovery.state, 'action_required');
    assert.equal(this.recovery.changed, false);
    assert.ok(
      this.recovery.next_actions.some(
        row => row.kind === 'human' && row.requires_human && row.instruction?.includes('/hooks'),
      ),
    );
    await untrustedHooks(this);
  },
);
After({ tags: '@headless-native-evidence' }, function (this: World) {
  if (this.disposable) rmSync(this.disposable, { recursive: true, force: true });
});
