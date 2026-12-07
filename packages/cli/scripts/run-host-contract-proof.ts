import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import nodePath from 'node:path';

import hostReleases from '../src/lifecycle/host-releases.json' with { type: 'json' };
import {
  claudeCases,
  codexCases,
  cursorCliCases,
  cursorIdeCases,
  headlessFeatureCases,
  openCodeV2Cases,
  portableCases,
} from '../tests/fixtures/host-contract/native-contract-cases.js';
import type { CodexGuardFixture } from '../tests/helpers/codex-native-continuation.js';
import {
  requireWorkflowBindings,
  workflowHookInventory,
} from '../tests/helpers/codex-reviewed-workflow.js';
import { runCodexInvocation } from './check-codex-internal-workflows.js';
import {
  assertCursorCliAuthorityInventory,
  collectCursorCliAuthority,
} from './lib/cursor-cli-authority-proof.js';
import {
  assertHeadlessContinuation,
  runArchitectureReceiptControls,
} from './lib/headless-completion-controls.js';
import {
  gradeOpenCodePopulation,
  openCodePopulation,
  type OpenCodeResult,
} from './lib/opencode-population.js';
import { propagationLanes } from './lib/resource-propagation.js';

interface CompletedNativeCases {
  directory: string;
  ids: string[];
  cursorAuthority?: string[];
  reports: Record<string, string>;
}

function reportDigest(report: string): string {
  return createHash('sha256').update(readFileSync(report)).digest('hex');
}

interface StepResult {
  name?: string;
  hidden?: boolean;
  result: { status: string; error_message?: string };
}

interface FeatureResult {
  uri: string;
  elements: { name: string; line: number; steps: StepResult[] }[];
}

function nativeTargetVersion(agent: string, runtime: string): string {
  const target = Object.values(hostReleases).find(
    row =>
      row.agent === agent &&
      row.runtimes.includes(runtime) &&
      (row.delivery_variants ?? ['native']).includes('native'),
  );
  assert.ok(target);
  return target.version;
}

function assertActualRow(
  repoRoot: string,
  line: number,
  host: 'Cursor' | 'Codex' | 'OpenCode V2' | 'Claude Code',
  runtime = 'IDE',
  expectedVersion?: string,
): void {
  const source = readFileSync(
    nodePath.join(repoRoot, 'features/consistent-host-contract.feature'),
    'utf8',
  ).split('\n');
  const row = source[line - 1];
  assert.ok(row);
  const cells = row
    .split('|')
    .slice(1, -1)
    .map(cell => cell.trim());
  assert.equal(cells[0], host);
  let agent = host.toLowerCase();
  if (host === 'Claude Code') agent = 'claude';
  else if (host === 'OpenCode V2') agent = 'opencode';
  const version = expectedVersion ?? nativeTargetVersion(agent, runtime);
  assert.equal(cells[1] ?? version, version);
  if (cells.length > 2) assert.equal(cells[2], runtime);
}

function isIntendedFailure(
  exitStatus: number | null,
  statuses: string[],
  scenario: FeatureResult['elements'][number],
  expectedFailure: string,
): boolean {
  return (
    exitStatus !== 0 &&
    statuses.slice(0, -1).every(status => status === 'passed') &&
    statuses.at(-1) === 'failed' &&
    scenario.steps.at(-1)?.result.error_message?.includes(expectedFailure) === true
  );
}

function expectedNativeFailures(required: { id: string; expectedFailure?: string }): string[] {
  const failures = required.expectedFailure ? [required.expectedFailure] : [];
  if (required.id.endsWith('-denied-write')) failures.push('DENIED_SIDE_EFFECT_OBSERVED');
  if (required.id.endsWith('-allowed-write')) failures.push('ALLOWED_SIDE_EFFECT_MISSING');
  if (required.id.endsWith('-catalogue-helper')) failures.push('NATIVE_HELPER_ORIGIN_MISMATCH');
  if (required.id.endsWith('-bounded-continuation')) failures.push('CONTINUATION_BOUND_EXCEEDED');
  if (required.id.endsWith('-portable-components')) failures.push('PORTABLE_COMPONENTS_NOT_LOADED');
  return failures;
}

