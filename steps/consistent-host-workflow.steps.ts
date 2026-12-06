import assert from 'node:assert/strict';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { Given, When, Then } from '@cucumber/cucumber';
import {
  openCodePopulation,
  gradeOpenCodePopulation,
  type OpenCodeResult,
} from '../packages/cli/scripts/lib/opencode-population.js';
import {
  propagationLanes,
  resourceCompletion,
  type ResourceObservation,
} from '../packages/cli/scripts/lib/resource-propagation.js';
import {
  catalogueSkill,
  type CanonicalCatalogueInputs,
} from '../packages/cli/tests/helpers/native-catalogue-probe.js';
import { openCodeV2PayloadDigest } from '../packages/cli/src/opencode/v2-enrollment.js';
import { OPENCODE_V2_PLUGIN_LAYOUT as layout } from '../packages/cli/src/schema.js';

import {
  PRODUCTION_INTEGRATIONS,
  supportsBehaviorGuarantee,
} from '../packages/cli/src/lifecycle/integrations.js';
import { SHARED_BEHAVIOR_BINDINGS } from '../packages/cli/templates/hooks/lib/behavior-contract.js';
import { prepareSelectedProject } from './support/selected-host-project.js';

type Resource = ResourceObservation & { installation: string };
interface WorkflowWorld {
  advisory: Resource & { raw: string };
  parameters: { directory: string; opencodeFixtureFile?: string };
  revisions: Resource['markers'][];
  observations: {
    baseline: Resource[];
    repaired: Resource[];
    required: ReturnType<typeof propagationLanes>;
    exit: number;
  };
  humanActions: { requires_human: boolean }[];
  grade: ReturnType<typeof resourceCompletion>;
  candidate: string;
  scratch: string;
  codexRevision: Resource & { raw: string };
  commands: ReturnType<typeof openCodePopulation>;
  results: OpenCodeResult[];
}
function read<T>(directory: string, file: string): T {
  assert.ok(path.isAbsolute(directory));
  return JSON.parse(readFileSync(path.join(directory, file), 'utf8'));
}

Given(
  'each supported agent has a verified implementation of the requested shared workflow',
  function (this: WorkflowWorld) {
    const dir = this.parameters.directory;
    this.revisions = read<{ canonical: Resource['markers'][] }>(dir, 'inputs.json').canonical;
    this.observations = read(dir, 'resource-results.json');
    assert.equal(this.observations.exit, 0);
    const lanes = propagationLanes({ headless: true });
    assert.deepEqual(this.observations.required, lanes);
    assert.deepEqual(resourceCompletion(lanes, this.revisions[0]!, this.observations.baseline), {
      exit: 0,
      failures: [],
    });
  },
);
When(
  'the builder requests that workflow change without naming agents or mechanisms',
  { timeout: 180_000 },
  function (this: WorkflowWorld) {
    const fixture = prepareSelectedProject(
      this.parameters.opencodeFixtureFile ?? process.env.SAFEWORD_OPENCODE_TEST_CONFIG,
    );
    try {
      const native = read<{ candidate_payload_sha256: string }>(
        this.parameters.directory,
        'opencode-cases.json',
      );
      assert.equal(openCodeV2PayloadDigest(fixture.candidate), native.candidate_payload_sha256);
      const installed = fixture.run('install');
      assert.equal(installed.state, 'changed');
      assert.deepEqual(
        installed.next_actions.filter(
          (action: { requires_human: boolean }) => action.requires_human,
        ),
        [],
      );
      fixture.verifyActive();
      // Refresh a previously selected workflow delivery through the public installer.
      const registered = JSON.parse(readFileSync(fixture.config, 'utf8'));
      writeFileSync(fixture.config, JSON.stringify({ ...registered, plugins: ['unrelated'] }));
      const refresh = fixture.run('install', [], 0, null);
      this.humanActions = [...refresh.recovery, ...refresh.next_actions].filter(
        action => action.requires_human,
      );
      assert.equal(refresh.state, 'changed');
      assert.deepEqual(JSON.parse(readFileSync(fixture.config, 'utf8')), registered);
      assert.equal(existsSync(fixture.probe), false);
      fixture.verifyActive();
    } finally {
      rmSync(fixture.root, { recursive: true, force: true });
    }
    const final = this.revisions.at(-1);
    assert.ok(final && this.revisions[0]?.workflowMarker !== final.workflowMarker);
    this.grade = resourceCompletion(
      propagationLanes({ headless: true }),
      final,
      this.observations.repaired,
    );
  },
);
Then(
  'Safeword covers every supported host without requesting packaging, hook, or fallback choices',
  function (this: WorkflowWorld) {
    assert.deepEqual(this.humanActions, [], 'Routine refresh requested a human decision');
    assert.deepEqual(this.grade, { exit: 0, failures: [] });
    for (const row of this.observations.repaired)
      assert.equal(
        row.installation,
        this.observations.baseline.find(old => old.lane === row.lane)?.installation,
      );
  },
);

