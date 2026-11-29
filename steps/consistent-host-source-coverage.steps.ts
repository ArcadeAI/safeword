import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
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
  unregisteredPath?: string;
  check?: ReturnType<typeof runContractRepoCheck>;
}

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

After({ tags: '@consistent-host-contract.SWM1.R2' }, function (this: CoverageWorld) {
  if (this.checkout) rmSync(path.dirname(this.checkout), { recursive: true, force: true });
});
