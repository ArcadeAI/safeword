import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { Given, Then, When } from '@cucumber/cucumber';

import {
  gradeOpenCodePopulation,
  openCodePopulation,
  type OpenCodeResult,
} from '../packages/cli/scripts/lib/opencode-population.js';
import {
  policyCompletion,
  type PolicyRow,
} from '../packages/cli/scripts/lib/propagation-policy-grade.js';
import { assertHeadlessContinuation } from '../packages/cli/scripts/lib/headless-completion-controls.js';
import { propagationLanes } from '../packages/cli/scripts/lib/resource-propagation.js';
import { assertRequiredRegistrationStatus } from '../packages/cli/tests/helpers/opencode-host-schema-registration.js';
import { assertOptionalRegistrationStatus } from '../packages/cli/tests/helpers/opencode-native-registration.js';
import type { OpenCodeNativeStatus } from '../packages/cli/tests/helpers/opencode-native-write.js';
import { propagationVerificationOwner } from '../packages/cli/tests/helpers/propagation-source.js';

const lanes = propagationLanes({ headless: true });

interface PolicyReport {
  exit: number;
  required: typeof lanes;
  policy: { baseline: PolicyRow[]; changed: PolicyRow[]; repaired: PolicyRow[] };
}

interface Registration {
  status: OpenCodeNativeStatus;
  error?: string;
}

interface EvidenceWorld {
  parameters: { directory: string };
  propagation: PolicyReport;
  marker: string;
  evaluateCompletion(): void;
  boundary?: { permitted: PolicyRow; denied: PolicyRow; lane: (typeof lanes)[number] };
  boundaryGrades?: ReturnType<typeof policyCompletion>[];
  populationExit: number;
  continuations: { agent: 'claude' | 'codex'; raw: string }[];
  mixedGrade: ReturnType<typeof policyCompletion>;
  canonical: { files: Record<string, string> }[];
  registrations: { runtime: 'CLI' | 'TUI'; observation: Registration }[];
  requestStatus(): void;
}

function report<T>(world: EvidenceWorld, file: string): T {
  assert.ok(path.isAbsolute(world.parameters.directory), 'Native qualification directory required');
  return JSON.parse(readFileSync(path.join(world.parameters.directory, file), 'utf8')) as T;
}

function observeRegistrations(
  world: EvidenceWorld,
  kind: 'required-registration' | 'optional-registration',
) {
  const run = report<{
    exit: number;
    results: OpenCodeResult[];
    registrations: Record<string, Registration>;
  }>(world, 'opencode-cases.json');
  const cases = openCodePopulation();
  assert.equal(run.exit, 0);
  assert.equal(gradeOpenCodePopulation(cases, run.results), 0);
  const matching = cases.filter(row => row.kind === kind);
  assert.deepEqual(matching.map(row => row.runtime).sort(), ['CLI', 'TUI']);
  return matching.map(row => {
    const observation = run.registrations[row.id];
    assert.ok(observation?.status, row.id);
    return { runtime: row.runtime, observation };
  });
}

function loadPolicy(world: EvidenceWorld) {
  const inputs = report<{ policy_marker: string; canonical: EvidenceWorld['canonical'] }>(
    world,
    'inputs.json',
  );
  assert.match(inputs.policy_marker, /^VERIFICATION_[a-f0-9-]+$/u);
  world.marker = inputs.policy_marker;
  world.canonical = inputs.canonical;
  world.propagation = report<PolicyReport>(world, 'resource-results.json');
  assert.equal(world.propagation.exit, 0);
  assert.deepEqual(
    policyCompletion(lanes, world.propagation.policy.baseline, false, world.marker),
    { exit: 0, failures: [] },
  );
}

Given(
  'each supported exact-version runtime lane currently accepts a ticket without the newly required verification marker',
  function (this: EvidenceWorld) {
    loadPolicy(this);
  },
);

Given(
  'both CLI and TUI runtime lanes are included for OpenCode V2',
  function (this: EvidenceWorld) {
    assert.deepEqual(
      this.propagation.required
        .filter(row => row.agent === 'opencode')
        .map(row => row.runtime)
        .sort(),
      ['CLI', 'TUI'],
    );
  },
);

