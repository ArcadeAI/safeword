import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import releases from '../src/lifecycle/host-releases.json' with { type: 'json' };
import {
  openCodeV2EnrollmentPath,
  openCodeV2PayloadDigest,
} from '../src/opencode/v2-enrollment.js';
import { OPENCODE_V2_PLUGIN_LAYOUT as layout } from '../src/schema.js';
import { openCodeModelFixture, runOpenCodeTurn } from '../tests/helpers/opencode-native-driver.js';
import { gradeOpenCodePopulation, openCodePopulation } from './lib/opencode-population.js';

const archive = process.env.SAFEWORD_OPENCODE_RELEASE_ARCHIVE;
const fixturePath = process.env.SAFEWORD_OPENCODE_TEST_CONFIG;
assert.ok(archive && fixturePath, 'Supply the release archive and native OpenCode fixture');
const fixture = JSON.parse(readFileSync(fixturePath, 'utf8'));
const prefix = path.join(tmpdir(), 'safeword-packed-opencode-');
const root = realpathSync(mkdtempSync(prefix));
console.log('Packed OpenCode verification directory:', root);
execFileSync('tar', ['-xzf', realpathSync(archive), '-C', root]);
// Resolve installed CLI dependencies outside the extracted package.
symlinkSync(
  realpathSync(path.resolve(import.meta.dirname, '../node_modules')),
  path.join(root, 'node_modules'),
);
const distribution = path.join(root, 'package/dist');
const payload = path.join(distribution, layout.directory);
const digest = openCodeV2PayloadDigest(payload);
assert.equal(
  digest,
  openCodeV2PayloadDigest(fixture.v2CandidatePackage),
  'Packed and native candidate payloads differ',
);

const project = path.join(root, 'project');
const profile = path.join(root, 'profile');
const home = path.join(root, 'home');
for (const directory of [project, profile, home]) mkdirSync(directory);
const environment = {
  HOME: home,
  PWD: project,
  INIT_CWD: project,
  PATH: [path.dirname(fixture.v2Binary), process.env.PATH].join(path.delimiter),
  OPENCODE_CONFIG_DIR: profile,
  OPENCODE_DISABLE_AUTOUPDATE: 'true',
  XDG_CONFIG_HOME: path.join(home, 'config'),
  XDG_STATE_HOME: path.join(home, 'state'),
  XDG_DATA_HOME: path.join(home, 'data'),
  XDG_CACHE_HOME: path.join(home, 'cache'),
};
const config = path.join(profile, 'opencode.jsonc');
const unrelated = path.join(root, 'user-plugin');
mkdirSync(unrelated);
const entry = path.join(unrelated, 'index.ts');
const userCode =
  'import {Plugin} from "@opencode/plugin"; export default Plugin.define({id:"user-example",async setup(){}});\n';
writeFileSync(entry, userCode);
const settings = { model: 'fixture/model', plugins: [unrelated] };
writeFileSync(config, JSON.stringify(settings));

function cli(command: string, ...args: string[]) {
  const result = spawnSync(
    process.execPath,
    [
      path.join(distribution, 'cli.js'),
      command,
      '--cwd',
      project,
      '--agents=opencode',
      '--json',
      ...args,
    ],
    {
      env: environment,
      cwd: project,
      encoding: 'utf8',
      timeout: 120_000,
      maxBuffer: 8 * 1024 * 1024,
    },
  );
  assert.ifError(result.error);
  assert.ok(result.status === 0 || result.status === 2, result.stderr);
  const response = JSON.parse(result.stdout);
  assert.equal(response.ok, true, JSON.stringify(response.errors));
  return response;
}

function status() {
  return cli('status').data.surfaces.find(
    (surface: { name: string }) => surface.name === 'opencode',
  ).data;
}
function install() {
  const result = cli('install', '--offline', '--no-modify', '--no-input');
  assert.equal(result.state, 'changed', JSON.stringify(result.findings));
  const receipt = JSON.parse(readFileSync(enrollment, 'utf8'));
  assert.equal(receipt.package_directory, payload);
  assert.equal(receipt.project_directory, project);
  assert.equal(receipt.profile_directory, profile);
}
const enrollment = openCodeV2EnrollmentPath(profile, project, layout);
install();
rmSync(enrollment);
install();
assert.equal(status().installed, true);
assert.equal(status().activated, false);

const model = await openCodeModelFixture('printf packed-activation', root);
try {
  writeFileSync(
    path.join(project, 'opencode.json'),
    JSON.stringify({
      model: 'fixture/model',
      enabled_providers: ['fixture'],
      provider: {
        fixture: {
          id: 'fixture',
          name: 'Fixture',
          env: [],
          npm: '@ai-sdk/openai-compatible',
          options: { apiKey: 'test', baseURL: model.url },
          models: {
            model: {
              id: 'fixture-model',
              name: 'Fixture Model',
              tool_call: true,
              limit: { context: 100_000, output: 10_000 },
            },
          },
        },
      },
    }),
  );
  for (const runtime of ['CLI', 'TUI'] as const) {
    const observed = await runOpenCodeTurn({
      binary: fixture.v2Binary,
      version: releases.opencode.version,
      runtime,
      project,
      environment,
      directory: root,
      finish: model.finish,
    });
    assert.equal(observed.code, 0, observed.stderr);
    const result = cli('conformance', `--runtime=${runtime.toLowerCase()}`);
    assert.equal(result.data.conformant, true, result.data.capture.error);
    assert.equal(status().runtime_lanes[runtime].activated, true);
  }
} finally {
  model.close();
}
assert.equal(status().activated, true);
const preview = cli('uninstall', '--offline');
assert.equal(
  cli('uninstall', '--offline', '--yes', '--plan', preview.data.plan.id).state,
  'changed',
);
assert.equal(existsSync(enrollment), false);
assert.deepEqual(JSON.parse(readFileSync(config, 'utf8')), settings);
assert.equal(readFileSync(entry, 'utf8'), userCode);

execFileSync(
  process.execPath,
  [path.join(import.meta.dirname, 'lib/opencode-population-run.ts'), root],
  { stdio: 'inherit' },
);
const report = JSON.parse(readFileSync(path.join(root, 'opencode-cases.json'), 'utf8'));
assert.equal(report.exit, 0);
assert.equal(gradeOpenCodePopulation(openCodePopulation(), report.results), 0);
assert.equal(report.candidate_payload_sha256, digest);
console.log('Packed OpenCode installation verified:', digest);