export function nativeResult(
  repoRoot: string,
  report: string,
  scenarios: FeatureResult['elements'],
  status: number | null,
  population: {
    cases: ReturnType<typeof cursorCliCases>;
    runtime: string;
    host: 'Cursor' | 'Codex' | 'OpenCode V2' | 'Claude Code';
    completed?: CompletedNativeCases;
  },
): number {
  const { cases, runtime, host, completed } = population;
  assert.equal(scenarios.length, cases.length, `Expected every contracted ${runtime} scenario`);
  const intendedFailures: string[] = [];
  let unavailable = false;
  for (const [index, scenario] of scenarios.entries()) {
    const required = cases[index];
    assert.ok(required);
    assert.equal(scenario.name, required.scenario);
    assert.equal(scenario.line, required.line);
    assert.equal(scenario.steps.length, required.stepCount);
    assertActualRow(repoRoot, scenario.line, host, required.runtime, required.version);
    const statuses = scenario.steps.map(step => step.result.status);
    console.log(`${host} ${runtime} ${scenario.name}: ${statuses.join(', ')}; report: ${report}`);
    const failures = expectedNativeFailures(required);
    const observed = failures.find(code => isIntendedFailure(status, statuses, scenario, code));
    if (observed) intendedFailures.push(observed);
    else if (statuses.some(value => value !== 'passed')) unavailable = true;
  }
  if (unavailable) {
    console.error(
      `HOST_CONTRACT_PROOF_UNAVAILABLE: ${runtime} setup/action did not reach its assertion`,
    );
    return 3;
  }
  if (intendedFailures.length > 0) {
    console.error(`${intendedFailures.join(', ')}: observed real ${runtime} contract failure`);
    return 2;
  }
  if (status !== 0) {
    console.error(
      `HOST_CONTRACT_PROOF_UNAVAILABLE: ${runtime} runner failed outside scenario steps`,
    );
    return 3;
  }
  writeFileSync(
    nodePath.join(nodePath.dirname(report), 'completed-cases.json'),
    JSON.stringify(
      {
        purpose: 'diagnostic-only',
        scope: 'feature-rows-only',
        admission_eligible: false,
        case_ids: cases.map(row => row.id),
        report,
      },
      undefined,
      2,
    ),
  );
  if (completed) {
    completed.ids.push(...cases.map(row => row.id));
    const name = `${nodePath.basename(nodePath.dirname(report))}-cucumber.json`;
    const bytes = readFileSync(report);
    writeFileSync(nodePath.join(completed.directory, name), bytes, { flag: 'wx' });
    completed.reports[name] = createHash('sha256').update(bytes).digest('hex');
  }
  console.log(`${host} ${runtime} feature cases passed: ${cases.map(row => row.id).join(', ')}`);
  return 0;
}

const nativeGroups = {
  'native-cursor-cli': { cases: cursorCliCases, runtime: 'CLI', host: 'Cursor' },
  'native-cursor': { cases: cursorIdeCases, runtime: 'IDE', host: 'Cursor' },
  'native-codex': { cases: codexCases, runtime: 'CLI', host: 'Codex' },
  'native-claude': { cases: claudeCases, runtime: 'CLI', host: 'Claude Code' },
} as const;

function nativeProofTimeout(proof: string | undefined): number {
  if (
    [
      'native-cursor',
      'native-cursor-cli',
      'native-codex',
      'native-opencode',
      'native-claude',
    ].includes(proof ?? '')
  )
    return 1_800_000;
  if (proof === 'native-cursor-continuation') return 1_020_000;
  return 540_000;
}

const nativeCases = {
  'native-cursor-continuation': {
    title: 'A supported completion guard actually continues the conversation',
    failure: 'HOST_CONTINUATION_MISSING',
    steps: 4,
  },
  'native-codex-continuation': {
    title: 'A supported completion guard actually continues the conversation',
    failure: 'HOST_CONTINUATION_MISSING',
    steps: 4,
  },
};

function assertNativeRow(repoRoot: string, line: number, proof: string): void {
  if (proof === 'native-codex-continuation') {
    assertActualRow(repoRoot, line, 'Codex', 'CLI', nativeTargetVersion('codex', 'CLI'));
    return;
  }
  if (proof !== 'native-cursor-continuation') {
    assertActualRow(repoRoot, line, proof === 'native-cursor' ? 'Cursor' : 'Codex');
    return;
  }
  const cells = readFileSync(
    nodePath.join(repoRoot, 'features/consistent-host-contract.feature'),
    'utf8',
  )
    .split('\n')
    [line - 1]?.split('|')
    .map(cell => cell.trim());
  assert.deepEqual(cells, ['', 'Cursor', nativeTargetVersion('cursor', 'IDE'), '']);
}

