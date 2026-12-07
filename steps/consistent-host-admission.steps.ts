import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { openCodeV2PayloadDigest } from '../packages/cli/src/opencode/v2-enrollment.js';
import { verifyOpenCodeReleaseEvidence } from '../packages/cli/scripts/lib/opencode-release-evidence.js';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { After, Given, Then, When } from '@cucumber/cucumber';
import { createSafewordBasePackageJson } from '../packages/cli/tests/helpers/base-project-package.js';
import { selectOpenCodePackage } from '../packages/cli/tests/helpers/selected-opencode.js';

import { OPENCODE_V2_PLUGIN_LAYOUT } from '../packages/cli/src/schema.js';
import hostReleases from '../packages/cli/src/lifecycle/host-releases.json' with { type: 'json' };
import { openCodePopulation } from '../packages/cli/scripts/lib/opencode-population.js';
import { PRODUCTION_INTEGRATIONS } from '../packages/cli/src/lifecycle/integrations.js';
import { discoverNativeHandlers } from '../packages/cli/src/host-contract/native-handler-discovery.js';

interface AdmissionWorld {
  evaluateRelease(): void;
  profile: string;
  privateEnv: NodeJS.ProcessEnv;
  install: {
    state: string;
    findings: { code: string }[];
    next_actions: { instruction?: string; command?: string }[];
  };
  handlers: ReturnType<typeof discoverNativeHandlers>;
  cases: ReturnType<typeof openCodePopulation>;
  review: {
    state: string;
    findings: { code: string; message: string }[];
    recovery: { command: string; description: string }[];
    data: { review_id: string; status: string; independence: string; review_targets: string[] };
  };
  requestStatus(): void;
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
        state: string;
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
      env,
      encoding: 'utf8',
      timeout: 30_000,
    },
  );
  assert.ifError(result.error);
  return result;
}

Given(
  /^(?:a project has a selected OpenCode package installed|a package and capability declaration are structurally valid but installed-host conformance did not run)$/,
  { timeout: 60_000 },
  function (this: AdmissionWorld) {
    this.root = mkdtempSync(path.join(tmpdir(), 'safeword-unlisted-'));
    this.project = path.join(this.root, 'project');
    mkdirSync(this.project);
    createSafewordBasePackageJson(this.project);
    const result = cli(
      this,
      ['install', '--json', '--no-input', '--offline', '--agents=none', '--no-modify'],
      { ...process.env, SAFEWORD_SKIP_INSTALL: '1' },
    );
    assert.equal(result.status, 0, result.stdout + result.stderr);
    this.environment = selectOpenCodePackage(this.root, this.project);
  },
);
Given(
  'the observed OpenCode version is outside the supported release inventory',
  function (this: AdmissionWorld) {
    this.version = '2.999.0';
    this.requestStatus = () => {
      const result = cli(
        this,
        ['status', '--json', '--no-input', '--offline', '--agents=opencode'],
        { ...process.env, ...this.environment(this.version) },
      );
      assert.equal(result.status, 2, result.stdout + result.stderr);
      this.status = JSON.parse(result.stdout);
    };
  },
);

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