Given(
  'a selected host requires a native wrapper to discover a shared workflow',
  function (this: WorkflowWorld) {
    const config = process.env.SAFEWORD_OPENCODE_TEST_CONFIG;
    assert.ok(config);
    this.candidate = JSON.parse(readFileSync(config, 'utf8')).v2CandidatePackage;
    const commands = read<{ name: string; workflow: string }[]>(this.candidate, layout.commands);
    assert.deepEqual(
      commands.filter(row => row.name === 'bdd').map(row => row.workflow),
      ['bdd'],
    );
    const skills = read<{ name: string; relativePath: string }[]>(this.candidate, layout.catalogue);
    assert.deepEqual(
      skills
        .filter(row => row.name === 'bdd')
        .map(row => path.join(layout.skills, row.relativePath)),
      ['skills/bdd/SKILL.md'],
    );
  },
);
When('Safeword derives and installs that wrapper', function (this: WorkflowWorld) {
  const report = read<{
    candidate_payload_sha256: string;
    results: OpenCodeResult[];
    exit: number;
  }>(this.parameters.directory, 'opencode-cases.json');
  assert.equal(report.candidate_payload_sha256, openCodeV2PayloadDigest(this.candidate));
  assert.equal(report.exit, 0);
  const required = openCodePopulation();
  assert.equal(gradeOpenCodePopulation(required, report.results), 0);
  this.commands = required.filter(row => row.kind === 'commands');
  this.results = report.results;
});
Then(
  'invoking the native entrypoint loads the canonical workflow and resolves its packaged resources',
  function (this: WorkflowWorld) {
    // The native command actor checks the command argument, loaded workflow, guide and helper origin.
    assert.deepEqual(this.commands.map(row => row.runtime).sort(), ['CLI', 'TUI']);
    for (const command of this.commands)
      assert.equal(this.results.find(row => row.id === command.id)?.state, 'passed');
  },
);

Given(
  'a selected host can discover the canonical bundled skill and its resources directly',
  function (this: WorkflowWorld) {
    const dir = this.parameters.directory;
    const run = read<{
      exit: number;
      baseline: Resource[];
      repaired: (Resource & { raw: string })[];
    }>(dir, 'resource-results.json');
    assert.equal(run.exit, 0);
    const lane = propagationLanes({ headless: true }).find(row => row.agent === 'codex');
    assert.ok(lane);
    const row = run.repaired.find(item => item.lane === lane.id);
    const previous = run.baseline.find(item => item.lane === lane.id);
    assert.ok(row && previous && previous.installation === row.installation);
    assert.notEqual(previous.markers.workflowMarker, row.markers.workflowMarker);
    this.codexRevision = row;
    [this.candidate, this.scratch] = JSON.parse(row.installation);
    assert.ok(
      path.isAbsolute(this.candidate) &&
        path.isAbsolute(this.scratch) &&
        this.candidate !== this.scratch,
    );
  },
);
When('Safeword installs the native plugin', function (this: WorkflowWorld) {
  const { canonical } = read<{ canonical: CanonicalCatalogueInputs[] }>(
    this.parameters.directory,
    'inputs.json',
  );
  const revision = canonical.find(
    input => input.workflowMarker === this.codexRevision.markers.workflowMarker,
  );
  assert.ok(revision);
  assert.ok(
    readFileSync(
      path.join(this.candidate, 'skills', catalogueSkill(revision), 'SKILL.md'),
      'utf8',
    ).includes(this.codexRevision.markers.workflowMarker),
  );
});
Then(
  'the host loads that bundled revision without a second maintained or generated skill copy',
  function (this: WorkflowWorld) {
    assert.ok(existsSync(path.join(this.scratch, '.git')));
    for (const directory of ['.safeword/skills', '.codex/skills', '.agents/skills']) {
      assert.equal(existsSync(path.join(this.scratch, directory)), false, directory);
    }
    for (const marker of Object.values(this.codexRevision.markers))
      assert.ok(this.codexRevision.raw.includes(marker), marker);
  },
);

function supportsCompletionGuard() {
  const binding = SHARED_BEHAVIOR_BINDINGS.find(row => row.id === 'completion.session-evidence');
  assert.ok(binding);
  assert.deepEqual(binding.guarantees, ['reject_action']);
  const adapter = PRODUCTION_INTEGRATIONS.find(row => row.id === 'opencode');
  assert.ok(adapter);
  return supportsBehaviorGuarantee(adapter.capabilities, binding.trigger, 'reject_action');
}
Given(
  'a workflow requires an enforced guard and the host offers only advisory guidance',
  function (this: WorkflowWorld) {
    assert.equal(supportsCompletionGuard(), false);
    const run = read<{ exit: number; repaired: (Resource & { raw: string })[] }>(
      this.parameters.directory,
      'resource-results.json',
    );
    assert.equal(run.exit, 0);
    const lane = propagationLanes({ headless: true }).find(
      row => row.agent === 'opencode' && row.runtime === 'CLI',
    );
    assert.ok(lane);
    const resource = run.repaired.find(row => row.lane === lane.id);
    assert.ok(resource);
    this.advisory = resource;
  },
);
When(
  'the builder continues using the supported advisory functionality',
  function (this: WorkflowWorld) {
    const { results } = JSON.parse(this.advisory.raw);
    const replies = JSON.stringify(results);
    for (const marker of Object.values(this.advisory.markers))
      assert.ok(replies.includes(marker), marker);
  },
);
Then(
  'the enforced requirement remains explicitly unmet',
  { timeout: 60_000 },
  function (this: WorkflowWorld) {
    const fixture = prepareSelectedProject(
      this.parameters.opencodeFixtureFile ?? process.env.SAFEWORD_OPENCODE_TEST_CONFIG,
    );
    try {
      fixture.run('install');
      const status = fixture.run('status', ['--verbose'], 2);
      const opencode = status.data.surfaces.find(
        (row: { name: string }) => row.name === 'opencode',
      );
      assert.equal(opencode?.data.installed, true);
      assert.equal(opencode.data.stop, 'unavailable');
    } finally {
      rmSync(fixture.root, { recursive: true, force: true });
    }
  },
);