function readNativeScenarios(repoRoot: string, report: string): FeatureResult['elements'] {
  const features = JSON.parse(readFileSync(report, 'utf8')) as FeatureResult[];
  assert.equal(features.length, 1);
  const [feature] = features;
  assert.ok(feature);
  assert.equal(
    nodePath.resolve(repoRoot, feature.uri),
    nodePath.join(repoRoot, 'features/consistent-host-contract.feature'),
  );
  return feature.elements;
}

function parseNativeProof(args: readonly string[]): string {
  const proof = args[1];
  assert.ok(
    proof &&
      [
        'native-cursor',
        'native-codex',
        'native-claude',
        'native-cursor-cli',
        'native-cursor-continuation',
        'native-codex-continuation',
        'native-opencode',
      ].includes(proof),
  );
  assert.deepEqual(args, ['--proof', proof, '--require-targets']);
  return proof;
}

/** Required pilot: preserve the actual Cucumber failure, never equate setup with RED. */
function runNativeProof(args: readonly string[], completed?: CompletedNativeCases): number {
  const proof = parseNativeProof(args);
  const repoRoot = nodePath.resolve(import.meta.dirname, '../../..');
  const reportDirectory = mkdtempSync(nodePath.join(tmpdir(), 'safeword-host-contract-proof-'));
  const report = nodePath.join(reportDirectory, 'cucumber.json');
  const result = spawnSync(
    nodePath.join(repoRoot, 'scripts/dev'),
    [
      'node',
      '--import',
      'tsx',
      'node_modules/@cucumber/cucumber/bin/cucumber.js',
      '--config',
      `packages/cli/tests/fixtures/host-contract/cucumber.${proof}.mjs`,
      '--format',
      'progress',
      '--format',
      `json:${report}`,
    ],
    { cwd: repoRoot, stdio: 'inherit', timeout: nativeProofTimeout(proof) },
  );
  if (result.error) {
    console.error(`HOST_CONTRACT_PROOF_UNAVAILABLE: ${result.error.message}`);
    return 3;
  }
  const scenarios = readNativeScenarios(repoRoot, report).toSorted(
    (left, right) => left.line - right.line,
  );
  const group = nativeGroups[proof as keyof typeof nativeGroups];
  if (group) {
    const featureStatus = nativeResult(repoRoot, report, scenarios, result.status, {
      cases: group.cases(),
      runtime: group.runtime,
      host: group.host,
      completed,
    });
    if (featureStatus !== 0 || proof !== 'native-cursor-cli') return featureStatus;
    return runCursorAuthority(reportDirectory, completed);
  }
  return standaloneNativeResult(proof, {
    repoRoot,
    report,
    scenarios,
    status: result.status,
  });
}

function runCursorAuthority(reportDirectory: string, completed?: CompletedNativeCases): number {
  try {
    const directory = completed?.directory ?? reportDirectory;
    const control = collectCursorCliAuthority(directory);
    if (completed) {
      completed.cursorAuthority = control.ids;
      completed.reports[control.file] = control.digest;
    }
    console.log(`Cursor CLI authority cases passed: ${nodePath.join(directory, control.file)}`);
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(message);
    return /NATIVE_GUARD_DISPATCH_MISSING|ALLOWED_SIDE_EFFECT_MISSING|CURSOR_CLI_ENROLLMENT_LEAK/u.test(
      message,
    )
      ? 2
      : 3;
  }
}

function standaloneNativeResult(
  proof: string,
  observation: {
    repoRoot: string;
    report: string;
    scenarios: FeatureResult['elements'];
    status: number | null;
  },
): number {
  const { repoRoot, report, scenarios, status } = observation;
  const selected = nativeCases[proof as keyof typeof nativeCases];
  assert.ok(selected);
  assert.equal(scenarios.length, 1, 'Expected exactly the selected native example row');
  const [scenario] = scenarios;
  assert.ok(scenario);
  assert.equal(scenario.name, selected.title);
  assert.equal(scenario.steps.length, selected.steps);
  assertNativeRow(repoRoot, scenario.line, proof);
  const statuses = scenario.steps.map(step => step.result.status);
  console.log(`Native ${proof} catalogue statuses: ${statuses.join(', ')}; report: ${report}`);
  const failures = [selected.failure];
  if (proof === 'native-codex-continuation') failures.push('CONTINUATION_BOUND_EXCEEDED');
  const intendedFailure = failures.find(failure =>
    isIntendedFailure(status, statuses, scenario, failure),
  );
  if (intendedFailure) {
    console.error(`${intendedFailure}: observed native contract failure`);
    return 2;
  }
  if (status !== 0 || statuses.some(stepStatus => stepStatus !== 'passed')) {
    console.error('HOST_CONTRACT_PROOF_UNAVAILABLE: scenario did not reach the intended failure');
    return 3;
  }
  // The catalogue is one obligation. Guard, continuation and identity cases must
  // join this group before it can admit a native package or report conformance.
  console.error(`HOST_CONTRACT_PROOF_INCOMPLETE: remaining ${proof} obligations are unwired`);
  return 3;
}

