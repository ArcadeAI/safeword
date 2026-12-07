import { readConformanceAttempts } from '../packages/cli/src/host-contract/conformance-run.js';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { After, Given, Then, When } from '@cucumber/cucumber';
import hostReleases from '../packages/cli/src/lifecycle/host-releases.json' with { type: 'json' };
import { CONFORMANCE_RUN_LAYOUT } from '../packages/cli/src/schema.js';
import { SAFEWORD_ENROLLMENT_MARKER } from '../packages/cli/src/utils/configured-paths.js';
import {
  assertHealthyProtection,
  prepareHealthyProtection,
} from '../packages/cli/tests/helpers/opencode-healthy-status.js';
import type { OpenCodeNativeStatus } from '../packages/cli/tests/helpers/opencode-native-write.js';

type Control = Awaited<ReturnType<typeof prepareHealthyProtection>>;
let prepared: Promise<Control> | undefined;
interface World {
  control: Control;
  status: OpenCodeNativeStatus;
  requestStatus(): Promise<void>;
  identity?: string;
  restore?: () => void;
}

async function setup(world: World) {
  const file = process.env.SAFEWORD_OPENCODE_TEST_CONFIG;
  assert.ok(file, 'A prepared private OpenCode installation is required');
  prepared ??= prepareHealthyProtection(JSON.parse(readFileSync(file, 'utf8')));
  world.control = await prepared;
  world.requestStatus = async () => {
    world.status = await world.control.actor.readPublicStatus();
  };
}

Given(
  'the selected host has active trusted hooks and applicable package and runtime proof',
  { timeout: 180_000 },
  async function (this: World) {
    await setup(this);
  },
);
Then(
  'the contracted protection is reported active with its actual guarantee',
  function (this: World) {
    assertHealthyProtection(this.status);
  },
);

Given(
  'the selected host has valid current applicable package and runtime conformance evidence and a supporting capability declaration, but its required integration has protection state {string}',
  { timeout: 180_000 },
  async function (this: World, state: string) {
    await setup(this);
    const { profile, project, candidate } = this.control;
    const activation = path.join(profile, CONFORMANCE_RUN_LAYOUT.activation);
    const target =
      state === 'disabled' ? path.join(project, SAFEWORD_ENROLLMENT_MARKER) : activation;
    const backup = target + '.status-control';
    renameSync(target, backup);
    this.restore = () => {
      rmSync(target, { recursive: true, force: true });
      renameSync(backup, target);
    };
    if (state === 'missing' || state === 'disabled') return;
    cpSync(backup, target, { recursive: true });
    switch (state) {
      case 'untrusted':
        writeFileSync(path.join(target, 'integrity.key'), Buffer.alloc(32));
        break;
      case 'failed':
        // Simulate failed publication: the latest history no longer has a readable head.
        rmSync(path.join(target, 'heads'), { recursive: true });
        break;
      case 'unknown':
      case 'unsupported':
        execFileSync('bun', [
          path.resolve(
            import.meta.dirname,
            '../packages/cli/tests/helpers/opencode-unavailable-parent.mjs',
          ),
          state,
          profile,
          project,
          candidate,
        ]);
        break;
      default:
        assert.fail('Unexpected protection state: ' + state);
    }
  },
);

Then('the affected protection is not reported active', function (this: World) {
  assert.equal(this.status.installed, true);
  assert.equal(this.status.conformant, true);
  assert.equal(this.status.activated, false);
  assert.equal(this.status.pre_tool, 'unavailable');
  for (const runtime of ['CLI', 'TUI'] as const) {
    const guard = this.status.runtime_lanes?.[runtime]?.guarantees.find(
      row => row.id === 'reject_action',
    );
    const original = this.control.status.runtime_lanes?.[runtime]?.guarantees.find(
      row => row.id === 'reject_action',
    );
    assert.ok(original?.proof_id && guard?.proof_id === original.proof_id);
    assert.equal(guard.state, 'unavailable');
  }
});

After({ tags: '@headless-protection-status', timeout: 60_000 }, async function (this: World) {
  if (!this.restore) return;
  this.restore();
  assertHealthyProtection(await this.control.actor.readPublicStatus());
});

Given(
  'protection was proved before its {string} changed without renewed proof',
  { timeout: 180_000 },
  async function (this: World, identity: string) {
    await setup(this);
    this.identity = identity;
    const { profile, candidate, directory } = this.control;
    const target =
      identity === 'host version'
        ? path.join(directory, 'bin/opencode')
        : identity === 'package content'
          ? path.join(candidate, 'catalogue.json')
          : path.join(profile, 'opencode.jsonc');
    const backup = target + '.status-control';
    renameSync(target, backup);
    this.restore = () => {
      rmSync(target, { force: true });
      renameSync(backup, target);
    };
    if (identity === 'host version') {
      const [major, minor] = hostReleases.opencode.version.split('.');
      writeFileSync(
        target,
        '#!/bin/sh\n[ "$1" = "--version" ] || exit 1\necho "opencode v' +
          major +
          '.' +
          (Number(minor) + 1) +
          '.0"\n',
        { mode: 0o755 },
      );
    } else if (identity === 'package content') {
      writeFileSync(target, readFileSync(backup, 'utf8') + '\n');
    } else {
      assert.equal(identity, 'trust configuration');
      const config = JSON.parse(readFileSync(backup, 'utf8'));
      config.permission = { bash: 'deny' };
      writeFileSync(target, JSON.stringify(config));
    }
  },
);

