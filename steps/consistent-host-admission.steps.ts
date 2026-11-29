import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { After, Given, When, Then } from '@cucumber/cucumber';
import { createSafewordBasePackageJson } from '../packages/cli/tests/helpers/base-project-package.js';
import { selectOpenCodePackage } from '../packages/cli/tests/helpers/selected-opencode.js';

interface AdmissionWorld {
  root: string;
  project: string;
  version: string;
  environment: ReturnType<typeof selectOpenCodePackage>;
  status: {
    state: string;
    next_actions: { instruction: string }[];
    data: {
      surfaces: {
        name: string;
        data: { installed: boolean; activated: boolean; conformant: boolean };
      }[];
    };
  };
}

function cli(world: AdmissionWorld, args: string[], env: NodeJS.ProcessEnv) {
  const result = spawnSync(
    process.execPath,
    [path.resolve(import.meta.dirname, '../packages/cli/dist/cli.js'), ...args],
    {
      cwd: world.project,
      env: { ...process.env, ...env },
      encoding: 'utf8',
      timeout: 30_000,
    },
  );
  assert.ifError(result.error);
  return result;
}

Given(
  'a project has a selected OpenCode package installed',
  { timeout: 60_000 },
  function (this: AdmissionWorld) {
    this.root = mkdtempSync(path.join(tmpdir(), 'safeword-unlisted-'));
    this.project = path.join(this.root, 'project');
    mkdirSync(this.project);
    createSafewordBasePackageJson(this.project);
    const result = cli(
      this,
      ['install', '--json', '--no-input', '--offline', '--agents=none', '--no-modify'],
      { SAFEWORD_SKIP_INSTALL: '1' },
    );
    assert.equal(result.status, 0, result.stdout + result.stderr);
    this.environment = selectOpenCodePackage(this.root, this.project);
  },
);
Given(
  'the observed OpenCode version is outside the supported release inventory',
  function (this: AdmissionWorld) {
    this.version = '2.999.0';
  },
);
When('the builder requests Safeword status', { timeout: 60_000 }, function (this: AdmissionWorld) {
  const result = cli(
    this,
    ['status', '--json', '--no-input', '--offline', '--agents=opencode'],
    this.environment(this.version),
  );
  assert.equal(result.status, 2, result.stdout + result.stderr);
  this.status = JSON.parse(result.stdout);
});
Then(
  'Safeword reports the package as installed and the affected protection as unverified',
  function (this: AdmissionWorld) {
    assert.equal(this.status.state, 'action_required');
    const surface = this.status.data.surfaces.find(row => row.name === 'opencode');
    assert.ok(surface);
    assert.equal(surface.data.installed, true);
    assert.equal(surface.data.activated, false);
    assert.equal(surface.data.conformant, false);
  },
);
Then(
  'Safeword recommends updating Safeword and restarting OpenCode',
  function (this: AdmissionWorld) {
    assert.ok(
      this.status.next_actions.some(row =>
        /update Safeword.*restart OpenCode/iu.test(row.instruction),
      ),
      JSON.stringify(this.status.next_actions),
    );
  },
);
After({ tags: '@headless-admission' }, function (this: AdmissionWorld) {
  if (this.root) rmSync(this.root, { recursive: true, force: true });
});