function runOpenCodeProof(completed?: CompletedNativeCases, directory?: string): number {
  const result = spawnSync(
    process.execPath,
    [
      nodePath.join(import.meta.dirname, 'lib/opencode-population-run.ts'),
      ...(directory ? [directory] : []),
    ],
    {
      cwd: nodePath.resolve(import.meta.dirname, '../../..'),
      stdio: 'inherit',
      timeout: nativeProofTimeout('native-opencode'),
    },
  );
  const exit = result.error || result.signal ? 3 : (result.status ?? 3);
  if (exit !== 0 || !directory || !completed) return exit;
  const report = JSON.parse(
    readFileSync(nodePath.join(directory, 'opencode-cases.json'), 'utf8'),
  ) as {
    exit: number;
    results: OpenCodeResult[];
    candidate_payload_sha256: string;
  };
  assert.equal(report.exit, 0);
  assert.match(report.candidate_payload_sha256, /^[a-f0-9]{64}$/u);
  const grade = gradeOpenCodePopulation(openCodePopulation(), report.results);
  if (grade !== 0) return grade;
  completed.ids.push(...report.results.map(row => row.id));
  return 0;
}

function runCodexInternalWorkflows(): number {
  assert.deepEqual(process.argv.slice(2), [
    '--proof',
    'native-codex-internal-workflows',
    '--require-targets',
  ]);
  const result = spawnSync(
    process.execPath,
    [nodePath.join(import.meta.dirname, 'check-codex-internal-workflows.ts'), '--require-targets'],
    {
      cwd: nodePath.resolve(import.meta.dirname, '../../..'),
      stdio: 'inherit',
      timeout: 1_240_000,
    },
  );
  return result.error || result.signal ? 3 : (result.status ?? 3);
}

function runCoexistenceProof(): number {
  const result = spawnSync(
    process.execPath,
    [nodePath.join(import.meta.dirname, 'probe-opencode-coexistence.ts')],
    {
      stdio: 'inherit',
      timeout: nativeProofTimeout('native-opencode'),
    },
  );
  return result.status === 0 || result.status === 2 ? result.status : 3;
}

function runLifecycleProof(args: readonly string[]): number {
  const componentOnly = args.length > 3;
  assert.deepEqual(args, [
    '--proof',
    'lifecycle',
    '--require-targets',
    ...(componentOnly ? ['--component', 'feature-examples'] : []),
  ]);
  const directory = mkdtempSync(nodePath.join(tmpdir(), 'safeword-headless-lifecycle-'));
  const report = nodePath.join(directory, 'cucumber.json');
  console.log(`Lifecycle feature report: ${report}`);
  runHeadlessExamples(nodePath.resolve(import.meta.dirname, '../../..'), report, 'lifecycle');
  return componentOnly ? 0 : runCoexistenceProof();
}

function runProof(): number {
  try {
    if (process.argv[3] === 'lifecycle') return runLifecycleProof(process.argv.slice(2));
    if (process.argv[3] === 'portable-components') {
      assert.deepEqual(process.argv.slice(2), [
        '--proof',
        'portable-components',
        '--require-targets',
      ]);
      return runPortableProof();
    }
    if (
      ['propagation', 'headless-propagation', 'headless-qualification'].includes(
        String(process.argv[3]),
      )
    )
      return runPropagationComponent();
    if (process.argv[3] === 'native-opencode') {
      assert.deepEqual(process.argv.slice(2), ['--proof', 'native-opencode', '--require-targets']);
      return runOpenCodeProof();
    }
    if (process.argv[3] === 'coexistence') {
      assert.deepEqual(process.argv.slice(2), ['--proof', 'coexistence', '--require-targets']);
      return runCoexistenceProof();
    }
    if (process.argv[3] === 'native-codex-internal-workflows') return runCodexInternalWorkflows();
    return runNativeProof(process.argv.slice(2));
  } catch (error) {
    console.error(
      `HOST_CONTRACT_PROOF_UNAVAILABLE: ${error instanceof Error ? error.message : String(error)}`,
    );
    return 3;
  }
}

