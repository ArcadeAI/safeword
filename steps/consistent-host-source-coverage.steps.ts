import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { After, Given, Then, When } from '@cucumber/cucumber';

import {
  createContractRepoFixture,
  runContractRepoCheck,
} from '../packages/cli/tests/helpers/contract-repo-fixture.js';
import {
  checkCurrentRepo,
  expectedDeliveryLanes,
} from '../packages/cli/tests/helpers/current-repo-check.js';
import {
  handlers,
  removeHandlerClassifications,
} from '../packages/cli/tests/helpers/unclassified-handlers.js';
import {
  addUnregisteredComponent,
  unregisteredComponents,
} from '../packages/cli/tests/helpers/unregistered-component.js';
import type { SafewordWorld } from './world.js';

interface CoverageWorld extends SafewordWorld {
  checkout?: string;
  sharedBehavior?: string;
  currentReport?: ReturnType<typeof checkCurrentRepo>;
  generatedCheck?: ReturnType<typeof codexGenerator>;
  unregisteredPath?: string;
  check?: ReturnType<typeof runContractRepoCheck>;
}

Given(
  'the required mechanism is unavailable and shared policy permits no weaker alternative',
  { timeout: 60_000 },
  function (this: CoverageWorld) {
    this.checkout = createContractRepoFixture();
    const baseline = runContractRepoCheck(this.checkout);
    assert.equal(baseline.status, 0);
    const { behavior_adoptions } = JSON.parse(baseline.output).data;
    const routes = behavior_adoptions.filter(
      (row: { host: string; behavior_id: string }) =>
        row.host === 'claude' && row.behavior_id === 'quality.pre-tool',
    );
    assert.ok(routes.length > 0);
    for (const row of routes) assert.deepEqual(row.guarantees, ['reject_action']);
  },
);

Given('the host adapter offers advisory guidance instead', function (this: CoverageWorld) {
  assert.ok(this.checkout);
  const registry = path.join(this.checkout, 'packages/cli/src/lifecycle/integrations.ts');
  appendFileSync(
    registry,
    "\nconst advisory = PRODUCTION_INTEGRATIONS.find(row => row.id === 'claude')!.capabilities;\n(advisory.lifecycle as Record<string,string>).pre_tool = 'observe';\n",
  );
});

When(
  'Safeword evaluates the guarantee for that adapter',
  { timeout: 60_000 },
  function (this: CoverageWorld) {
    assert.ok(this.checkout);
    this.check = runContractRepoCheck(this.checkout);
  },
);

Then(
  'the required guarantee remains unmet and is not reported as enforced',
  function (this: CoverageWorld) {
    assert.equal(this.check?.status, 2);
    const result = JSON.parse(this.check.output);
    assert.ok(
      result.findings.some(
        (row: { code: string; metadata?: { behavior_id: string; host: string } }) =>
          row.code === 'HOST_CONTRACT_BINDING_CAPABILITY_UNSUPPORTED' &&
          row.metadata?.behavior_id === 'quality.pre-tool' &&
          row.metadata.host === 'claude',
      ),
    );
    assert.ok(
      !result.data.behavior_adoptions.some(
        (row: { behavior_id: string; host: string }) =>
          row.behavior_id === 'quality.pre-tool' && row.host === 'claude',
      ),
    );
  },
);

Given(
  'one supported host has no disposition for a shared behavior',
  { timeout: 60_000 },
  function (this: CoverageWorld) {
    this.checkout = createContractRepoFixture();
    const registry = path.join(this.checkout, 'packages/cli/src/lifecycle/integrations.ts');
    const original = readFileSync(registry, 'utf8');
    const disposition = "['architecture.done-advice', 'observe'],";
    assert.equal(original.split(disposition).length, 2, 'Expected exactly one Cursor disposition');
    writeFileSync(registry, original.replace(disposition, ''));
  },
);

Then(
  'it rejects the change and identifies the missing behavior and host',
  function (this: CoverageWorld) {
    assert.ok(this.check);
    assert.equal(this.check.status, 2);
    const result = JSON.parse(this.check.output);
    assert.ok(
      result.findings.some(
        (finding: {
          code: string;
          severity: string;
          metadata?: { host?: string; behavior_id?: string };
        }) =>
          finding.code === 'HOST_CONTRACT_FACET_DISPOSITION_MISSING' &&
          finding.severity === 'error' &&
          finding.metadata?.host === 'cursor' &&
          finding.metadata.behavior_id === 'architecture.done-advice',
      ),
      'The coverage check must name the missing Cursor behavior',
    );
  },
);

Given(
  'a new canonical {string} is present but absent from the derived host coverage',
  { timeout: 60_000 },
  function (this: CoverageWorld, kind: string) {
    const entry = Object.entries(unregisteredComponents).find(([component]) => component === kind);
    assert.ok(entry, `Unknown component: ${kind}`);
    this.checkout = createContractRepoFixture();
    this.unregisteredPath = addUnregisteredComponent(this.checkout, entry[1]);
  },
);

When(
  /^the required (?:inventory )?coverage check runs$/,
  { timeout: 60_000 },
  function (this: CoverageWorld) {
    assert.ok(this.checkout);
    this.check = runContractRepoCheck(this.checkout);
  },
);

Then(
  'it rejects the change and identifies the unaccounted component',
  function (this: CoverageWorld) {
    assert.ok(this.unregisteredPath);
    assert.ok(this.check);
    assert.equal(this.check.status, 2);
    const report = JSON.parse(this.check.output) as {
      findings: { code: string; severity: string; metadata?: { path?: string } }[];
    };
    assert.ok(
      report.findings.some(
        finding =>
          finding.code === 'UNACCOUNTED_HOST_CONTRACT_SOURCE' &&
          finding.severity === 'error' &&
          finding.metadata?.path === this.unregisteredPath,
      ),
      this.unregisteredPath,
    );
  },
);

