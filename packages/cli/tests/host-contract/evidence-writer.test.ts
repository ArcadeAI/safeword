import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import nodePath from 'node:path';

import { expect, it } from 'vitest';

import {
  publishConformanceAttempt,
  readConformanceAttempts,
} from '../../src/host-contract/conformance-run.js';
import hostReleases from '../../src/lifecycle/host-releases.json' with { type: 'json' };
import { runOpenCodeConformance } from '../../src/opencode/conformance.js';
import { installOpenCodeProfile } from '../../src/opencode/profile.js';
import { CONFORMANCE_RUN_LAYOUT } from '../../src/schema.js';
import { acquireProfileLock, releaseProfileLock } from '../../src/utils/profile-lock.js';
import { removeTemporaryDirectory } from '../helpers.js';
import { checkOwners, ownerGit, seedOwnerHistory } from '../helpers/committed-owners.js';
import { createContractRepoFixture } from '../helpers/contract-repo-fixture.js';
import {
  createRegistrationStatusFixture,
  installContrastExecutable,
  installRejectedHost,
} from '../helpers/opencode-conformance-host.js';

it('preserves history and admits one identical retry after a writer dies during publication', () => {
  const project = realpathSync(createContractRepoFixture());
  try {
    const { baseline, candidate } = seedOwnerHistory(project);
    const capture = () => checkOwners(project, baseline, 'HEAD');
    expect(checkOwners(project, baseline, candidate).status).toBe(0);
    const root = nodePath.join(project, CONFORMANCE_RUN_LAYOUT.directory);
    const [bucket] = readdirSync(root);
    assert.ok(bucket);
    const profile = nodePath.join(project, 'private-state');
    const store = {
      directory: nodePath.join(root, bucket),
      headFile: nodePath.join(profile, CONFORMANCE_RUN_LAYOUT.heads, `${bucket}.json`),
      keyFile: nodePath.join(profile, CONFORMANCE_RUN_LAYOUT.key),
    };
    const original = readConformanceAttempts(store);
    expect(original).toHaveLength(1);
    ownerGit(project, 'commit', '--allow-empty', '-qm', 'Capture another committed revision');
    const lockPath = nodePath.join(store.directory, 'publication.lock');
    const lock = acquireProfileLock(lockPath);
    assert.ok(lock);
    try {
      const busy = capture();
      expect(busy.status).toBe(3);
      expect(busy.report.errors[0].message).toBe('Conformance publication is busy');
      expect(readConformanceAttempts(store)).toEqual(original);
    } finally {
      releaseProfileLock(lock);
    }
    const child = spawnSync(
      'bun',
      [
        '--preload',
        nodePath.resolve(import.meta.dirname, '../fixtures/host-contract/evidence-controller.ts'),
        nodePath.resolve(import.meta.dirname, '../../scripts/check-host-contract.ts'),
        '--owner-delta',
        '--baseline',
        baseline,
        '--candidate',
        'HEAD',
        '--json',
      ],
      {
        cwd: project,
        encoding: 'utf8',
        timeout: 60_000,
        env: {
          ...process.env,
          XDG_STATE_HOME: profile,
          TEST_RECEIPT_DIRECTORY: store.directory,
          TEST_RECEIPT_HEAD: store.headFile,
        },
      },
    );
    expect(child.error).toBeUndefined();
    expect(child.signal, child.stderr).toBe('SIGKILL');
    expect(JSON.parse(readFileSync(store.headFile, 'utf8')).pending).toBe(true);
    expect(readdirSync(store.directory).filter(name => name.endsWith('.json'))).toHaveLength(1);
    expect(readConformanceAttempts(store)).toBeUndefined();

    // Age only the abandoned lock lease. Production code reclaims it; signed state is untouched.
    const lease = nodePath.join(lockPath, 'owner.json');
    const owner = JSON.parse(readFileSync(lease, 'utf8'));
    writeFileSync(lease, JSON.stringify({ ...owner, acquired_at: 0 }));
    const recovered = capture();
    expect(recovered.status, JSON.stringify(recovered.report.errors)).toBe(0);
    const repeated = capture();
    expect(repeated.status).toBe(0);
    expect(repeated.report.data.record_id).toBe(recovered.report.data.record_id);
    const history = readConformanceAttempts(store);
    expect(history?.map(record => record.payload.outcome)).toEqual([
      'passed',
      'unavailable',
      'passed',
    ]);
    expect(history?.[0]).toEqual(original?.[0]);
    expect(history?.at(-1)?.id).toBe(recovered.report.data.record_id);
  } finally {
    rmSync(nodePath.dirname(project), { recursive: true, force: true });
  }
}, 60_000);