Given(
  'the shared verification policy now requires that marker without changes to host policy files',
  function (this: EvidenceWorld) {
    const [baseline, updated] = this.canonical;
    assert.ok(baseline && updated);
    assert.deepEqual(Object.keys(baseline.files).sort(), Object.keys(updated.files).sort());
    assert.deepEqual(
      Object.keys(baseline.files).filter(key => baseline.files[key] !== updated.files[key]),
      [propagationVerificationOwner],
    );
  },
);

When(
  'the normal derivation and conformance entry point runs without a host list',
  function (this: EvidenceWorld) {
    assert.deepEqual(this.propagation.required, lanes);
    const prior = new Map(
      this.propagation.policy.baseline.map(row => [
        row.lane,
        row.observed.observation.installation,
      ]),
    );
    for (const row of this.propagation.policy.changed)
      assert.equal(row.observed.observation.installation, prior.get(row.lane), row.lane);
  },
);

Then(
  'Claude Code, Codex, Cursor, and OpenCode V2 each reject that ticket through the shared verification decision',
  function (this: EvidenceWorld) {
    assert.deepEqual(policyCompletion(lanes, this.propagation.policy.changed, true, this.marker), {
      exit: 0,
      failures: [],
    });
    assert.deepEqual(
      policyCompletion(lanes, this.propagation.policy.repaired, false, this.marker),
      { exit: 0, failures: [] },
    );
  },
);

Given(
  'an installed host rejects a required registration because its payload no longer matches the host schema',
  function (this: EvidenceWorld) {
    this.registrations = observeRegistrations(this, 'required-registration');
    for (const { observation } of this.registrations)
      assert.match(observation.error ?? '', /SchemaError/u);
  },
);

When("Safeword evaluates that integration's protection", function (this: EvidenceWorld) {
  for (const { runtime, observation } of this.registrations)
    assert.ok(observation.status.runtime_lanes?.[runtime]);
});

Then(
  'the affected guarantee is unavailable with the rejected registration identified',
  function (this: EvidenceWorld) {
    for (const { runtime, observation } of this.registrations) {
      assert.ok(observation.error);
      assertRequiredRegistrationStatus(observation.status, runtime, observation.error);
    }
  },
);

Given(
  'one optional skill registration fails while required guard registration and proof succeed',
  function (this: EvidenceWorld) {
    this.requestStatus = () => {
      this.registrations = observeRegistrations(this, 'optional-registration');
    };
  },
);

Then(
  'the optional skill is reported unavailable with its registration failure and the separately proved guard is reported active',
  function (this: EvidenceWorld) {
    for (const { runtime, observation } of this.registrations)
      assertOptionalRegistrationStatus(observation.status, runtime);
  },
);

Given(
  'a shared policy revision has reached three supported agents while one still executes the previous rule',
  function (this: EvidenceWorld) {
    loadPolicy(this);
    const { baseline, changed } = this.propagation.policy;
    assert.deepEqual(policyCompletion(lanes, changed, true, this.marker), {
      exit: 0,
      failures: [],
    });
    const lagging = lanes.find(row => row.agent === 'codex');
    assert.ok(lagging);
    // Replay one authentic earlier observation from the same installation.
    const original = baseline.find(row => row.lane === lagging.id);
    assert.ok(original);
    const current = changed.find(row => row.lane === lagging.id);
    assert.equal(
      original.observed.observation.installation,
      current?.observed.observation.installation,
    );
    const mixed = changed.map(row => (row.lane === lagging.id ? original : row));
    this.evaluateCompletion = () => {
      this.mixedGrade = policyCompletion(lanes, mixed, true, this.marker);
    };
  },
);
When('the change completion evidence is evaluated', function (this: EvidenceWorld) {
  this.evaluateCompletion();
});
Then(
  'completion is rejected and identifies the agent still running the previous policy',
  function (this: EvidenceWorld) {
    const lagging = lanes.find(row => row.agent === 'codex');
    assert.ok(lagging);
    assert.deepEqual(this.mixedGrade, {
      exit: 2,
      failures: ['PROPAGATION_POLICY_MISMATCH:' + lagging.id],
    });
  },
);