Given(
  'shipped session-end, asynchronous, and shell handlers have no contract classification',
  { timeout: 60_000 },
  function (this: CoverageWorld) {
    this.checkout = createContractRepoFixture();
    removeHandlerClassifications(this.checkout);
  },
);

Then(
  'it rejects the incomplete inventory and names those handlers',
  function (this: CoverageWorld) {
    assert.ok(this.check);
    assert.equal(this.check.status, 2);
    const report = JSON.parse(this.check.output) as {
      findings: { code: string; severity: string; metadata?: { handler_path?: string } }[];
    };
    const rejected = report.findings
      .filter(
        finding =>
          finding.code === 'UNCLASSIFIED_HOST_CONTRACT_HANDLER' && finding.severity === 'error',
      )
      .map(finding => finding.metadata?.handler_path);
    for (const handler of handlers) assert.ok(rejected.includes(handler), handler);
  },
);

Given(
  'a shared behavior has a disposition for every supported host',
  function (this: CoverageWorld) {
    this.sharedBehavior = 'packages/cli/templates/hooks/pre-tool-quality.ts';
  },
);

When(
  'the maintainer runs the required coverage check without selecting hosts',
  { timeout: 120_000 },
  function (this: CoverageWorld) {
    this.currentReport = checkCurrentRepo();
  },
);

Then(
  'the check passes with complete coverage for Claude Code, Codex, Cursor, and both supported OpenCode V2 runtime lanes',
  function (this: CoverageWorld) {
    assert.ok(this.currentReport);
    assert.equal(
      this.currentReport.status,
      0,
      this.currentReport.stderr || this.currentReport.stdout,
    );
    const report = JSON.parse(this.currentReport.stdout) as {
      state: string;
      data: {
        inventory_complete: boolean;
        ownership_graph: {
          facets: {
            path: string;
            lanes: { id: string; applicable: boolean; disposition?: string }[];
          }[];
        };
      };
    };
    assert.equal(report.state, 'healthy');
    assert.equal(report.data.inventory_complete, true);
    const facets = report.data.ownership_graph.facets.filter(
      row => row.path === this.sharedBehavior,
    );
    assert.equal(facets.length, 1);
    const lanes = facets[0]!.lanes;
    assert.deepEqual(
      lanes.map(row => row.id).toSorted((a, b) => a.localeCompare(b)),
      expectedDeliveryLanes,
    );
    for (const lane of lanes) {
      assert.equal(lane.applicable, true, lane.id);
      assert.equal(lane.disposition, 'implementation', lane.id);
    }
  },
);

const debugOutput = 'skills/debug/SKILL.md';
const revision = 'Record the observed failure before choosing a repair.';

function codexGenerator(checkout: string, check: boolean) {
  const result = spawnSync('bun', ['run', 'generate:codex-plugin', ...(check ? ['--check'] : [])], {
    cwd: path.join(checkout, 'packages/cli'),
    encoding: 'utf8',
    timeout: 60_000,
  });
  assert.ifError(result.error);
  assert.equal(result.signal, null);
  return result;
}

function assertStaleDebugSkill(result: ReturnType<typeof codexGenerator>) {
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /run generate:codex-plugin/u);
  assert.ok(result.stderr.includes(`changed ${debugOutput}`), result.stderr);
}

Given(
  /^(?:one host requires generated content and its output predates a canonical skill change|generated host outputs are stale after a canonical change)$/,
  { timeout: 60_000 },
  function (this: CoverageWorld) {
    this.checkout = createContractRepoFixture();
    const canonical = path.join(this.checkout, 'packages/cli/templates', debugOutput);
    const generated = path.join(this.checkout, 'packages/cli/codex-plugin', debugOutput);
    assert.ok(!readFileSync(canonical, 'utf8').includes(revision));
    assert.ok(!readFileSync(generated, 'utf8').includes(revision));
    appendFileSync(canonical, `\n${revision}\n`);
  },
);

When(
  'the required generated-output check runs',
  { timeout: 60_000 },
  function (this: CoverageWorld) {
    assert.ok(this.checkout);
    this.generatedCheck = codexGenerator(this.checkout, true);
  },
);
Then('it fails and identifies the stale output and its repair', function (this: CoverageWorld) {
  assert.ok(this.generatedCheck);
  assertStaleDebugSkill(this.generatedCheck);
});

When(
  'the normal derivation and generated-output validation entry point runs',
  { timeout: 120_000 },
  function (this: CoverageWorld) {
    assert.ok(this.checkout);
    assertStaleDebugSkill(codexGenerator(this.checkout, true));
    const refresh = codexGenerator(this.checkout, false);
    assert.equal(refresh.status, 0, refresh.stderr);
    this.generatedCheck = codexGenerator(this.checkout, true);
  },
);

Then('the check succeeds against reproducible current output', function (this: CoverageWorld) {
  assert.ok(this.checkout && this.generatedCheck);
  assert.equal(this.generatedCheck.status, 0, this.generatedCheck.stderr);
  assert.ok(
    readFileSync(
      path.join(this.checkout, 'packages/cli/codex-plugin', debugOutput),
      'utf8',
    ).includes(revision),
  );
});

After({ tags: '@headless-source-coverage' }, function (this: CoverageWorld) {
  if (this.checkout) rmSync(path.dirname(this.checkout), { recursive: true, force: true });
});
