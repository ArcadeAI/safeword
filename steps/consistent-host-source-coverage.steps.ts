import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import path from 'node:path';
import { After, Given, Then, When } from '@cucumber/cucumber';

import {
  createContractRepoFixture,
  runContractRepoCheck,
} from '../packages/cli/tests/helpers/contract-repo-fixture.js';
import {
  addUnregisteredComponent,
  unregisteredComponents,
} from '../packages/cli/tests/helpers/unregistered-component.js';
import type { SafewordWorld } from './world.js';

interface CoverageWorld extends SafewordWorld {
  checkout?: string;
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

When('the required coverage check runs', { timeout: 60_000 }, function (this: CoverageWorld) {
  assert.ok(this.checkout);
  this.check = runContractRepoCheck(this.checkout);
});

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

After({ tags: '@consistent-host-contract.SWM1.R2' }, function (this: CoverageWorld) {
  if (this.checkout) rmSync(path.dirname(this.checkout), { recursive: true, force: true });
});