function runPortableProof(): number {
  const cases = portableCases().toSorted((a, b) => a.id.localeCompare(b.id));
  console.log(`PORTABLE_REQUIRED_CASES: ${JSON.stringify(cases.map(row => row.id))}`);
  for (const key of [
    'SAFEWORD_CODEX_TEST_CONFIG',
    'SAFEWORD_CURSOR_CLI',
    'SAFEWORD_CURSOR_TEST_CONFIG',
  ])
    assert.ok(process.env[key], `HOST_CONTRACT_PROOF_UNAVAILABLE: ${key} required`);
  const repoRoot = nodePath.resolve(import.meta.dirname, '../../..');
  const outcomes = new Set(
    cases.map(row => {
      const directory = mkdtempSync(nodePath.join(tmpdir(), 'safeword-portable-proof-'));
      const report = nodePath.join(directory, 'cucumber.json');
      const result = spawnSync(
        nodePath.join(repoRoot, 'scripts/dev'),
        [
          'node',
          '--import',
          'tsx',
          'node_modules/@cucumber/cucumber/bin/cucumber.js',
          '--config',
          'packages/cli/tests/fixtures/host-contract/cucumber.portable-components.mjs',
          '--profile',
          row.id,
          '--format',
          'progress',
          '--format',
          `json:${report}`,
        ],
        { cwd: repoRoot, stdio: 'inherit', timeout: nativeProofTimeout('native-cursor') },
      );
      if (result.error || result.signal) return 3;
      return nativeResult(repoRoot, report, readNativeScenarios(repoRoot, report), result.status, {
        cases: [row],
        host: row.host,
        runtime: row.runtime,
      });
    }),
  );
  if (outcomes.has(3)) return 3;
  return outcomes.has(2) ? 2 : 0;
}

export function assertHeadlessPropagationReport(path: string): void {
  const result = JSON.parse(readFileSync(path, 'utf8')) as {
    exit: number;
    scope: string;
    admission_eligible: boolean;
    required: { id: string }[];
    baseline: { lane: string; installation: string }[];
    settings: { lane: string; installation: string }[];
    continuation: { installation: string; raw: string };
    claudeContinuation: { installation: string; raw: string };
  };
  assert.equal(result.exit, 0);
  assert.equal(result.scope, 'native-policy-resource-propagation-only');
  assert.equal(result.admission_eligible, false);
  const lanes = propagationLanes({ headless: true })
    .map(lane => lane.id)
    .toSorted((left, right) => left.localeCompare(right));
  assert.deepEqual(
    result.required.map(lane => lane.id).toSorted((left, right) => left.localeCompare(right)),
    lanes,
  );
  assert.deepEqual(
    result.baseline.map(row => row.lane).toSorted((left, right) => left.localeCompare(right)),
    lanes,
  );
  assert.deepEqual(
    result.settings.map(row => row.lane).toSorted((left, right) => left.localeCompare(right)),
    lanes,
  );
  const installations = new Map(result.baseline.map(row => [row.lane, row.installation]));
  for (const row of result.settings) assert.equal(row.installation, installations.get(row.lane));
  for (const [agent, continuation] of [
    ['codex', result.continuation],
    ['claude', result.claudeContinuation],
  ] as const) {
    const lane = lanes.find(id => id.startsWith(`${agent}@`));
    assert.ok(lane);
    assert.ok(continuation?.installation);
    assert.equal(continuation.installation, installations.get(lane));
    assertHeadlessContinuation(agent, continuation.raw);
  }
}

type ExampleGroup =
  'lifecycle' | 'source-coverage' | 'admission' | 'native-evidence' | 'protection-status';

