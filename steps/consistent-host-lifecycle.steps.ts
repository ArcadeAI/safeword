import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  unlinkSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';

import { After, Given, Then, When } from '@cucumber/cucumber';

import { discoverCodexResources } from '../packages/cli/scripts/check-codex-internal-reference.js';
import { OPENCODE_V2_PLUGIN_LAYOUT } from '../packages/cli/src/schema.js';
import type { SafewordWorld } from './world.js';

import { prepareSelectedProject, type SelectedProject } from './support/selected-host-project.js';

interface SelectionWorld extends SafewordWorld {
  selection?: SelectedProject;
  selectedResult?: string;
  installed?: { config: Buffer; enrollment: Buffer; record: string };
  repeat?: { changed: boolean; state: string };
  originalAssets?: Record<string, string>;
  sibling?: { installation: string; config: Buffer };
}

After(
  { tags: '@consistent-host-contract.TBU2.R2 or @selected-repair' },
  function (this: SelectionWorld) {
    if (this.selection) rmSync(this.selection.root, { recursive: true, force: true });
  },
);

function prepareSelection(world: SelectionWorld) {
  const descriptor =
    world.parameters.opencodeFixtureFile ?? process.env.SAFEWORD_OPENCODE_TEST_CONFIG;
  world.selection = prepareSelectedProject(descriptor);
}

Given(
  'one host is selected and another host has existing user-owned assets and an executable probe sentinel',
  function (this: SelectionWorld) {
    prepareSelection(this);
    assert.ok(this.selection);
    this.originalAssets = this.selection.unselectedAssets();
  },
);

When(
  'Safeword runs {string} for the selected integration',
  { timeout: 180_000 },
  function (this: SelectionWorld, operation: string) {
    const fixture = this.selection;
    assert.ok(fixture);
    if (operation !== 'install') {
      assert.equal(fixture.run('install').state, 'changed');
      fixture.verifyActive();
    }
    switch (operation) {
      case 'install':
        assert.equal(fixture.run('install').state, 'changed');
        fixture.verifyActive();
        this.selectedResult = 'active installed delivery';
        break;
      case 'upgrade': {
        const before = readFileSync(fixture.config);
        const result = fixture.run('upgrade');
        assert.equal(result.changed, false);
        assert.equal(result.state, 'healthy');
        assert.deepEqual(readFileSync(fixture.config), before);
        fixture.verifyActive();
        this.selectedResult = 'active current delivery';
        break;
      }
      case 'repair': {
        const config = JSON.parse(readFileSync(fixture.config, 'utf8'));
        const before = structuredClone(config);
        assert.equal(config.plugins.length, 2);
        config.plugins = ['unrelated'];
        writeFileSync(fixture.config, JSON.stringify(config));
        assert.equal(fixture.run('install').state, 'changed');
        fixture.verifyActive();
        assert.deepEqual(JSON.parse(readFileSync(fixture.config, 'utf8')), before);
        this.selectedResult = 'restored active delivery';
        break;
      }
      case 'uninstall': {
        const enrollments = path.join(fixture.profile, OPENCODE_V2_PLUGIN_LAYOUT.enrollments);
        assert.equal(readdirSync(enrollments).length, 1);
        const plan = fixture.run('uninstall', [], 2);
        assert.equal(plan.state, 'action_required');
        assert.equal(
          fixture.run('uninstall', ['--yes', '--plan', plan.data.plan.id]).state,
          'changed',
        );
        assert.deepEqual(JSON.parse(readFileSync(fixture.config, 'utf8')), {
          theme: 'custom',
          plugins: ['unrelated'],
        });
        assert.deepEqual(existsSync(enrollments) ? readdirSync(enrollments) : [], []);
        const removed = fixture.run('conformance', [], 2);
        assert.equal(removed.state, 'action_required');
        assert.equal(removed.data.conformant, false);
        assert.ok(
          removed.findings.some(
            (finding: { code: string }) => finding.code === 'OPENCODE_V2_ENROLLMENT_REQUIRED',
          ),
        );
        this.selectedResult = 'integration removed';
        break;
      }
      default:
        throw new Error(`Unknown lifecycle operation: ${operation}`);
    }
  },
);