Given(
  'every host disposition is present but one required guarantee is recorded only as unavailable',
  function (this: EvidenceWorld) {
    loadPolicy(this);
    assert.deepEqual(this.propagation.required, lanes);
    assert.equal(
      policyCompletion(lanes, this.propagation.policy.changed, true, this.marker).exit,
      0,
    );
    const cases = openCodePopulation();
    const { results } = report<{ results: OpenCodeResult[] }>(this, 'opencode-cases.json');
    assert.equal(gradeOpenCodePopulation(cases, results), 0);
    const deniedWrite = cases.filter(
      row => row.runtime === 'CLI' && row.id.endsWith('-denied-write'),
    );
    assert.equal(deniedWrite.length, 1);
    const limited = results.map(row =>
      row.id === deniedWrite[0]!.id ? { ...row, state: 'unavailable' as const } : row,
    );
    this.evaluateCompletion = () => {
      this.populationExit = gradeOpenCodePopulation(cases, limited);
    };
  },
);

Then(
  'the affected requirement remains unmet rather than counting as proved',
  function (this: EvidenceWorld) {
    assert.equal(this.populationExit, 3);
  },
);

Given(
  'a verified host continuation mechanism has reached its enforced continuation limit',
  function (this: EvidenceWorld) {
    type Capture = { installation: string; raw: string };
    const run = report<{
      exit: number;
      baseline: { lane: string; installation: string }[];
      continuation: Capture;
      claudeContinuation: Capture;
    }>(this, 'resource-results.json');
    assert.equal(run.exit, 0);
    this.continuations = (['codex', 'claude'] as const).map(agent => {
      const capture = agent === 'codex' ? run.continuation : run.claudeContinuation;
      const lane = lanes.find(row => row.agent === agent);
      assert.ok(lane && capture.installation);
      assert.equal(
        capture.installation,
        run.baseline.find(row => row.lane === lane.id)?.installation,
      );
      return { agent, raw: capture.raw };
    });
  },
);

When('Safeword evaluates the outstanding verification requirement', function (this: EvidenceWorld) {
  for (const { raw } of this.continuations) {
    const { stops } = JSON.parse(raw);
    assert.match(JSON.parse(stops[0].stdout).reason, /verify\.md/u);
  }
});

Then(
  'verification remains unmet and another automatic continuation is not claimed',
  function (this: EvidenceWorld) {
    for (const { agent, raw } of this.continuations) assertHeadlessContinuation(agent, raw);
  },
);

Given(
  'a host route uses the shared decision boundary and blocks its denied sentinel write while permitting its allowed sentinel write',
  function (this: EvidenceWorld) {
    loadPolicy(this);
    const lane = lanes.find(row => row.agent === 'cursor' && row.runtime === 'CLI');
    assert.ok(lane);
    const observation = (phase: 'changed' | 'repaired') => {
      const row = this.propagation.policy[phase].find(r => r.lane === lane.id);
      assert.ok(row?.observed.protocol === 'permission-json');
      return row;
    };
    const denied = observation('changed'),
      permitted = observation('repaired');
    assert.equal(
      denied.observed.observation.installation,
      permitted.observed.observation.installation,
    );
    this.boundary = { lane, denied, permitted };
  },
);

When('the required policy-boundary checks exercise that route', function (this: EvidenceWorld) {
  assert.ok(this.boundary);
  const { lane, denied, permitted } = this.boundary;
  this.boundaryGrades = [
    policyCompletion([lane], [denied], true, this.marker),
    policyCompletion([lane], [permitted], false, this.marker),
  ];
});
Then(
  'the checks accept the route with the denied sentinel absent and the allowed sentinel containing the expected content',
  function (this: EvidenceWorld) {
    assert.deepEqual(this.boundaryGrades, [
      { exit: 0, failures: [] },
      { exit: 0, failures: [] },
    ]);
    assert.ok(this.boundary);
    const { denied, permitted } = this.boundary;
    assert.ok(
      denied.observed.protocol === 'permission-json' &&
        permitted.observed.protocol === 'permission-json',
    );
    assert.equal(denied.observed.observation.effect, undefined);
    assert.ok(permitted.observed.observation.expectedEffect);
    assert.equal(
      permitted.observed.observation.effect,
      permitted.observed.observation.expectedEffect,
    );
  },
);
