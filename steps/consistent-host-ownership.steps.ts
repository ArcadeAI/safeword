import assert from 'node:assert/strict';
import { rmSync } from 'node:fs';
import path from 'node:path';
import { After, Given, When, Then } from '@cucumber/cucumber';

import {
  adapter,
  checkOwners,
  commitOwners,
  expectedRetirements,
  expectedTranslations,
  seedOwnerHistory,
} from '../packages/cli/tests/helpers/committed-owners.js';
import {
  createContractRepoFixture,
  runContractRepoCheck,
} from '../packages/cli/tests/helpers/contract-repo-fixture.js';
import { restoreParallelIntakeOwner } from '../packages/cli/tests/helpers/parallel-intake-owner.js';

interface OwnerWorld {
  ownerCheckout: string;
  baseline: string;
  candidate: string;
  delta: ReturnType<typeof checkOwners>;
  current: ReturnType<typeof runContractRepoCheck>;
}

function prepareHistory(world: OwnerWorld) {
  world.ownerCheckout = createContractRepoFixture();
  const history = seedOwnerHistory(world.ownerCheckout);
  world.baseline = history.baseline;
  world.candidate = history.candidate;
}

Given(
  'a refactoring introduces a shared interface but retains independently authored equivalent host policy',
  { timeout: 60_000 },
  function (this: OwnerWorld) {
    prepareHistory(this);
    restoreParallelIntakeOwner(this.ownerCheckout);
    this.candidate = commitOwners(this.ownerCheckout);
  },
);

Given(
  'shared behavior previously required equivalent edits in multiple host policy owners',
  { timeout: 60_000 },
  function (this: OwnerWorld) {
    prepareHistory(this);
  },
);

Given(
  'consolidation has replaced those owners with one shared decision and necessary host translations',
  function (this: OwnerWorld) {
    assert.notEqual(this.baseline, this.candidate);
  },
);

When(
  /^(?:maintenance reduction evidence is evaluated|the maintainer evaluates completion evidence)$/,
  { timeout: 120_000 },
  function (this: OwnerWorld) {
    this.delta = checkOwners(this.ownerCheckout, this.baseline, this.candidate);
  },
);

function assertCompetingOwner(
  findings: { code: string; metadata?: { owner_id?: string; path?: string } }[],
) {
  assert.ok(
    findings.some(
      row =>
        row.code === 'COMPETING_HOST_CONTRACT_OWNER' &&
        row.metadata?.owner_id === 'codex.intake.required-fields' &&
        row.metadata.path === adapter,
    ),
  );
}

Then(
  'the consolidation claim is rejected and identifies the remaining parallel authoring paths',
  function (this: OwnerWorld) {
    assert.equal(this.delta.status, 2);
    assertCompetingOwner(this.delta.report.findings);
  },
);

Then(
  'the evidence identifies the removed independent authoring paths and the remaining required translations',
  function (this: OwnerWorld) {
    assert.equal(this.delta.status, 0, JSON.stringify(this.delta.report.findings));
    const delta = this.delta.report.data.owner_delta;
    assert.deepEqual(delta.retired_owners, expectedRetirements);
    for (const translation of expectedTranslations)
      assert.ok(delta.retained_mechanical_translations.includes(translation), translation);
  },
);

Given(
  'a host adapter introduces its own decision implementation for an existing shared rule',
  { timeout: 60_000 },
  function (this: OwnerWorld) {
    this.ownerCheckout = createContractRepoFixture();
    restoreParallelIntakeOwner(this.ownerCheckout);
  },
);

When('the required policy ownership checks run', { timeout: 60_000 }, function (this: OwnerWorld) {
  this.current = runContractRepoCheck(this.ownerCheckout);
});

Then('the change fails with the competing rule owner identified', function (this: OwnerWorld) {
  assert.equal(this.current.status, 2);
  assertCompetingOwner(JSON.parse(this.current.output).findings);
});

After({ tags: '@headless-source-coverage' }, function (this: OwnerWorld) {
  if (this.ownerCheckout)
    rmSync(path.dirname(this.ownerCheckout), { recursive: true, force: true });
});