Then(
  "the selected integration has verified result {string} while the other host's assets remain byte-identical and its executable probe sentinel is not invoked",
  function (this: SelectionWorld, expected: string) {
    assert.ok(this.selection);
    assert.equal(this.selectedResult, expected);
    assert.deepEqual(this.selection.unselectedAssets(), this.originalAssets);
    assert.equal(existsSync(this.selection.probe), false);
  },
);

Given(
  'selected native delivery is installed and verified',
  { timeout: 180_000 },
  function (this: SelectionWorld) {
    prepareSelection(this);
    const project = this.selection!;
    assert.equal(project.run('install').state, 'changed');
    project.verifyActive();
    const directory = path.join(project.profile, OPENCODE_V2_PLUGIN_LAYOUT.enrollments);
    const records = readdirSync(directory);
    assert.equal(records.length, 1);
    this.installed = {
      config: readFileSync(project.config),
      record: records[0]!,
      enrollment: readFileSync(path.join(directory, records[0]!)),
    };
  },
);
When(
  'the same install operation is repeated',
  { timeout: 120_000 },
  function (this: SelectionWorld) {
    assert.ok(this.selection);
    this.repeat = this.selection.run('install');
  },
);
Then(
  'it reports no required delivery mutation and retains one active framework authority',
  { timeout: 120_000 },
  function (this: SelectionWorld) {
    assert.ok(this.selection && this.installed);
    assert.equal(this.repeat?.changed, false);
    assert.equal(this.repeat.state, 'healthy');
    const directory = path.join(this.selection.profile, OPENCODE_V2_PLUGIN_LAYOUT.enrollments);
    assert.deepEqual(readdirSync(directory), [this.installed.record]);
    assert.deepEqual(
      readFileSync(path.join(directory, this.installed.record)),
      this.installed.enrollment,
    );
    assert.deepEqual(readFileSync(this.selection.config), this.installed.config);
    const { plugins } = JSON.parse(this.installed.config.toString());
    assert.equal(plugins.filter((entry: unknown) => entry !== 'unrelated').length, 1);
    this.selection.verifyActive();
  },
);

const note = '.project/customer-note.md';
const noteContents = 'Customer knowledge shared by both hosts.\n';

Given(
  'two selected hosts use shared framework resources and project-owned knowledge',
  { timeout: 180_000 },
  async function (this: SelectionWorld) {
    prepareSelection(this);
    const fixture = this.selection;
    assert.ok(fixture);
    mkdirSync(path.join(fixture.project, '.project'), { recursive: true });
    writeFileSync(path.join(fixture.project, note), noteContents);
    assert.equal(fixture.run('install').state, 'changed');
    fixture.verifyActive();
    const descriptor = process.env.SAFEWORD_CODEX_TEST_CONFIG;
    assert.ok(descriptor, 'A prepared Codex binary is required');
    const { binary } = JSON.parse(readFileSync(descriptor, 'utf8'));
    assert.ok(typeof binary === 'string' && path.isAbsolute(binary));
    const executable = path.join(fixture.root, 'bin', 'codex');
    unlinkSync(executable);
    symlinkSync(binary, executable);
    const options = {
      cwd: fixture.project,
      env: fixture.environment(),
      encoding: 'utf8' as const,
      timeout: 60_000,
    };
    execFileSync(
      binary,
      ['plugin', 'marketplace', 'add', path.resolve(import.meta.dirname, '..'), '--json'],
      options,
    );
    const installation = JSON.parse(
      execFileSync(binary, ['plugin', 'add', 'safeword@safeword', '--json'], options),
    ).installedPath;
    const enrolled = fixture.run('install', [], 2, 'codex');
    assert.equal(enrolled.state, 'action_required');
    assert.deepEqual(enrolled.data.selected_agents, ['codex']);
    assert.ok(
      enrolled.findings.some((row: { code: string }) => row.code === 'SETUP_CODEX_PLUGIN_HANDOFF'),
    );
    assert.ok(
      enrolled.findings.some(
        (row: { code: string }) => row.code === 'CODEX_PLUGIN_ENABLED_HOOK_UNPROVEN',
      ),
    );
    const home = path.dirname(fixture.unselectedConfig);
    const response = await discoverCodexResources(
      binary,
      home,
      fixture.project,
      'skills/list',
      options.env,
    );
    const skillPath = realpathSync(path.join(installation, 'skills/explain/SKILL.md'));
    assert.ok(
      response.result.data.some(row =>
        row.skills?.some(skill => skill.enabled && realpathSync(skill.path) === skillPath),
      ),
    );
    this.sibling = { installation, config: readFileSync(fixture.config) };
  },
);

