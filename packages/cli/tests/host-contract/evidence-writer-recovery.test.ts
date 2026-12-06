import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import nodePath from 'node:path';

import { expect, it } from 'vitest';

import { readConformanceAttempts } from '../../src/host-contract/conformance-run.js';
import { CONFORMANCE_RUN_LAYOUT } from '../../src/schema.js';
import { acquireProfileLock, releaseProfileLock } from '../../src/utils/profile-lock.js';
import { checkOwners, ownerGit, seedOwnerHistory } from '../helpers/committed-owners.js';
import { createContractRepoFixture } from '../helpers/contract-repo-fixture.js';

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