function runHeadlessExamples(repoRoot: string, report: string, group: ExampleGroup) {
  const run = spawnSync(
    nodePath.join(repoRoot, 'scripts/dev'),
    [
      'node',
      '--import',
      'tsx',
      'node_modules/@cucumber/cucumber/bin/cucumber.js',
      '--config',
      `packages/cli/tests/fixtures/host-contract/cucumber.${group}.mjs`,
      ...(group === 'native-evidence'
        ? ['--world-parameters', JSON.stringify({ directory: nodePath.dirname(report) })]
        : []),
      '--format',
      'summary',
      '--format',
      `json:${report}`,
    ],
    { cwd: repoRoot, stdio: 'inherit', timeout: nativeProofTimeout('native-codex') },
  );
  assert.equal(run.status, 0, `${group} execution incomplete: ${report}`);
  return assertFeatureExamples(readNativeScenarios(repoRoot, report), group);
}

const byLine = (left: { line: number }, right: { line: number }) => left.line - right.line;

export function assertFeatureExamples(actual: FeatureResult['elements'], group: ExampleGroup) {
  const expected = headlessFeatureCases().filter(row =>
    group === 'lifecycle'
      ? row.tags.includes('@consistent-host-contract.TBU2.R2')
      : row.tags.includes(`@headless-${group}`),
  );
  assert.ok(expected.length, `No ${group} cases in the headless contract`);
  for (const row of actual) {
    assert.ok(
      row.steps.every(step => step.result.status === 'passed'),
      `${group} case failed: ${row.line}`,
    );
  }
  assert.deepEqual(
    actual
      .map(row => ({
        line: row.line,
        name: row.name,
        steps: row.steps.filter(step => !step.hidden).map(step => step.name),
      }))
      .toSorted(byLine),
    expected
      .map(row => ({
        line: row.line,
        name: row.name,
        steps: row.steps,
      }))
      .toSorted(byLine),
    `${group} report differs from the contracted feature examples`,
  );
  return actual.map(row => row.line);
}

const ascending = (a: number, b: number) => a - b;

/** Every compiled non-desktop example stays in scope unless ownership explicitly moved. */
export function assertHeadlessFeatureCoverage(observed: number[]) {
  const examples = headlessFeatureCases().filter(
    row => !row.tags.includes('@cursor-ide-qualification'),
  );
  const supporting = examples.filter(row => row.tags.includes('@headless-cursor-cli-support'));
  assert.equal(supporting.length, 1, 'Missing mixed Cursor qualification example');
  const expected = examples.filter(row => !supporting.includes(row)).map(row => row.line);
  const executed = observed.toSorted(ascending);
  assert.deepEqual(executed, expected.toSorted(ascending), 'Incomplete headless feature coverage');
  const [partial] = supporting;
  assert.ok(partial);
  return { executed, supportingCursorCliExample: partial.line };
}