When(
  'Safeword uninstalls one host integration',
  { timeout: 180_000 },
  function (this: SelectionWorld) {
    const fixture = this.selection;
    assert.ok(fixture && this.sibling);
    const plan = fixture.run('uninstall', [], 2, 'codex');
    assert.equal(plan.state, 'action_required');
    assert.ok(plan.data.plan?.id, JSON.stringify(plan));
    const removed = fixture.run('uninstall', ['--yes', '--plan', plan.data.plan.id], 0, 'codex');
    assert.equal(removed.state, 'changed');
    assert.equal(existsSync(this.sibling.installation), false);
  },
);

Then(
  'the remaining host still loads its contracted resources and the project knowledge is preserved',
  { timeout: 120_000 },
  function (this: SelectionWorld) {
    const fixture = this.selection;
    assert.ok(fixture && this.sibling);
    assert.deepEqual(readFileSync(fixture.config), this.sibling.config);
    assert.equal(readFileSync(path.join(fixture.project, note), 'utf8'), noteContents);
    const { data } = fixture.run('conformance');
    assert.equal(data.conformant, true);
    assert.equal(data.capture.native_activation.event, 'pre_tool');
    assert.ok(
      data.capture.registrations.some(
        (row: { id: string; state: string }) =>
          row.id === 'safeword-explain' && row.state === 'active',
      ),
    );
  },
);

Given(
  'protection is unavailable because a selected host has safely repairable stale Safeword-owned delivery',
  { timeout: 180_000 },
  function (this: SelectionWorld) {
    prepareSelection(this);
    const fixture = this.selection;
    assert.ok(fixture);
    assert.equal(fixture.run('install').state, 'changed');
    fixture.verifyActive();
    const config = JSON.parse(readFileSync(fixture.config, 'utf8'));
    assert.equal(config.plugins.length, 2);
    config.plugins = ['unrelated'];
    writeFileSync(fixture.config, JSON.stringify(config));
    const status = fixture.run('status', [], 2);
    assert.equal(status.state, 'action_required');
    assert.equal(
      status.data.surfaces.find((surface: { name: string }) => surface.name === 'opencode')?.data
        .activated,
      false,
    );
  },
);
When(
  'the normal repair operation succeeds and protection is verified',
  { timeout: 180_000 },
  function (this: SelectionWorld) {
    assert.ok(this.selection);
    const result = this.selection.run('install');
    assert.equal(result.state, 'changed');
    this.selection.verifyActive();
  },
);
Then(
  'the workflow resumes with the restored guarantee without asking the user how to package or translate it',
  function (this: SelectionWorld) {
    assert.ok(this.selection);
    const plugins = JSON.parse(readFileSync(this.selection.config, 'utf8')).plugins;
    assert.ok(plugins.includes('unrelated'));
    assert.equal(plugins.length, 2);
    assert.equal(existsSync(this.selection.probe), false);
  },
);