it('keeps a failed run until the same target passes and refuses a conflicting receipt ID', async () => {
  const fixture = createRegistrationStatusFixture(undefined, true);
  try {
    // Configure the candidate once. Only the external host observations change between runs.
    installContrastExecutable(fixture, 'valid');
    installRejectedHost(fixture, 'valid');
    const capture = () =>
      runOpenCodeConformance(fixture.environment, {
        projectDirectory: fixture.project,
        runtime: 'CLI',
      });
    const first = await capture();
    expect(first.data).toMatchObject({ conformant: false, capture: { outcome: 'failed' } });
    const runRoot = nodePath.join(fixture.project, CONFORMANCE_RUN_LAYOUT.directory);
    const [bucket] = readdirSync(runRoot);
    assert.ok(bucket);
    const store = {
      directory: nodePath.join(runRoot, bucket),
      headFile: nodePath.join(fixture.profile, CONFORMANCE_RUN_LAYOUT.heads, `${bucket}.json`),
      keyFile: nodePath.join(fixture.profile, CONFORMANCE_RUN_LAYOUT.key),
    };
    const [before] = readConformanceAttempts(store) ?? [];
    assert.ok(before);
    const file = readdirSync(store.directory).find(path => path.endsWith('.json'));
    assert.ok(file);
    const original = readFileSync(nodePath.join(store.directory, file));
    installContrastExecutable(fixture, 'valid');
    const second = await capture();
    expect(second.data).toMatchObject({ conformant: true, capture: { outcome: 'passed' } });
    const history = readConformanceAttempts(store);
    expect(history?.map(row => row.payload.outcome)).toEqual(['failed', 'passed']);
    expect(history?.[0]).toEqual(before);
    const latest = history?.[1];
    assert.ok(latest);
    expect(second.data).toMatchObject({ proof_id: latest.id });
    const publicStatus = (profile: string) => {
      const result = spawnSync(
        'bun',
        [nodePath.resolve('src/cli.ts'), 'status', '--agents=opencode', '--json'],
        {
          cwd: fixture.project,
          env: { ...process.env, ...fixture.environment, OPENCODE_CONFIG_DIR: profile },
          encoding: 'utf8',
          timeout: 30_000,
        },
      );
      expect(result.error).toBeUndefined();
      const surface = JSON.parse(result.stdout).data.surfaces.find(
        (entry: { name: string }) => entry.name === 'opencode',
      );
      return {
        exit: result.status,
        lane: surface.data.runtime_lanes?.CLI,
        activated: surface.data.activated,
        conformant: surface.data.conformant,
      };
    };
    const admitted = publicStatus(fixture.profile);
    expect(admitted.lane.conformant).toBe(true);
    expect(() => publishConformanceAttempt(store, latest.payload, before.id)).toThrow(
      'Conflicting',
    );
    expect(readFileSync(nodePath.join(store.directory, file))).toEqual(original);
    expect(readConformanceAttempts(store)).toEqual(history);
    expect(publicStatus(fixture.profile)).toEqual(admitted);

    const foreign = nodePath.join(fixture.root, 'foreign-profile');
    mkdirSync(foreign);
    expect(
      installOpenCodeProfile(foreign, {
        nativeV2: {
          projectDirectory: fixture.project,
          packageDirectory: fixture.candidate,
          epoch: 'fixture',
        },
      }).state,
    ).toBe('changed');
    const foreignCapture = await runOpenCodeConformance(
      { ...fixture.environment, OPENCODE_CONFIG_DIR: foreign },
      {
        projectDirectory: fixture.project,
        runtime: 'CLI',
      },
    );
    expect(foreignCapture.data).toMatchObject({ conformant: true });
    expect(publicStatus(foreign).lane.conformant).toBe(true);
    const foreignBucket = readdirSync(runRoot).find(name => name !== bucket);
    assert.ok(foreignBucket);
    const foreignDirectory = nodePath.join(runRoot, foreignBucket);
    const foreignRecordFiles = readdirSync(foreignDirectory).filter(name => name.endsWith('.json'));
    expect(foreignRecordFiles).toHaveLength(1);
    const foreignKey = nodePath.join(foreign, CONFORMANCE_RUN_LAYOUT.key);
    const independentKey = readFileSync(foreignKey);
    expect(independentKey.equals(readFileSync(store.keyFile))).toBe(false);
    // Replace the recipient's records and signed head. Its private authority stays local.
    for (const name of foreignRecordFiles) rmSync(nodePath.join(foreignDirectory, name));
    cpSync(store.directory, foreignDirectory, { recursive: true });
    copyFileSync(
      store.headFile,
      nodePath.join(foreign, CONFORMANCE_RUN_LAYOUT.heads, `${foreignBucket}.json`),
    );
    expect(publicStatus(foreign)).toMatchObject({
      exit: 2,
      lane: { conformant: false, activated: false },
    });
    expect(readFileSync(foreignKey)).toEqual(independentKey);

    // The current version's success cannot fill a different target identity.
    const executable = readFileSync(fixture.executable, 'utf8');
    const versionReport = `opencode v${hostReleases.opencode.version}`;
    expect(executable).toContain(versionReport);
    writeFileSync(fixture.executable, executable.replace(versionReport, 'opencode v0.0.0-test'));
    expect(publicStatus(fixture.profile)).toMatchObject({
      exit: 2,
      lane: undefined,
      conformant: false,
      activated: false,
    });
    writeFileSync(fixture.executable, executable);
    expect(publicStatus(fixture.profile)).toEqual(admitted);

    rmSync(store.keyFile);
    expect(publicStatus(fixture.profile)).toMatchObject({
      exit: 2,
      lane: { conformant: false, activated: false },
    });
    expect(existsSync(store.keyFile)).toBe(false);
    expect(readFileSync(nodePath.join(store.directory, file))).toEqual(original);
  } finally {
    removeTemporaryDirectory(fixture.root);
  }
}, 60_000);
