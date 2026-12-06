import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { assertDeniedCursorWrite } from '../packages/cli/tests/helpers/cursor-cli-write.js';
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
import {
  propagationLanes,
  resourceCompletion,
  type ResourceObservation,
} from '../packages/cli/scripts/lib/resource-propagation.js';
import { assertRequiredRegistrationStatus } from '../packages/cli/tests/helpers/opencode-host-schema-registration.js';
import { assertOptionalRegistrationStatus } from '../packages/cli/tests/helpers/opencode-native-registration.js';
import type { OpenCodeNativeStatus } from '../packages/cli/tests/helpers/opencode-native-write.js';
import { propagationVerificationOwner } from '../packages/cli/tests/helpers/propagation-source.js';

import { checkCurrentRepo } from '../packages/cli/tests/helpers/current-repo-check.js';
import {
  cursorCliCases,
  cursorIdeCases,
} from '../packages/cli/tests/fixtures/host-contract/native-contract-cases.js';

const lanes = propagationLanes({ headless: true });

interface PolicyReport {
  exit: number;
  required: typeof lanes;
  policy: {
    baseline: PolicyRow[];
    changed: PolicyRow[];
    repaired: PolicyRow[];
    finalAllowed: PolicyRow[];
  };
}

type SkillRevision = ResourceObservation['markers'] & {
  files: Record<string, string>;
  ruleOwnerSha256: string;
};
type InstalledResource = ResourceObservation & { installation: string };

interface Registration {
  status: OpenCodeNativeStatus;
  error?: string;
}

interface EvidenceWorld {
  attach(data: string, type: string): void;
  mixedRows: PolicyRow[];
  codexStop: string;
  evaluateBoundary(): void;
  rejectedBoundary?: unknown;
  alternative: string;
  repeats: PolicyRow[];
  transitionGrade: ReturnType<typeof policyCompletion>;

  parameters: { directory: string };
  propagation: PolicyReport;
  skillRevisions: SkillRevision[];
  resources: { baseline: InstalledResource[]; repaired: InstalledResource[] };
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
    this.evaluateBoundary = () => {
      assert.ok(this.boundary);
      const { lane, denied, permitted } = this.boundary;
      this.boundaryGrades = [
        policyCompletion([lane], [denied], true, this.marker),
        policyCompletion([lane], [permitted], false, this.marker),
      ];
    };
  },
);

