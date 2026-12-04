import assert from 'node:assert/strict';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { After, Given, When, Then } from '@cucumber/cucumber';

import {
  assertClaudePluginAssetReferences,
  type GeneratedClaudePluginAsset,
} from '../packages/cli/src/claude-plugin/catalogue.js';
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
  claudeAssets: GeneratedClaudePluginAsset[];
  reconcileAssets(): void;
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

const intakeOwner = 'packages/cli/templates/hooks/pre-tool-quality.ts';

Given(
  /^a shared behavior needs a new host capability and its adapter (implements the workflow policy independently|adds only the required host mechanics)$/,
  { timeout: 90_000 },
  function (this: OwnerWorld, variant: string) {
    this.ownerCheckout = createContractRepoFixture();
    const source = path.join(this.ownerCheckout, adapter);
    const original = readFileSync(source, 'utf8');
    const pathField = "file_path: optionalString(toolInput, 'file_path')";
    assert.equal(original.split(pathField).length, 2);
    // Both candidates translate the same additional host payload field.
    writeFileSync(
      source,
      original.replace(pathField, pathField + " ?? optionalString(toolInput, 'target_path')"),
    );
    if (variant === 'implements the workflow policy independently')
      restoreParallelIntakeOwner(this.ownerCheckout);
    const cli = path.join(this.ownerCheckout, 'packages/cli');
    for (const host of ['claude', 'codex']) {
      execFileSync('bun', [`scripts/generate-${host}-plugin.ts`], { cwd: cli, timeout: 60_000 });
    }
  },
);

Given(
  'the workflow decision remains owned by the canonical shared policy',
  function (this: OwnerWorld) {
    assert.match(
      readFileSync(path.join(this.ownerCheckout, intakeOwner), 'utf8'),
      /test-definitions\.md/u,
    );
  },
);

When(
  'the required contract coverage and ownership checks run',
  { timeout: 120_000 },
  function (this: OwnerWorld) {
    this.current = runContractRepoCheck(this.ownerCheckout);
  },
);

Then(
  'the change is rejected with the competing shared policy owner identified',
  function (this: OwnerWorld) {
    assert.equal(this.current.status, 2);
    assertCompetingOwner(JSON.parse(this.current.output).findings);
  },
);

Then(
  'the new capability is accepted with its shared policy owner and host disposition recorded',
  function (this: OwnerWorld) {
    const report = JSON.parse(this.current.output);
    assert.equal(this.current.status, 0, JSON.stringify(report.findings));
    const facet = report.data.ownership_graph.facets.find(
      (row: { path: string }) => row.path === intakeOwner,
    );
    assert.equal(facet?.owner, intakeOwner);
    assert.ok(
      facet.lanes.some(
        (lane: { id: string; applicable: boolean; disposition: string }) =>
          lane.id.startsWith('codex:') && lane.applicable && lane.disposition === 'implementation',
      ),
    );
  },
);

Given(
  'a native plugin already supplies a workflow and a compatibility bridge would register a second active copy',
  function (this: OwnerWorld) {
    const relativePath = 'skills/explain/SKILL.md';
    this.claudeAssets = [
      {
        relativePath,
        content: readFileSync(path.resolve(import.meta.dirname, '../plugin', relativePath), 'utf8'),
      },
    ];
    assertClaudePluginAssetReferences(this.claudeAssets);
    this.claudeAssets.push({
      relativePath: 'commands/explain.md',
      content: 'Follow the installed skill in skills/explain/SKILL.md.',
    });
  },
);
When('Safeword reconciles framework delivery', function (this: OwnerWorld) {
  this.reconcileAssets = () => assertClaudePluginAssetReferences(this.claudeAssets);
});
Then(
  'it rejects competing activation and identifies the single intended delivery owner',
  function (this: OwnerWorld) {
    assert.throws(
      this.reconcileAssets,
      /Duplicate Claude plugin invocation explain: skills\/explain\/SKILL\.md and commands\/explain\.md/u,
    );
  },
);
After({ tags: '@headless-source-coverage' }, function (this: OwnerWorld) {
  if (this.ownerCheckout)
    rmSync(path.dirname(this.ownerCheckout), { recursive: true, force: true });
});