Given('OpenCode V2 is the sole supported OpenCode target', function () {
  assert.match(hostReleases.opencode.version, /^2\./u);
});
When(
  'Safeword derives active delivery and the required OpenCode runtime population',
  { timeout: 60000 },
  function (this: AdmissionWorld) {
    const repo = path.resolve(import.meta.dirname, '..');
    this.root = mkdtempSync(path.join(tmpdir(), 'safeword-derived-opencode-'));
    const output = path.join(this.root, 'package');
    const generated = spawnSync(
      'bun',
      [path.join(repo, 'packages/cli/scripts/generate-opencode-v2-plugin.ts'), '--output', output],
      { cwd: repo, encoding: 'utf8', timeout: 50_000 },
    );
    assert.equal(generated.status, 0, generated.stderr);
    const adapter = PRODUCTION_INTEGRATIONS.find(row => row.id === 'opencode');
    assert.ok(adapter?.nativeHandlerSources);
    this.handlers = adapter.nativeHandlerSources.flatMap(source =>
      discoverNativeHandlers(repo, 'opencode', source),
    );
    this.cases = openCodePopulation();
  },
);
Then(
  'V1 has no active registration or generated delivery and no V1 runtime is selected or required while V2 CLI and TUI remain required',
  function (this: AdmissionWorld) {
    assert.ok(this.handlers.some(row => row.event === 'tool.execute.before'));
    assert.ok(this.handlers.every(row => row.source_family === 'opencode-v2'));
    assert.deepEqual([...new Set(this.cases.map(row => row.runtime))].sort(), ['CLI', 'TUI']);
    assert.ok(this.cases.every(row => row.version === hostReleases.opencode.version));
    const output = path.join(this.root, 'package');
    assert.equal(existsSync(path.join(output, OPENCODE_V2_PLUGIN_LAYOUT.entry)), true);
    assert.equal(existsSync(path.join(output, 'plugins/safeword.js')), false);
  },
);
Given('the OpenCode target is {string}', function (this: AdmissionWorld, target: string) {
  assert.equal(target, 'V2 package without current admission proof');
  this.root = mkdtempSync(path.join(tmpdir(), 'safeword-unadmitted-'));
  this.project = path.join(this.root, 'project');
  this.profile = path.join(this.root, 'profile');
  const bin = path.join(this.root, 'bin');
  for (const dir of [this.project, this.profile, bin]) mkdirSync(dir);
  createSafewordBasePackageJson(this.project);
  writeFileSync(path.join(this.profile, 'opencode.jsonc'), '{"plugins":[]}');
  writeFileSync(
    path.join(bin, 'opencode'),
    '#!/bin/sh\n[ "$1" = "--version" ] || exit 1\necho ' + hostReleases.opencode.version + '\n',
    { mode: 0o755 },
  );
  this.privateEnv = {
    ...process.env,
    HOME: this.root,
    OPENCODE_CONFIG_DIR: this.profile,
    XDG_CONFIG_HOME: this.root,
    PATH: bin,
    SAFEWORD_SKIP_INSTALL: '1',
  };
});
When(
  'the normal OpenCode {string} entrypoint evaluates that target',
  { timeout: 60000 },
  function (this: AdmissionWorld, entry: string) {
    assert.equal(entry, 'installation');
    const run = cli(
      this,
      ['install', '--agents=opencode', '--json', '--no-input', '--offline'],
      this.privateEnv,
    );
    assert.equal(run.status, 2, run.stdout + run.stderr);
    this.install = JSON.parse(run.stdout);
  },
);
Then(
  'it reports {string} with actionable recovery without installing V1 or claiming active protection',
  function (this: AdmissionWorld, reason: string) {
    assert.equal(reason, 'missing V2 admission');
    assert.equal(this.install.state, 'action_required');
    assert.ok(
      this.install.findings.some(row => row.code === 'OPENCODE_V2_ADMISSION_REQUIRED'),
      JSON.stringify(this.install.findings),
    );
    assert.ok(
      this.install.next_actions.some(row =>
        /opencode/iu.test(row.command ?? row.instruction ?? ''),
      ),
      JSON.stringify(this.install.next_actions),
    );
    assert.equal(readFileSync(path.join(this.profile, 'opencode.jsonc'), 'utf8'), '{"plugins":[]}');
    assert.equal(existsSync(path.join(this.profile, 'plugins/safeword.js')), false);
    const run = cli(
      this,
      ['status', '--agents=opencode', '--json', '--offline', '--no-input'],
      this.privateEnv,
    );
    const status: AdmissionWorld['status'] = JSON.parse(run.stdout);
    assert.equal(status.data.surfaces.find(row => row.name === 'opencode')?.data.activated, false);
  },
);