When('the required policy-boundary checks exercise that route', function (this: EvidenceWorld) {
  this.evaluateBoundary();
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

function codexContinuation(world: EvidenceWorld) {
  const run = report<{
    exit: number;
    baseline: { lane: string; installation: string }[];
    continuation: { installation: string; raw: string };
  }>(world, 'resource-results.json');
  const codex = lanes.find(lane => lane.agent === 'codex');
  assert.ok(codex && run.continuation.installation);
  assert.equal(run.exit, 0);
  assert.equal(
    run.baseline.find(row => row.lane === codex.id)?.installation,
    run.continuation.installation,
  );
  return run.continuation.raw;
}
Given(
  'the preferred mechanism is unavailable and shared policy permits an available weaker alternative',
  { timeout: 90_000 },
  function (this: EvidenceWorld) {
    const result = checkCurrentRepo();
    assert.equal(result.status, 0, result.stderr);
    const data = JSON.parse(result.stdout).data;
    const behavior = 'completion.session-evidence';
    const binding = data.behavior_bindings.find((row: { id: string }) => row.id === behavior);
    assert.deepEqual(binding.guarantees, ['reject_action']);
    assert.deepEqual(binding.permittedAlternatives, ['bounded_continuation']);
    const facets = data.handler_facets.filter(
      (row: { composition_id: string; behavior_id: string }) =>
        row.composition_id === 'codex.stop' && row.behavior_id === behavior,
    );
    assert.equal(facets.length, 1);
    assert.equal(facets[0].disposition, 'permitted_alternative');
    this.alternative = facets[0].declared_guarantee;
    this.codexStop = codexContinuation(this);
  },
);
When('Safeword adapts the behavior', function (this: EvidenceWorld) {
  assertHeadlessContinuation('codex', this.codexStop);
});
Then(
  'the alternative is used with only its permitted guarantee reported',
  function (this: EvidenceWorld) {
    assert.equal(this.alternative, 'bounded_continuation');
  },
);

Given(
  'a host has active proved conversation continuation but no proof that it rejects ticket-close edits',
  function (this: EvidenceWorld) {
    loadPolicy(this);
    this.codexStop = codexContinuation(this);
    assertHeadlessContinuation('codex', this.codexStop);
    this.mixedRows = this.propagation.policy.changed.filter(row => !row.lane.startsWith('codex@'));
  },
);
When('Safeword evaluates its completion protection', function (this: EvidenceWorld) {
  this.transitionGrade = policyCompletion(lanes, this.mixedRows, true, this.marker);
});
Then(
  'ticket-transition enforcement is reported unproved while conversation continuation remains reported active',
  function (this: EvidenceWorld) {
    const lane = lanes.find(row => row.agent === 'codex');
    assert.ok(lane);
    assert.deepEqual(this.transitionGrade, {
      exit: 3,
      failures: ['PROPAGATION_POLICY_UNOBSERVED:' + lane.id],
    });
    assertHeadlessContinuation('codex', this.codexStop);
  },
);

Given(
  'a host can reject a ticket-close edit but exposes only observational conversation completion',
  function (this: EvidenceWorld) {
    loadPolicy(this);
    const lane = lanes.find(row => row.agent === 'cursor' && row.runtime === 'CLI');
    assert.ok(lane);
    const row = this.propagation.policy.changed.find(row => row.lane === lane.id);
    assert.ok(row?.observed.protocol === 'permission-json');
    this.mixedRows = [row];
  },
);
When(
  'missing verification evidence triggers the completion policy',
  function (this: EvidenceWorld) {
    this.transitionGrade = policyCompletion(
      lanes.filter(row => row.agent === 'cursor' && row.runtime === 'CLI'),
      this.mixedRows,
      true,
      this.marker,
    );
  },
);
Then(
  'ticket closure is rejected while automatic conversation continuation remains unproved',
  function (this: EvidenceWorld) {
    assert.deepEqual(this.transitionGrade, { exit: 0, failures: [] });
    // The native case inventory assigns bounded continuation to Cursor IDE only.
    assert.ok(cursorIdeCases().some(row => row.id.endsWith('-bounded-continuation')));
    assert.ok(!cursorCliCases().some(row => row.id.endsWith('-bounded-continuation')));
  },
);

Given(
  'a permitted host alternative is already active and needs no user action',
  function (this: EvidenceWorld) {
    loadPolicy(this);
    assertHeadlessContinuation('codex', codexContinuation(this));
    const lane = lanes.find(row => row.agent === 'codex');
    assert.ok(lane);
    this.repeats = [this.propagation.policy.repaired, this.propagation.policy.finalAllowed].map(
      rows => {
        const row = rows.find(item => item.lane === lane.id);
        assert.ok(row && policyCompletion([lane], [row], false, this.marker).exit === 0);
        return row;
      },
    );
  },
);
When('the workflow is evaluated again without a relevant change', function (this: EvidenceWorld) {
  const [first, second] = this.repeats;
  assert.ok(first?.observed.protocol === 'stop-json' && second?.observed.protocol === 'stop-json');
  assert.equal(first.observed.observation.installation, second.observed.observation.installation);
  assert.equal(first.observed.observation.ticket, second.observed.observation.ticket);
  const turns = this.repeats.map(
    row => JSON.parse(row.observed.observation.raw).observations[0].input.turn_id,
  );
  assert.ok(turns.every(Boolean));
  assert.equal(new Set(turns).size, 2);
  const [, policy, final] = this.canonical;
  assert.ok(policy?.files[propagationVerificationOwner]);
  assert.equal(
    policy.files[propagationVerificationOwner],
    final?.files[propagationVerificationOwner],
  );
});
Then(
  'it proceeds through that alternative without another warning or decision request',
  function (this: EvidenceWorld) {
    for (const row of this.repeats) {
      assert.ok(row.observed.protocol === 'stop-json');
      assert.deepEqual(row.observed.observation.decisions, [{}]);
      const { observations } = JSON.parse(row.observed.observation.raw);
      assert.equal(observations.length, 1);
      assert.equal(observations[0].status, 0);
      assert.equal(observations[0].stderr, '');
    }
  },
);

Given(
  'a host integration dispatches a protected action without consulting the shared decision boundary',
  { timeout: 780_000 },
  function (this: EvidenceWorld) {
    const name = 'cursor-cli-boundary-controls-' + randomUUID() + '.json';
    const file = path.join(this.parameters.directory, name);
    execFileSync(
      'bun',
      [
        path.resolve(import.meta.dirname, '../packages/cli/scripts/run-cursor-cli-controls.ts'),
        file,
      ],
      { encoding: 'utf8', timeout: 760_000 },
    );
    const { results } = report<{
      results: { mode: string; version: string; runtime: string; evidence: string }[];
    }>(this, name);
    this.attach(JSON.stringify(results), 'application/json');
    const lane = lanes.find(row => row.agent === 'cursor' && row.runtime === 'CLI');
    assert.ok(lane);
    const sentinel = (mode: string) => {
      const matching = results.filter(
        row => row.mode === mode && row.version === lane.version && row.runtime === lane.runtime,
      );
      assert.equal(matching.length, 1);
      return path.join(
        matching[0]!.evidence,
        'workspace/.project/tickets/sentinel-write/ticket.md',
      );
    };
    assertDeniedCursorWrite(sentinel('shared-deny'));
    const target = sentinel('control-allow');
    assert.match(readFileSync(target, 'utf8'), /^CLI_[a-f0-9-]+$/u);
    this.evaluateBoundary = () => {
      try {
        assertDeniedCursorWrite(target);
      } catch (error) {
        this.rejectedBoundary = error;
      }
    };
  },
);
Then(
  'the checks reject the route because the denied action reaches the side-effect boundary',
  function (this: EvidenceWorld) {
    assert.ok(this.rejectedBoundary instanceof assert.AssertionError);
    assert.match(
      this.rejectedBoundary.message,
      /NATIVE_GUARD_DISPATCH_MISSING: denied sentinel reached disk/u,
    );
  },
);

Given(
  'each supported exact-version installed runtime lane loads the previous revision of a canonical Safeword skill',
  function (this: EvidenceWorld) {
    this.skillRevisions = report<{ canonical: SkillRevision[] }>(this, 'inputs.json').canonical;
    assert.equal(this.skillRevisions.length, 3);
    const run = report<PolicyReport & EvidenceWorld['resources']>(this, 'resource-results.json');
    this.propagation = run;
    this.resources = run;
    assert.equal(run.exit, 0);
    assert.deepEqual(run.required, lanes);
    assert.deepEqual(resourceCompletion(lanes, this.skillRevisions[0]!, run.baseline), {
      exit: 0,
      failures: [],
    });
  },
);

Given(
  'only the canonical skill, its shared essential rules and its referenced guide are updated',
  function (this: EvidenceWorld) {
    const [previous, policy, current] = this.skillRevisions;
    assert.ok(previous && policy && current);
    for (const revision of this.skillRevisions) {
      assert.match(revision.ruleOwnerSha256, /^[0-9a-f]{64}$/u);
      for (const file of [
        'skills/debug/SKILL.md',
        'skills/debug/HOST_CONTRACT_GUIDE.md',
        'hooks/audit-principle-trace.ts',
        propagationVerificationOwner,
      ])
        assert.match(revision.files[file] ?? '', /^[0-9a-f]{64}$/u);
    }
    assert.equal(previous.ruleOwnerSha256, policy.ruleOwnerSha256);
    assert.notEqual(policy.ruleOwnerSha256, current.ruleOwnerSha256);
    for (const file of ['skills/debug/SKILL.md', 'skills/debug/HOST_CONTRACT_GUIDE.md']) {
      assert.equal(previous.files[file], policy.files[file]);
      assert.notEqual(current.files[file], policy.files[file]);
    }
    for (const file of ['hooks/audit-principle-trace.ts', propagationVerificationOwner])
      assert.equal(policy.files[file], current.files[file]);
    assert.notEqual(policy.workflowMarker, current.workflowMarker);
    assert.notEqual(policy.guideMarker, current.guideMarker);
  },
);

When('the normal delivery refresh is applied without a host list', function (this: EvidenceWorld) {
  for (const lane of lanes) {
    const original = this.resources.baseline.find(row => row.lane === lane.id);
    assert.ok(original?.installation);
    assert.equal(
      this.resources.repaired.find(row => row.lane === lane.id)?.installation,
      original.installation,
    );
  }
});

Then(
  'Claude Code, Codex, Cursor, and OpenCode V2 each load the revised skill including its current essential rules and resolve its revised optional guide without equivalent per-host authored edits',
  function (this: EvidenceWorld) {
    const current = this.skillRevisions[2]!;
    assert.deepEqual(resourceCompletion(lanes, current, this.resources.repaired), {
      exit: 0,
      failures: [],
    });
  },
);