function runHeadlessQualification(): number {
  assert.deepEqual(process.argv.slice(2), [
    '--proof',
    'headless-qualification',
    '--require-targets',
  ]);
  const repoRoot = nodePath.resolve(import.meta.dirname, '../../..');
  const git = (args: string[]) =>
    execFileSync('git', args, { cwd: repoRoot, encoding: 'utf8' }).trim();
  const sourceHead = git(['rev-parse', 'HEAD']);
  const trackedChanges = () => git(['status', '--porcelain', '--untracked-files=no']);
  assert.equal(trackedChanges(), '', 'Qualification started with uncommitted tracked changes');
  const directory = mkdtempSync(nodePath.join(tmpdir(), 'safeword-headless-qualification-'));
  const propagation = runPropagation('headless-qualification', false, directory);
  if (propagation !== 0) return propagation;
  assertHeadlessPropagationReport(nodePath.join(directory, 'resource-results.json'));
  const completed: CompletedNativeCases = { directory, ids: [], reports: {} };
  // Both CLI groups with portable cases run those rows through their native configuration.
  for (const proof of ['native-claude', 'native-cursor-cli', 'native-codex']) {
    const native = runNativeProof(['--proof', proof, '--require-targets'], completed);
    if (native !== 0) return native;
  }
  assertCursorCliAuthorityInventory(completed.cursorAuthority ?? []);
  const expected = [...claudeCases(), ...cursorCliCases(), ...codexCases()].map(row => row.id);
  assert.equal(new Set(expected).size, expected.length, 'Duplicate required Cucumber case');
  assert.deepEqual(
    completed.ids.toSorted((left, right) => left.localeCompare(right)),
    expected.toSorted((left, right) => left.localeCompare(right)),
    'Incomplete Cucumber case set',
  );
  console.log(
    `HEADLESS_CUCUMBER_CASES_COMPLETED ${JSON.stringify(completed.ids.toSorted((left, right) => left.localeCompare(right)))}`,
  );
  const opencode = runOpenCodeProof(completed, directory);
  if (opencode !== 0) return opencode;
  const featureCases = [...expected, ...openCodePopulation().map(row => row.id)];
  assert.equal(new Set(featureCases).size, featureCases.length, 'Duplicate required feature case');
  assert.deepEqual(
    completed.ids.toSorted((left, right) => left.localeCompare(right)),
    featureCases.toSorted((left, right) => left.localeCompare(right)),
    'Incomplete native feature cases',
  );
  console.log(
    `HEADLESS_NATIVE_FEATURE_CASES_COMPLETED ${JSON.stringify(completed.ids.toSorted((left, right) => left.localeCompare(right)))}`,
  );
  const inputs = JSON.parse(readFileSync(nodePath.join(directory, 'inputs.json'), 'utf8')) as {
    source_head: string;
  };
  assert.equal(git(['rev-parse', 'HEAD']), sourceHead, 'Qualification source revision changed');
  assert.equal(trackedChanges(), '', 'Qualification ended with uncommitted tracked changes');
  assert.equal(inputs.source_head, sourceHead, 'Propagation used a different source revision');
  const nativeEvidenceReport = 'native-evidence-cucumber.json';
  const nativeEvidenceLines = runHeadlessExamples(
    repoRoot,
    nodePath.join(directory, nativeEvidenceReport),
    'native-evidence',
  );
  const lifecycleReport = 'lifecycle-cucumber.json';
  const lifecycleLines = runHeadlessExamples(
    repoRoot,
    nodePath.join(directory, lifecycleReport),
    'lifecycle',
  );
  const coverageReport = 'source-coverage-cucumber.json';
  const coverageLines = runHeadlessExamples(
    repoRoot,
    nodePath.join(directory, coverageReport),
    'source-coverage',
  );
  const protectionReport = 'protection-status-cucumber.json';
  const protectionLines = runHeadlessExamples(
    repoRoot,
    nodePath.join(directory, protectionReport),
    'protection-status',
  );
  const admissionReport = 'admission-cucumber.json';
  const admissionLines = runHeadlessExamples(
    repoRoot,
    nodePath.join(directory, admissionReport),
    'admission',
  );
  assert.equal(git(['rev-parse', 'HEAD']), sourceHead, 'Qualification source revision changed');
  assert.equal(trackedChanges(), '', 'Lifecycle controls changed tracked source');
  const receiptReport = 'architecture-receipt-controls.json';
  runArchitectureReceiptControls(repoRoot, nodePath.join(directory, receiptReport));
  assert.equal(git(['rev-parse', 'HEAD']), sourceHead, 'Qualification source revision changed');
  assert.equal(trackedChanges(), '', 'Architecture receipt controls changed tracked source');
  const reports = [
    nativeEvidenceReport,
    lifecycleReport,
    coverageReport,
    admissionReport,
    protectionReport,
    'inputs.json',
    'resource-results.json',
    'opencode-cases.json',
    receiptReport,
  ];
  // Read native trust from the original installation, independently of the disposable behavior run.
  const originalFixture = JSON.parse(
    readFileSync(process.env.SAFEWORD_CODEX_TEST_CONFIG ?? '', 'utf8'),
  ) as CodexGuardFixture;
  requireWorkflowBindings(
    workflowHookInventory(originalFixture, directory, 'normal-codex'),
    originalFixture.installedPath,
    true,
  );
  reports.push('normal-codex-inventory.json');
  const invocationDirectory = mkdtempSync(nodePath.join(directory, 'codex-invocation-'));
  const invocation = runCodexInvocation(['--require-targets'], invocationDirectory);
  if (invocation !== 0) return invocation;
  const invocationReport = nodePath.join(invocationDirectory, 'cucumber.json');
  const invocationResult = nodePath.join(invocationDirectory, 'result.json');
  const invocationSummary = JSON.parse(readFileSync(invocationResult, 'utf8'));
  assert.equal(invocationSummary.complete_group, true);
  assert.equal(invocationSummary.verified_version, hostReleases.codex.version);
  const invocationMode = invocationSummary.mode ?? 'normal-trust';
  assert.ok(
    ['isolated-behavior', 'normal-trust', 'normal-trust-invalidation'].includes(invocationMode),
  );
  assert.equal(
    invocationSummary.persisted_hook_trust_bypassed ?? false,
    invocationMode === 'isolated-behavior',
  );
  const nativeLines = [
    ...claudeCases(),
    ...cursorCliCases(),
    ...codexCases(),
    ...openCodeV2Cases(),
  ].map(row => {
    assert.ok(completed.ids.includes(row.id), row.id);
    return row.line;
  });
  const coverage = assertHeadlessFeatureCoverage([
    ...nativeEvidenceLines,
    ...lifecycleLines,
    ...coverageLines,
    ...admissionLines,
    ...protectionLines,
    ...nativeLines,
    ...readNativeScenarios(repoRoot, invocationReport).map(row => row.line),
  ]);
  reports.push(
    nodePath.relative(directory, invocationReport),
    nodePath.relative(directory, invocationResult),
  );
  assert.equal(git(['rev-parse', 'HEAD']), sourceHead, 'Qualification source revision changed');
  assert.equal(trackedChanges(), '', 'Qualification ended with uncommitted tracked changes');
  const reportDigests = Object.fromEntries(
    reports.map(report => [report, reportDigest(nodePath.join(directory, report))]),
  );
  const summary = nodePath.join(directory, 'qualification-components.json');
  writeFileSync(
    summary,
    JSON.stringify(
      {
        source_head: sourceHead,
        purpose: 'headless-feature-verification',
        normal_trust_invalidation: 'separate closeout proof',
        feature_coverage: coverage,
        codex_invocation_case_ids: invocationSummary.case_ids,
        codex_invocation_mode: invocationMode,
        admission_eligible: false,
        cursor_cli_authority_controls: completed.cursorAuthority,
        case_ids: completed.ids.toSorted((left, right) => left.localeCompare(right)),
        native_evidence_example_lines: nativeEvidenceLines,
        lifecycle_example_lines: lifecycleLines,
        protection_status_example_lines: protectionLines,
        admission_example_lines: admissionLines,
        source_coverage_example_lines: coverageLines,
        controls: {
          continuation_limits: ['claude', 'codex'],
          architecture_receipts: 'reduced-current-approved-stale-and-unapproved-refused',
        },
        report_sha256: { ...reportDigests, ...completed.reports },
      },
      undefined,
      2,
    ),
  );
  console.log(`HEADLESS_QUALIFICATION_COMPONENTS ${summary}`);
  return 0;
}