Then(
  'the affected protection is reported not active with stale evidence requiring renewal',
  function (this: World) {
    assert.equal(this.status.activated, false);
    assert.equal(this.status.conformant, false);
    assert.equal(this.status.pre_tool, 'unavailable');
    const result = JSON.parse(
      readFileSync(path.join(this.control.directory, 'public-status.json'), 'utf8'),
    );
    writeFileSync(
      path.join(this.control.directory, this.identity + '-status.json'),
      JSON.stringify(result),
    );
    assert.ok(
      result.findings.some((row: { code: string }) =>
        ['OPENCODE_V2_CONFORMANCE_REQUIRED', 'OPENCODE_VERSION_UNSUPPORTED'].includes(row.code),
      ),
    );
    assert.ok(
      result.next_actions.some((row: { instruction?: string }) =>
        /current local conformance|supports this OpenCode version/iu.test(row.instruction ?? ''),
      ),
    );
  },
);

Given(
  'shared behavior has OpenCode V2 CLI conformance evidence but lacks the required TUI evidence',
  { timeout: 180_000 },
  async function (this: World) {
    await setup(this);
  },
);
When('the required coverage check evaluates OpenCode support', function (this: World) {
  // Public CLI output captured after the CLI proof and before the TUI controller ran.
  this.status = this.control.cliOnly;
});
Then('the TUI lane remains incomplete even though the CLI lane passes', function (this: World) {
  assert.equal(this.status.conformant, false);
  assert.equal(this.status.pre_tool, 'unavailable');
  const lanes = this.status.runtime_lanes;
  assert.equal(lanes?.CLI?.conformant, true);
  assert.equal(lanes?.CLI?.guarantees.find(row => row.id === 'reject_action')?.state, 'active');
  assert.equal(lanes?.TUI?.conformant, false);
  assert.equal(lanes?.TUI?.activated, false);
  assert.equal(lanes?.TUI?.guarantees.find(row => row.id === 'reject_action')?.state, 'unproved');
});

Given(
  'normal workflow execution required no host-specific coordination',
  { timeout: 180_000 },
  async function (this: World) {
    await setup(this);
    assertHealthyProtection(this.control.status);
  },
);
When(
  'the technical builder requests protection details',
  { timeout: 60_000 },
  async function (this: World) {
    await this.requestStatus();
  },
);
Then(
  'the response identifies the chosen mechanism and the applicable evidence for each guarantee',
  function (this: World) {
    assertHealthyProtection(this.status);
    const { project, profile } = this.control;
    const directory = path.join(project, CONFORMANCE_RUN_LAYOUT.directory);
    const attempts = readdirSync(directory).flatMap(
      bucket =>
        readConformanceAttempts({
          directory: path.join(directory, bucket),
          keyFile: path.join(profile, CONFORMANCE_RUN_LAYOUT.key),
          headFile: path.join(profile, CONFORMANCE_RUN_LAYOUT.heads, bucket + '.json'),
        }) ?? [],
    );
    for (const runtime of ['CLI', 'TUI'] as const) {
      const lane = this.status.runtime_lanes?.[runtime];
      assert.ok(lane);
      for (const guarantee of lane.guarantees) {
        assert.equal(guarantee.state, 'active');
        assert.ok(guarantee.proof_id);
        const attempt = attempts.find(row => row.id === guarantee.proof_id);
        assert.equal(attempt?.payload.outcome, 'passed');
        const identity = attempt.payload.identity as {
          runtime: string;
          host_version: string;
          method: string;
        };
        assert.deepEqual(
          [identity.runtime, identity.host_version, identity.method],
          [runtime, hostReleases.opencode.version, 'automated'],
        );
      }
    }
  },
);

Given(
  'OpenCode CLI and TUI have applicable proof but Desktop dispatch has not been proved',
  { timeout: 180_000 },
  async function (this: World) {
    await setup(this);
    assertHealthyProtection(this.control.status);
  },
);
When(
  'Safeword evaluates protection for OpenCode Desktop',
  { timeout: 60_000 },
  async function (this: World) {
    const { profile, project, candidate } = this.control;
    const activation = path.join(profile, CONFORMANCE_RUN_LAYOUT.activation);
    const backup = activation + '.desktop-control';
    renameSync(activation, backup);
    this.restore = () => {
      rmSync(activation, { recursive: true, force: true });
      renameSync(backup, activation);
    };
    cpSync(backup, activation, { recursive: true });
    execFileSync('bun', [
      path.resolve(
        import.meta.dirname,
        '../packages/cli/tests/helpers/opencode-unavailable-parent.mjs',
      ),
      'desktop',
      profile,
      project,
      candidate,
    ]);
    await this.requestStatus();
  },
);
Then(
  'Desktop remains advisory without inheriting CLI or TUI enforcement claims',
  function (this: World) {
    assert.equal(this.status.conformant, true);
    assert.equal(this.status.activated, false);
    assert.equal(this.status.pre_tool, 'unavailable');
    assert.deepEqual(Object.keys(this.status.runtime_lanes ?? {}).sort(), ['CLI', 'TUI']);
    for (const runtime of ['CLI', 'TUI'] as const) {
      const guard = this.status.runtime_lanes?.[runtime]?.guarantees.find(
        row => row.id === 'reject_action',
      );
      const before = this.control.status.runtime_lanes?.[runtime]?.guarantees.find(
        row => row.id === 'reject_action',
      );
      assert.ok(before?.proof_id && guard?.proof_id === before.proof_id);
      assert.equal(guard.state, 'unavailable');
    }
  },
);