When('release evidence is evaluated for its claimed enforcement', function (this: AdmissionWorld) {
  const version = hostReleases.opencode.version;
  const status = cli(this, ['status', '--json', '--no-input', '--offline', '--agents=opencode'], {
    ...process.env,
    ...this.environment(version),
  });
  assert.equal(status.status, 2, status.stderr);
  const result = JSON.parse(status.stdout);
  assert.ok(
    result.findings.some(
      (row: { code: string }) => row.code === 'OPENCODE_V2_CONFORMANCE_REQUIRED',
    ),
  );
  const surface = result.data.surfaces.find((row: { name: string }) => row.name === 'opencode');
  assert.equal(surface?.data.installed, true);
  assert.equal(surface.data.conformant, false);
  const cases = openCodePopulation().map(row => row.id);
  const digest = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
  const packageDigest = openCodeV2PayloadDigest(path.join(this.root, 'candidate'));
  // Exercise the release reader after its caller's review check, with declared case IDs but no reports.
  const sourceRevision = 'a'.repeat(40);
  const bundle = Buffer.from(
    JSON.stringify({
      purpose: 'release-qualification',
      admission_eligible: true,
      source_head: sourceRevision,
      candidate_payload_sha256: packageDigest,
      case_ids: cases,
      report_sha256: {},
    }),
  );
  this.evaluateRelease = () =>
    verifyOpenCodeReleaseEvidence({
      bundle,
      reports: new Map(),
      sourceRevision,
      packageDigest,
      requiredCases: cases,
      approval: { sourceRevision, bundleDigest: digest(bundle) },
    });
});
Then('the claim is rejected as missing runtime proof', function (this: AdmissionWorld) {
  assert.throws(this.evaluateRelease, /Missing qualification reports/u);
});

Given(
  'no host mechanism or permitted alternative can enforce a required workflow guarantee',
  function (this: AdmissionWorld) {
    this.root = mkdtempSync(path.join(tmpdir(), 'safeword-no-reviewer-'));
    this.project = path.join(this.root, 'project');
    mkdirSync(this.project);
    mkdirSync(path.join(this.project, '.safeword'));
    writeFileSync(path.join(this.project, '.safeword/config.json'), '{}');
    writeFileSync(path.join(this.project, 'proposal.md'), '# Proposed change\n');
    const emptyBin = path.join(this.root, 'empty-bin');
    mkdirSync(emptyBin);
    this.privateEnv = {
      HOME: this.root,
      PATH: emptyBin,
      XDG_CONFIG_HOME: this.root,
      CODEX_HOME: path.join(this.root, 'codex'),
      CLAUDE_CONFIG_DIR: path.join(this.root, 'claude'),
      SAFEWORD_AGENT_RUNTIME: 'codex',
    };
  },
);
When('the builder requests that workflow', function (this: AdmissionWorld) {
  const run = cli(
    this,
    ['review', 'run', 'quality-review', '--json', '--', 'proposal.md'],
    this.privateEnv,
  );
  assert.equal(run.status, 2, run.stderr || run.stdout);
  this.review = JSON.parse(run.stdout);
});
Then(
  'Safeword names the unmet outcome, what remains usable, and a concrete recommended next action without claiming completion',
  function (this: AdmissionWorld) {
    const { state, findings, recovery, data } = this.review;
    assert.equal(state, 'action_required');
    assert.equal(data.status, 'blocked');
    assert.equal(data.independence, 'none');
    assert.ok(
      findings.some(
        row =>
          row.code === 'REVIEW_ROUTES_EXHAUSTED' &&
          /no independent check was recorded/iu.test(row.message),
      ),
    );
    assert.ok(
      recovery.some(
        row =>
          row.command === 'safeword review run quality-review -- proposal.md' &&
          /install or update Claude/iu.test(row.description),
      ),
    );

    // The request remains inspectable by its returned ID even without a reviewer.
    assert.deepEqual(data.review_targets, ['proposal.md']);
    assert.ok(data.review_id);
    const lookup = cli(this, ['review', 'status', data.review_id, '--json'], this.privateEnv);
    assert.equal(lookup.status, 2, lookup.stderr || lookup.stdout);
    const recorded = JSON.parse(lookup.stdout).data;
    assert.equal(recorded.review_id, data.review_id);
    assert.equal(recorded.status, 'blocked');
    assert.deepEqual(recorded.review_targets, ['proposal.md']);
  },
);