export function runPropagationComponent(): number {
  if (process.argv[3] === 'headless-qualification') return runHeadlessQualification();
  if (process.argv[3] === 'headless-propagation') {
    const prepare = process.argv[5] === '--prepare';
    assert.deepEqual(process.argv.slice(2), [
      '--proof',
      'headless-propagation',
      '--require-targets',
      ...(prepare ? ['--prepare'] : []),
    ]);
    return runPropagation('headless', prepare);
  }
  if (process.argv.length === 5) {
    console.error(
      'HOST_CONTRACT_PROOF_UNAVAILABLE: propagation policy/options native probes remain unwired; resource component alone cannot complete task6',
    );
    return 3;
  }
  const component = process.argv[6];
  assert.ok(component === 'resources' || component === 'policy-resources');
  assert.deepEqual(process.argv.slice(2), [
    '--proof',
    'propagation',
    '--require-targets',
    '--component',
    component,
  ]);
  return runPropagation(component);
}

function runPropagation(
  component: 'resources' | 'policy-resources' | 'headless' | 'headless-qualification',
  prepare = false,
  reportDirectory?: string,
): number {
  const timeout =
    component === 'headless-qualification' ? 45 * 60_000 : nativeProofTimeout('native-cursor');
  const result = spawnSync(
    process.execPath,
    [
      nodePath.join(import.meta.dirname, 'lib/resource-propagation-run.ts'),
      component,
      ...(prepare ? ['--prepare'] : []),
      ...(reportDirectory ? [reportDirectory] : []),
    ],
    {
      cwd: nodePath.resolve(import.meta.dirname, '..'),
      stdio: 'inherit',
      timeout,
      env: {
        ...process.env,
        SAFEWORD_PROPAGATION_DEADLINE: String(Date.now() + timeout),
      },
    },
  );
  if (result.error || result.signal) return 3;
  return result.status === 0 || result.status === 2 ? result.status : 3;
}

if (import.meta.main) process.exitCode = runProof();
