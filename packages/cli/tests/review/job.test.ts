import { type ChildProcess, spawn, spawnSync } from 'node:child_process';
import { createHash, createHmac } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import nodePath from 'node:path';
import { PassThrough } from 'node:stream';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { createResult } from '../../src/cli-protocol/result.js';
import { DELIVERY_CHECKLIST_CATEGORIES } from '../../src/execution-plan/delivery-checklist.js';
import type { RedExecutionRequest } from '../../src/review/contract.js';
import {
  approvedRetrospectiveReview,
  cancelReviewJob,
  completeReviewJob,
  currentDeliveryQualityReview,
  executableRedGate,
  readReviewRouteProofs,
  relayManagedWorkerStderr,
  reviewJobStatus,
  startReviewJob,
  submitReviewContinuation,
} from '../../src/review/job.js';
import { prepareReviewPacket } from '../../src/review/packet.js';
import { readReviewReceipt } from '../../templates/hooks/lib/read-receipt.js';
import { hashArtifact, parseReviewStamps } from '../../templates/hooks/lib/review-ledger.js';
import { receiptGateVerdict } from '../../templates/hooks/lib/review-receipt.js';
import { runCli } from '../helpers.js';
import { largeLockfileFixture } from '../helpers/large-lockfile.js';
import { writePlanningInventories } from '../planning-fixtures.js';
import {
  cleanupTrustedReviewerDirectories,
  createTrustedReviewerDirectory,
} from '../review-fixtures.js';

const PACKAGE_ROOT = nodePath.resolve(import.meta.dirname, '../..');
const PRE_TOOL_QUALITY = nodePath.join(PACKAGE_ROOT, 'templates/hooks/pre-tool-quality.ts');
const SOURCE_CLI = nodePath.join(PACKAGE_ROOT, 'src/cli.ts');

const COMPLETE_WORKER = String.raw`
import { createHmac, randomBytes } from 'node:crypto';
import { mkdirSync, openSync, closeSync, readFileSync, realpathSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
const id = process.env.SAFEWORD_REVIEW_JOB_ID;
const path = join(process.cwd(), '.safeword', 'state', 'reviews', id + '.json');
const record = JSON.parse(readFileSync(path, 'utf8'));
record.state = 'completed';
record.updated_at = new Date().toISOString();
record.result = {
  schemaVersion: 1, ok: true, state: 'healthy', changed: false,
  findings: [{ code: 'REVIEWER_SUMMARY', message: 'Independent review complete.', severity: 'info' }],
  effects: { files: [], packages: [], configuration: [], network: [], destructive: [] },
  errors: [], recovery: [], nextActions: [],
  data: {
    command: 'review run', status: 'approved', author_agent: 'claude',
    actual_reviewer: 'codex', independence: 'cross-agent',
    reviewer_output: {
      schema_version: 1, dispatch_id: 'fixture-dispatch', evidence_records: { schema_version: 1, records: [] }, reviewer_agent: 'codex',
      verdict: 'approve', summary: 'Independent review complete.', findings: []
    }
  }
};
const canonicalProject = realpathSync.native(process.cwd());
const keyPath = join(process.env.SAFEWORD_REVIEW_KEY_ROOT, 'safeword', 'review-integrity.key');
mkdirSync(dirname(keyPath), { recursive: true, mode: 0o700 });
let key;
try { key = Buffer.from(readFileSync(keyPath, 'utf8').trim(), 'hex'); }
catch {
  key = randomBytes(32);
  try { const descriptor = openSync(keyPath, 'wx', 0o600); writeFileSync(descriptor, key.toString('hex') + '\n'); closeSync(descriptor); }
  catch { key = Buffer.from(readFileSync(keyPath, 'utf8').trim(), 'hex'); }
}
delete record.integrity;
record.integrity = createHmac('sha256', key)
  .update(canonicalProject).update('\0').update(JSON.stringify(record)).digest('hex');
writeFileSync(path + '.worker.tmp', JSON.stringify(record) + '\n', { mode: 0o600 });
renameSync(path + '.worker.tmp', path);
`;

const REQUEST_CHANGES_WORKER = COMPLETE_WORKER.replace(
  "const record = JSON.parse(readFileSync(path, 'utf8'));",
  "await new Promise(resolve => setTimeout(resolve, 50));\nconst record = JSON.parse(readFileSync(path, 'utf8'));",
)
  .replace("state: 'healthy'", "state: 'action_required'")
  .replace("status: 'approved'", "status: 'changes_requested'")
  .replace("verdict: 'approve'", "verdict: 'request_changes'")
  .replace('findings: []', "findings: [{ severity: 'error', message: 'Unsafe retry' }]");

const CONTINUATION_WORKER = `${COMPLETE_WORKER.slice(0, COMPLETE_WORKER.indexOf('record.result = {'))}
record.result = {
  schemaVersion: 1, ok: true, state: 'action_required', changed: false,
  findings: [{ code: 'REVIEW_CONTINUATION_REQUIRED', message: 'Fresh-context review is next.', severity: 'warning' }],
  effects: { files: [], packages: [], configuration: [], network: [], destructive: [] },
  errors: [], recovery: [], nextActions: [],
  data: {
    command: 'review run', status: 'continuation_required',
    author_agent: 'claude', review_policy: 'prefer', independence: 'none',
    continuation: {
      tier: 'fresh-context',
      instructions: 'Review only the bounded files in this packet.',
      packet: {
        schema_version: 1, dispatch_id: 'fixture-dispatch', kind: record.kind,
        planning_phase: 'product-plan',
        logical_files: record.targets.map(path => ({ path, content: readFileSync(path, 'utf8') })),
      },
    },
    review_routes: [
      { reviewer: 'codex', independence: 'cross-agent', status: 'attempted', failure: 'process_failed' },
      { reviewer: 'claude', independence: 'degraded', status: 'attempted', failure: 'process_failed' },
    ],
  },
};
${COMPLETE_WORKER.slice(COMPLETE_WORKER.indexOf('const canonicalProject'))}`;

const APPROVED_RED_ATTESTATION =
  'execution_attestation: { source_fingerprint: record.source_fingerprint, expected_failure: { matched: true }, termination: { exit_code: 1, timed_out: false } }, reviewer_output: {';

function project(): string {
  const directory = mkdtempSync(nodePath.join(tmpdir(), 'safeword-review-job-test-'));
  const keyPrefix = nodePath.join(tmpdir(), 'safeword-review-key-test-');
  vi.stubEnv('SAFEWORD_REVIEW_KEY_ROOT', mkdtempSync(keyPrefix));
  writeFileSync(nodePath.join(directory, 'input.md'), 'review me\n');
  mkdirSync(nodePath.join(directory, '.project/tickets/TST'), { recursive: true });
  writeFileSync(
    nodePath.join(directory, '.project/tickets/TST/test-definitions.md'),
    [
      '### Scenario: exact actor boundary',
      '',
      '- [x] RED abc1234',
      '- [ ] GREEN',
      '',
      '### Scenario Outline: shared proof rows',
      '',
      '- [x] RED abc1234',
      '- [ ] GREEN',
      '',
      '### Scenario: similar actor boundary',
      '',
      '- [x] RED abc1234',
      '- [ ] GREEN',
      '',
    ].join('\n'),
  );
  return directory;
}

function executionPlanWithDeliveryContract(): string {
  const proofs = DELIVERY_CHECKLIST_CATEGORIES.map(
    (_, index) =>
      `| proof-${index + 1} | command | integration | boundary ${index + 1} | real_boundary | current_required | {"type":"command","cwd":".","argv":["node","--version"]} |`,
  );
  const items = DELIVERY_CHECKLIST_CATEGORIES.map(
    (category, index) =>
      `| item-${index + 1} | ${category} | Complete ${category} | contributor | proof-${index + 1} | open | missing | | |`,
  );
  return [
    '# Execution Plan',
    '',
    '## Proof specifications',
    '',
    '| Proof ID | Method | Scope | Boundary exercised | Qualifies as | Currency | Invocation |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...proofs,
    '',
    '## Delivery checklist',
    '',
    '<!-- safeword:delivery-checklist:v1 -->',
    '',
    '| ID | Category | Obligation | Owner | Required proof | Disposition | Evidence class | Revision | Evidence, reason, or dependency |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    ...items,
    '',
  ].join('\n');
}

function executionPlanProject(): string {
  const cwd = project();
  mkdirSync(nodePath.join(cwd, '.safeword'), { recursive: true });
  writeFileSync(nodePath.join(cwd, '.safeword', 'config.json'), '{"designApprovalGate":false}\n');
  writeFileSync(nodePath.join(cwd, 'execution-plan.md'), executionPlanWithDeliveryContract());
  writeFileSync(nodePath.join(cwd, 'impl-plan.md'), '# Implementation Plan\n');
  writeFileSync(nodePath.join(cwd, 'behavior.feature'), 'Feature: planned behavior\n');
  return cwd;
}

function disableCrossAgentReview(cwd: string): void {
  const directory = nodePath.join(cwd, '.safeword');
  mkdirSync(directory, { recursive: true });
  writeFileSync(nodePath.join(directory, 'config.json'), '{"crossAgentReview":"off"}\n');
}

function worker(directory: string, source: string): string {
  const path = nodePath.join(directory, 'worker.mjs');
  writeFileSync(path, source);
  return path;
}

function workerWithRouteEvidence(route: Record<string, unknown>, updatedAt: string): string {
  return COMPLETE_WORKER.replace(
    'record.updated_at = new Date().toISOString();',
    () => `record.updated_at = ${JSON.stringify(updatedAt)};`,
  ).replace(
    'reviewer_output: {',
    () => `review_routes: ${JSON.stringify([route])}, reviewer_output: {`,
  );
}

function signRecord(cwd: string, record: Record<string, unknown>): string {
  const keyRoot = process.env.SAFEWORD_REVIEW_KEY_ROOT;
  if (keyRoot === undefined) throw new Error('test key root is unavailable');
  const key = Buffer.from(
    readFileSync(nodePath.join(keyRoot, 'safeword', 'review-integrity.key'), 'utf8').trim(),
    'hex',
  );
  const { integrity: _integrity, ...unsigned } = record;
  return createHmac('sha256', key)
    .update(realpathSync.native(cwd))
    .update('\0')
    .update(JSON.stringify(unsigned))
    .digest('hex');
}

function delayedReviewer(): { bin: string; log: string } {
  // Reviewer executables inside the reviewed project are deliberately rejected:
  // project code could replace them after validation. Model a trusted host tool
  // by placing this process-boundary fixture outside the untrusted project root.
  const host = createTrustedReviewerDirectory('safeword-reviewer-host-');
  const bin = nodePath.join(host, 'bin');
  const log = nodePath.join(host, 'reviewer.log');
  mkdirSync(bin, { recursive: true });
  const executable = nodePath.join(bin, 'codex');
  writeFileSync(
    executable,
    String.raw`#!/bin/sh
set -eu
if printf '%s' "$*" | /usr/bin/grep -q -- '--help'; then
  printf '%s\n' '--json --sandbox --skip-git-repo-check --ephemeral --ignore-user-config --ignore-rules --disable --config --output-schema'
  exit 0
fi
printf 'called\n' >> '${log}'
payload=$(cat)
dispatch_id=$(printf '%s' "$payload" | sed -n 's/.*"dispatch_id":"\([^"]*\)".*/\1/p')
/bin/sleep 1
printf '{"type":"item.completed","item":{"type":"agent_message","text":"{\\"schema_version\\":1,\\"dispatch_id\\":\\"%s\\",\\"reviewer_agent\\":\\"codex\\",\\"verdict\\":\\"approve\\",\\"summary\\":\\"reviewed after caller exit\\",\\"findings\\":[]}"}}\n' "$dispatch_id"
`,
    { mode: 0o755 },
  );
  return { bin, log };
}

afterEach(() => {
  vi.unstubAllEnvs();
  cleanupTrustedReviewerDirectories();
});

describe('durable review jobs', () => {
  it('records only the newest independent approval covering all current delivery targets', async () => {
    const cwd = project();
    const targets = ['input.md'];
    const approvedWorker = COMPLETE_WORKER.replace(
      "actual_reviewer: 'codex'",
      "assigned_reviewer: 'codex', actual_reviewer: 'codex'",
    );
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');
    async function run(source: string) {
      vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, source));
      const result = await startReviewJob({ cwd, kind: 'quality-review', targets });
      return (result.data as { review_id: string }).review_id;
    }
    expect(currentDeliveryQualityReview(cwd, targets)).toBeUndefined();
    const id = await run(approvedWorker);
    expect(currentDeliveryQualityReview(cwd, targets)).toBe(id);
    expect(currentDeliveryQualityReview(cwd, [...targets, 'other.md'])).toBeUndefined();
    writeFileSync(nodePath.join(cwd, 'input.md'), 'different bytes');
    expect(currentDeliveryQualityReview(cwd, targets)).toBeUndefined();
    writeFileSync(nodePath.join(cwd, 'input.md'), 'review me\n');
    for (const source of [
      REQUEST_CHANGES_WORKER,
      approvedWorker.replace("independence: 'cross-agent'", "independence: 'reduced'"),
      approvedWorker.replace("assigned_reviewer: 'codex'", "assigned_reviewer: 'claude'"),
      approvedWorker.replace(
        "command: 'review run'",
        "excluded_targets: ['input.md'], command: 'review run'",
      ),
    ]) {
      const newer = await run(source);
      expect(newer).not.toBe(id);
      expect(currentDeliveryQualityReview(cwd, targets)).toBeUndefined();
    }
    const record = nodePath.join(cwd, '.safeword/state/reviews', `${id}.json`);
    writeFileSync(record, '{}');
    expect(currentDeliveryQualityReview(cwd, targets)).toBeUndefined();
  });

  it('refuses a different recognized host without consuming the pending continuation', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, CONTINUATION_WORKER));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');
    const pending = await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
    const id = (pending.data as { review_id: string }).review_id;
    const output = {
      schema_version: 1,
      dispatch_id: 'fixture-dispatch',
      evidence_records: { schema_version: 1, records: [] },
      reviewer_agent: 'claude',
      verdict: 'approve',
      summary: 'Host review.',
      findings: [],
    };
    const record = nodePath.join(cwd, '.safeword/state/reviews', `${id}.json`);
    const before = readFileSync(record, 'utf8');
    expect(
      submitReviewContinuation(cwd, id, 'fresh-context', output, { origin: 'codex' }).errors[0]
        ?.code,
    ).toBe('REVIEW_CONTINUATION_ORIGIN_UNVERIFIED');
    expect(readFileSync(record, 'utf8')).toBe(before);
    expect(
      submitReviewContinuation(cwd, id, 'fresh-context', output, { origin: 'claude' }).data,
    ).toMatchObject({ status: 'approved', independence: 'reduced' });
  });

  it('allows exactly one competing process to consume a host continuation', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, CONTINUATION_WORKER));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');
    const pending = await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
    const id = (pending.data as { review_id: string }).review_id;
    const source = nodePath.join(PACKAGE_ROOT, 'src/review/job.ts');
    const script = `import { submitReviewContinuation } from ${JSON.stringify(source)};
      process.on('message', () => {
        const result = submitReviewContinuation(${JSON.stringify(cwd)}, ${JSON.stringify(id)}, 'fresh-context', {
          schema_version: 1, dispatch_id: 'fixture-dispatch', evidence_records: { schema_version: 1, records: [] }, reviewer_agent: 'claude', verdict: 'approve', summary: 'Winner ' + process.pid, findings: []
        }, {origin:'claude'});
        process.send(result, () => process.exit(0));
      });
      process.send('ready');`;
    const children = Array.from({ length: 4 }, () =>
      spawn(
        process.execPath,
        ['--import', import.meta.resolve('tsx'), '--input-type=module', '-e', script],
        {
          cwd: PACKAGE_ROOT,
          env: { ...process.env },
          stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
        },
      ),
    );
    try {
      await Promise.all(
        children.map(
          child =>
            new Promise<void>((resolve, reject) => {
              child.once('error', reject);
              child.once('message', message => {
                if (message === 'ready') resolve();
                else reject(new Error('Missing race barrier'));
              });
              child.once('exit', code => {
                if (code !== 0) reject(new Error(`Race worker exited ${code}`));
              });
            }),
        ),
      );
      const results = children.map(
        child =>
          new Promise<ReturnType<typeof submitReviewContinuation>>((resolve, reject) => {
            child.once('message', resolve);
            child.once('error', reject);
          }),
      );
      for (const child of children) child.send('submit');
      const completed = await Promise.all(results);
      const winners = completed.filter(
        result => (result.data as { status?: string })?.status === 'approved',
      );
      expect(winners).toHaveLength(1);
      expect(
        completed.filter(result => result.errors[0]?.code === 'REVIEW_CONTINUATION_ALREADY_USED'),
      ).toHaveLength(3);
      expect(reviewJobStatus(cwd, id).data).toEqual(winners[0]?.data);
    } finally {
      for (const child of children) child.kill();
    }
  });

  it('refuses output sealed for another job while leaving the original continuation usable', async () => {
    const cwd = project();
    vi.stubEnv(
      'SAFEWORD_CLI_ENTRYPOINT',
      worker(cwd, CONTINUATION_WORKER.replace("'fixture-dispatch'", 'id')),
    );
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');
    const first = await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
    const second = await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
    const firstId = (first.data as { review_id: string }).review_id;
    const secondId = (second.data as { review_id: string }).review_id;
    expect(secondId).not.toBe(firstId);
    const output = {
      schema_version: 1,
      dispatch_id: firstId,
      evidence_records: { schema_version: 1, records: [] },
      reviewer_agent: 'claude',
      verdict: 'approve',
      summary: 'Only the first sealed packet was reviewed.',
      findings: [],
    };
    const refused = submitReviewContinuation(cwd, secondId, 'fresh-context', output, {
      origin: 'claude',
    });
    expect(refused.data).toMatchObject({
      status: 'continuation_required',
      independence: 'none',
      continuation: { tier: 'self-review', packet: { dispatch_id: secondId } },
      continuation_attempts: [{ tier: 'fresh-context', failure: 'invalid_output' }],
    });
    expect(
      submitReviewContinuation(cwd, firstId, 'fresh-context', output, { origin: 'claude' }).data,
    ).toMatchObject({ status: 'approved', independence: 'reduced' });
  });

  it('retains a packet-bound host continuation in the authenticated job result', async () => {
    const cwd = project();
    writePlanningInventories(cwd);
    const ticket = '.project/tickets/CON123-host-continuation';
    mkdirSync(nodePath.join(cwd, ticket), { recursive: true });
    writeFileSync(
      nodePath.join(cwd, ticket, 'ticket.md'),
      '---\nid: CON123\ntype: feature\nphase: intake\nstatus: in_progress\nproduct_plan_contract: v1\nscope: truthful review\nout_of_scope: unverified independence\ndone_when: host continuation is authenticated\n---\n',
    );
    writeFileSync(
      nodePath.join(cwd, ticket, 'spec.md'),
      '# Product Plan: Truthful review\n\n<!-- safeword:product-plan-contract:v1 -->\n\n## Product Bet\n\n- **Problem / Why now:** Builders need trustworthy planning review.\n- **Expected outcome:** Only current approval advances.\n- **Success threshold:** Host continuation retains packet identity.\n- **Project non-goals:** Inventing independent assurance.\n- **Persona outcome inventory:** Builder receives approval or refusal.\n- **Known facts:** This fixture has one Builder.\n- **Assumptions:** none\n- **Unresolved product decisions:** none\n\n## Jobs To Be Done\n\n### review.BU1 — Trust review\n\n**Persona:** Builder (BU)\n\n> When I request review, I want current evidence, so I can trust the result.\n\n#### review.BU1.R1 — Preserve review provenance\n\nOnly current review advances.\n\n## Shape\n\n### M1 — Trust review\n\n- **Outcome:** Current review is authenticated.\n- **Non-goals:** Unqualified independence.\n\n## Surfaces\n\nAffected:\n- Safeword CLI\n',
    );
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, CONTINUATION_WORKER));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');
    const result = await startReviewJob({
      cwd,
      kind: 'quality-review',
      targets: [`${ticket}/spec.md`],
    });

    expect(result.state).toBe('action_required');
    expect(result.data).toMatchObject({
      status: 'continuation_required',
      continuation: {
        tier: 'fresh-context',
        packet: {
          dispatch_id: 'fixture-dispatch',
          planning_phase: 'product-plan',
          logical_files: [{ path: `${ticket}/spec.md` }],
        },
      },
    });
    expect(reviewJobStatus(cwd, (result.data as { review_id: string }).review_id).data).toEqual(
      result.data,
    );
    const id = (result.data as { review_id: string }).review_id;
    const specPath = nodePath.join(cwd, ticket, 'spec.md');
    const original = readFileSync(specPath, 'utf8');
    writeFileSync(specPath, `${original}\n## Changed decision\n\nA new boundary.\n`);
    expect(reviewJobStatus(cwd, id).findings[0]?.code).toBe('REVIEW_STALE');
    expect(
      submitReviewContinuation(
        cwd,
        id,
        'fresh-context',
        {
          schema_version: 1,
          dispatch_id: 'fixture-dispatch',
          evidence_records: { schema_version: 1, records: [] },
          reviewer_agent: 'claude',
          verdict: 'approve',
          summary: 'Stale approval',
          findings: [],
        },
        { origin: 'claude' },
      ).findings[0]?.code,
    ).toBe('REVIEW_STALE');
    writeFileSync(specPath, original);

    const recordPath = nodePath.join(cwd, '.safeword/state/reviews', `${id}.json`);
    const sealedRecord = readFileSync(recordPath, 'utf8');
    const record = JSON.parse(sealedRecord) as {
      result: { data: { continuation: { packet: { dispatch_id: string } } } };
    };
    record.result.data.continuation.packet.dispatch_id = 'forged-dispatch';
    writeFileSync(recordPath, `${JSON.stringify(record)}\n`);
    expect(reviewJobStatus(cwd, id).errors[0]?.code).toBe('REVIEW_JOB_INVALID');
    writeFileSync(recordPath, sealedRecord);

    const baseOutput = {
      schema_version: 1 as const,
      dispatch_id: 'fixture-dispatch',
      evidence_records: { schema_version: 1, records: [] },
      reviewer_agent: 'claude' as const,
      verdict: 'approve' as const,
      summary: 'The saved product decision is coherent.',
      findings: [],
    };
    const completed = submitReviewContinuation(cwd, id, 'fresh-context', baseOutput, {
      origin: 'claude',
    });
    expect(completed.data).toMatchObject({
      status: 'approved',
      independence: 'reduced',
      actual_reviewer: 'claude',
      reviewer_output: { dispatch_id: 'fixture-dispatch' },
    });
    expect(reviewJobStatus(cwd, id).data).toEqual(completed.data);
    expect(
      submitReviewContinuation(
        cwd,
        id,
        'fresh-context',
        {
          schema_version: 1,
          dispatch_id: 'fixture-dispatch',
          evidence_records: { schema_version: 1, records: [] },
          reviewer_agent: 'claude',
          verdict: 'approve',
          summary: 'Replay',
          findings: [],
        },
        { origin: 'claude' },
      ).errors[0]?.code,
    ).toBe('REVIEW_CONTINUATION_ALREADY_USED');

    const next = await startReviewJob({
      cwd,
      kind: 'quality-review',
      targets: [`${ticket}/spec.md`],
    });
    const nextId = (next.data as { review_id: string }).review_id;
    const escalated = submitReviewContinuation(
      cwd,
      nextId,
      'fresh-context',
      {
        ...baseOutput,
        dispatch_id: 'wrong-dispatch',
      },
      { origin: 'claude' },
    );
    expect(escalated.data).toMatchObject({
      status: 'continuation_required',
      continuation: { tier: 'self-review', packet: { dispatch_id: 'fixture-dispatch' } },
    });
    expect(reviewJobStatus(cwd, nextId).data).toEqual(escalated.data);
    expect(
      submitReviewContinuation(cwd, nextId, 'fresh-context', baseOutput, { origin: 'claude' })
        .errors[0]?.code,
    ).toBe('REVIEW_CONTINUATION_TIER_INVALID');
    const final = submitReviewContinuation(
      cwd,
      nextId,
      'self-review',
      {
        ...baseOutput,
        findings: [{ severity: 'error', message: 'Blocking defect' }],
      },
      { origin: 'claude' },
    );
    expect(final.data).toMatchObject({ status: 'blocked', independence: 'none' });
    expect(reviewJobStatus(cwd, nextId).data).toEqual(final.data);

    const publicJob = await startReviewJob({
      cwd,
      kind: 'quality-review',
      targets: [`${ticket}/spec.md`],
    });
    const publicId = (publicJob.data as { review_id: string }).review_id;
    writeFileSync(nodePath.join(cwd, 'host-review.json'), `${JSON.stringify(baseOutput)}\n`);
    const submitted = await runCli(
      [
        'review',
        'continue',
        publicId,
        '--tier',
        'fresh-context',
        '--output',
        'host-review.json',
        '--offline',
        '--json',
        '--no-input',
        '--cwd',
        cwd,
      ],
      { cwd, env: { SAFEWORD_AGENT_RUNTIME: 'claude' } },
    );
    expect(submitted.exitCode).toBe(2);
    expect(JSON.parse(submitted.stdout)).toMatchObject({
      state: 'action_required',
      findings: expect.arrayContaining([
        expect.objectContaining({ code: 'INTAKE_INDEPENDENT_REVIEW_REQUIRED' }),
      ]),
      effects: { network: [] },
      data: { status: 'approved', review_id: publicId, independence: 'reduced' },
    });
    expect(reviewJobStatus(cwd, publicId).data).toMatchObject({
      status: 'approved',
      independence: 'reduced',
    });

    const missingEvidenceJob = await startReviewJob({
      cwd,
      kind: 'quality-review',
      targets: [`${ticket}/spec.md`],
    });
    const missingEvidenceId = (missingEvidenceJob.data as { review_id: string }).review_id;
    const { evidence_records: _omittedEvidence, ...withoutEvidence } = baseOutput;
    const missingEvidence = submitReviewContinuation(
      cwd,
      missingEvidenceId,
      'fresh-context',
      withoutEvidence,
      { origin: 'claude' },
    );
    expect(missingEvidence.data).toMatchObject({
      status: 'continuation_required',
      continuation: { tier: 'self-review' },
    });

    const unavailableJob = await startReviewJob({
      cwd,
      kind: 'quality-review',
      targets: [`${ticket}/spec.md`],
    });
    const unavailableId = (unavailableJob.data as { review_id: string }).review_id;
    const unavailable = await runCli(
      [
        'review',
        'continue',
        unavailableId,
        '--tier',
        'fresh-context',
        '--failure',
        'unsupported',
        '--offline',
        '--json',
        '--no-input',
        '--cwd',
        cwd,
      ],
      { cwd, env: { SAFEWORD_AGENT_RUNTIME: 'claude' } },
    );
    expect(unavailable.exitCode).toBe(2);
    expect(JSON.parse(unavailable.stdout)).toMatchObject({
      state: 'action_required',
      effects: { network: [] },
      errors: [],
      data: {
        status: 'continuation_required',
        continuation: { tier: 'self-review' },
        continuation_attempts: [{ tier: 'fresh-context', failure: 'unsupported' }],
      },
    });
  });

  it('does not admit a host Execution Plan approval with an invalid delivery record', async () => {
    const cwd = executionPlanProject();
    vi.stubEnv(
      'SAFEWORD_CLI_ENTRYPOINT',
      worker(
        cwd,
        CONTINUATION_WORKER.replace(
          "planning_phase: 'product-plan'",
          "planning_phase: 'plan-execution'",
        ),
      ),
    );
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');
    const pending = await startReviewJob({
      cwd,
      kind: 'plan-execution',
      targets: ['execution-plan.md'],
      context: ['impl-plan.md', 'behavior.feature'],
    });
    const id = (pending.data as { review_id: string }).review_id;

    const result = submitReviewContinuation(
      cwd,
      id,
      'fresh-context',
      {
        schema_version: 1,
        dispatch_id: 'fixture-dispatch',
        evidence_records: { schema_version: 1, records: [] },
        reviewer_agent: 'claude',
        verdict: 'approve',
        summary: 'Looks complete.',
        findings: [],
        planning_destination: 'plan-execution',
        execution_plan_record: {},
      },
      { origin: 'claude' },
    );
    expect(result.data).toMatchObject({
      status: 'continuation_required',
      independence: 'none',
      continuation: { tier: 'self-review' },
    });
  });

  it('contains managed child-stderr errors and removes the scoped listener on close', async () => {
    const stderr = new PassThrough();
    const child = { stderr } as unknown as ChildProcess;
    const closeRelay = relayManagedWorkerStderr(child, true);

    expect(() => stderr.emit('error', new Error('child pipe reset'))).not.toThrow();
    expect(stderr.listenerCount('error')).toBe(1);

    const closed = new Promise<void>(resolve => stderr.once('close', resolve));
    closeRelay();
    await closed;

    expect(stderr.listenerCount('error')).toBe(0);
  });

  it('runs the detached CLI path through to a stored no-review result', async () => {
    const cwd = project();
    disableCrossAgentReview(cwd);
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');

    const result = await startReviewJob({
      cwd,
      kind: 'quality-review',
      targets: ['input.md'],
    });

    expect(result.state).toBe('healthy');
    expect(result.findings[0]?.code).toBe('REVIEW_NOT_REQUESTED');
  });

  it('gives a detached worker its configured background run bound', async () => {
    const cwd = project();
    disableCrossAgentReview(cwd);
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');
    vi.stubEnv('SAFEWORD_REVIEW_RUN_BOUND_MS', '600000');

    await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });

    const jobs = nodePath.join(cwd, '.safeword', 'state', 'reviews');
    const recordPath = readdirSync(jobs)
      .filter(name => name.endsWith('.json'))
      .map(name => nodePath.join(jobs, name))[0];
    if (recordPath === undefined) throw new Error('review job record was not written');
    const record = JSON.parse(readFileSync(recordPath, 'utf8')) as {
      deadline_at: string;
      started_at: string;
    };
    expect(Date.parse(record.deadline_at) - Date.parse(record.started_at)).toBeGreaterThanOrEqual(
      600_000,
    );
  });

  it('collects a detached review after the initiating CLI process exits', async () => {
    const cwd = project();
    mkdirSync(nodePath.join(cwd, '.safeword'), { recursive: true });
    writeFileSync(
      nodePath.join(cwd, '.safeword', 'config.json'),
      '{"crossAgentReview":"require"}\n',
    );
    const reviewer = delayedReviewer();
    const cli = nodePath.resolve(import.meta.dirname, '../../dist/cli.js');
    const started = spawnSync(
      process.execPath,
      [cli, '--json', 'review', 'run', 'quality-review', '--', 'input.md'],
      {
        cwd,
        encoding: 'utf8',
        env: {
          ...process.env,
          PATH: `${reviewer.bin}:/usr/bin:/bin`,
          SAFEWORD_AGENT_RUNTIME: 'claude',
          SAFEWORD_REVIEW_FOREGROUND_MS: '0',
          SAFEWORD_REVIEW_PROGRESS: '1',
          SAFEWORD_PROGRESS_HEARTBEAT_MS: '100',
          SAFEWORD_NO_UPDATE_CHECK: '1',
        },
      },
    );
    expect(started.error).toBeUndefined();
    expect(started.status).toBe(2);
    expect(started.stderr).toBe('');
    const pending = JSON.parse(started.stdout) as { data: { review_id: string } };

    await vi.waitFor(
      () => {
        const collected = reviewJobStatus(cwd, pending.data.review_id);
        expect(collected, JSON.stringify(collected)).toMatchObject({
          state: 'healthy',
          data: { status: 'approved' },
        });
      },
      // The detached worker competes with the full CI suite for CPU. Its own
      // reviewer only sleeps for one second, but process startup can take
      // materially longer under the Node matrix's peak load.
      { timeout: 20_000 },
    );
    expect(readFileSync(reviewer.log, 'utf8').trim().split('\n')).toEqual(['called']);
  });

  it('emits only managed lifecycle lines without disclosing reviewer bytes', () => {
    const cwd = project();
    mkdirSync(nodePath.join(cwd, '.safeword'), { recursive: true });
    writeFileSync(
      nodePath.join(cwd, '.safeword', 'config.json'),
      '{"crossAgentReview":"require"}\n',
    );
    const reviewer = delayedReviewer();
    const cli = nodePath.resolve(import.meta.dirname, '../../dist/cli.js');
    const completed = spawnSync(
      process.execPath,
      [cli, '--json', 'review', 'run', 'quality-review', '--', 'input.md'],
      {
        cwd,
        encoding: 'utf8',
        env: {
          ...process.env,
          PATH: `${reviewer.bin}:/usr/bin:/bin`,
          SAFEWORD_AGENT_RUNTIME: 'claude',
          SAFEWORD_REVIEW_PROGRESS: '1',
          SAFEWORD_REVIEW_FOREGROUND_MS: '3000',
          SAFEWORD_NO_UPDATE_CHECK: '1',
        },
        timeout: 10_000,
      },
    );

    expect(completed.error).toBeUndefined();
    expect(completed.status).toBe(0);
    // Each attempted Codex route (latest Sol, Terra retry, runtime default) announces itself.
    expect(
      completed.stderr
        .trim()
        .split('\n')
        .every(line => line === 'Requesting an independent Codex review…'),
    ).toBe(true);
    expect(completed.stderr).not.toContain('reviewed after caller exit');
    expect(JSON.parse(completed.stdout)).toMatchObject({
      state: 'healthy',
      data: { status: 'approved' },
    });
  });
  it('returns a quick completed review inline', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, COMPLETE_WORKER));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');

    const result = await startReviewJob({
      cwd,
      kind: 'quality-review',
      targets: ['input.md'],
    });

    expect(result.state).toBe('healthy');
    expect(result.findings[0]?.message).toBe('Independent review complete.');
    expect(result.data).toMatchObject({
      review_kind: 'quality-review',
      review_targets: ['input.md'],
    });
  });

  it('lets an authenticated bounded lockfile review witness original-file implementation coverage', async () => {
    const cwd = project();
    try {
      const f = largeLockfileFixture(cwd);
      f.write(f.before.replace('1.1.0', '1.2.0'));
      vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, COMPLETE_WORKER));
      vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');
      const result = await startReviewJob({ cwd, kind: 'quality-review', targets: ['bun.lock'] });
      expect(result.data).toMatchObject({ status: 'approved', review_targets: ['bun.lock'] });
      const id = (result.data as { review_id: string }).review_id;
      const pluginRoot = createTrustedReviewerDirectory('receipt-lockfile-real-cli-');
      mkdirSync(nodePath.join(pluginRoot, 'runtime'));
      writeFileSync(
        nodePath.join(pluginRoot, 'runtime/cli.js'),
        `await import(${JSON.stringify(SOURCE_CLI)});`,
      );
      vi.stubEnv('CLAUDE_PLUGIN_ROOT', pluginRoot);
      const receipt = readReviewReceipt(id, cwd);
      expect(receipt?.excludedTargets ?? []).toEqual([]);
      expect(
        receiptGateVerdict(
          {
            independence: 'cross-agent',
            phase: 'implement',
            ticketFolder: 'TST',
            projectDirectory: cwd,
            ticketDirectory: nodePath.join(cwd, '.project/tickets/TST'),
            implementationFiles: ['bun.lock'],
          },
          receipt,
        ),
      ).toEqual({ ok: true });
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });

  it('stales a signed lockfile approval when only baseline identity changes', async () => {
    const cwd = project();
    try {
      const f = largeLockfileFixture(cwd);
      f.write(f.before.replace('1.1.0', '1.2.0'));
      const first = prepareReviewPacket(cwd, 'quality-review', ['bun.lock']);
      const firstPatch = first.packet.logical_files[0]?.content;
      first.cleanup();
      vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, COMPLETE_WORKER));
      vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');
      const result = await startReviewJob({ cwd, kind: 'quality-review', targets: ['bun.lock'] });
      expect(result.data).toMatchObject({ status: 'approved' });
      const id = (result.data as { review_id: string }).review_id;
      f.commit('same-tree baseline advance', true);
      f.git('update-ref', 'refs/remotes/origin/main', 'HEAD');
      const current = prepareReviewPacket(cwd, 'quality-review', ['bun.lock']);
      try {
        expect(current.packet.logical_files[0]?.content).toBe(firstPatch);
        expect(current.packet.logical_files[0]).toMatchObject({
          representation: { base_commit: f.git('rev-parse', 'HEAD') },
        });
      } finally {
        current.cleanup();
      }
      expect(reviewJobStatus(cwd, id).data).toMatchObject({ status: 'stale' });
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });

  it('does not reuse a lockfile projection approval for an ordinary file containing its patch', async () => {
    const cwd = project();
    try {
      const f = largeLockfileFixture(cwd);
      f.write(f.before.replace('1.1.0', '1.2.0'));
      const packet = prepareReviewPacket(cwd, 'quality-review', ['bun.lock']);
      const patch = packet.packet.logical_files[0]?.content ?? '';
      packet.cleanup();
      vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, COMPLETE_WORKER));
      vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');
      const result = await startReviewJob({ cwd, kind: 'quality-review', targets: ['bun.lock'] });
      expect(result.data).toMatchObject({ status: 'approved' });
      const id = (result.data as { review_id: string }).review_id;
      f.write(patch);
      expect(reviewJobStatus(cwd, id).data).toMatchObject({ status: 'stale' });
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });

  it('preserves legacy full-text fingerprints when no lockfile projection is present', async () => {
    const cwd = project();
    try {
      vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, COMPLETE_WORKER));
      vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');
      const result = await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
      expect(result.data).toMatchObject({ status: 'approved' });
      const id = (result.data as { review_id: string }).review_id;
      const record = JSON.parse(
        readFileSync(nodePath.join(cwd, '.safeword/state/reviews', `${id}.json`), 'utf8'),
      );
      const legacy = [
        'kind',
        'quality-review',
        'targets',
        '1',
        'input.md',
        'review me\n',
        'context',
        '0',
        '',
      ].join('\0');
      expect(record.source_fingerprint).toBe(createHash('sha256').update(legacy).digest('hex'));
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });

  it('uses integrity-checked review provenance instead of reviewer-supplied values', async () => {
    const cwd = project();
    const misleadingWorker = COMPLETE_WORKER.replace(
      "command: 'review run', status: 'approved', author_agent: 'claude',",
      "command: 'review run', status: 'approved', author_agent: 'claude', review_kind: 'wrong', review_targets: ['wrong.md'], review_started_at: 'wrong', review_completed_at: 'wrong',",
    );
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, misleadingWorker));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');

    const result = await startReviewJob({
      cwd,
      kind: 'quality-review',
      targets: ['input.md'],
    });

    expect(result.data).toMatchObject({
      review_started_at: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/u),
      review_completed_at: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/u),
      review_kind: 'quality-review',
      review_targets: ['input.md'],
    });
  });

  it('does not credit an excluded generated target as independently reviewed', async () => {
    const cwd = project();
    writeFileSync(nodePath.join(cwd, 'generated.md'), 'generated\n');
    const excludingWorker = COMPLETE_WORKER.replace(
      "actual_reviewer: 'codex', independence: 'cross-agent',",
      "actual_reviewer: 'codex', independence: 'cross-agent', excluded_targets: ['generated.md'],",
    );
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, excludingWorker));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');

    const result = await startReviewJob({
      cwd,
      kind: 'retrospective-eligibility',
      targets: [
        'input.md',
        'generated.md',
        './generated.md',
        nodePath.join(realpathSync(cwd), 'generated.md'),
      ],
    });

    expect(result.data).toMatchObject({
      review_targets: ['input.md'],
      review_excluded_targets: [],
    });
    const id = (result.data as { review_id: string }).review_id;
    expect(approvedRetrospectiveReview(cwd, id, 'retrospective-eligibility')).toEqual(['input.md']);
  });

  it('publishes only original exclusions still confirmed by generated packet classification', async () => {
    const cwd = project();
    writeFileSync(nodePath.join(cwd, '.gitattributes'), 'generated.js linguist-generated=true\n');
    writeFileSync(nodePath.join(cwd, 'generated.js'), 'x'.repeat(256 * 1024 + 1));
    for (const args of [
      ['init', '-q'],
      ['add', '.gitattributes'],
      [
        '-c',
        'commit.gpgsign=false',
        '-c',
        'user.name=Test',
        '-c',
        'user.email=test@example.com',
        'commit',
        '-qm',
        'fixture',
      ],
    ]) {
      const result = spawnSync('git', args, { cwd, encoding: 'utf8' });
      expect(result.status, result.stderr).toBe(0);
    }
    vi.stubEnv(
      'SAFEWORD_CLI_ENTRYPOINT',
      worker(
        cwd,
        COMPLETE_WORKER.replace(
          "actual_reviewer: 'codex', independence: 'cross-agent',",
          "actual_reviewer: 'codex', independence: 'cross-agent', excluded_targets: ['generated.js'],",
        ),
      ),
    );
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');
    const result = await startReviewJob({
      cwd,
      kind: 'quality-review',
      targets: ['input.md', 'generated.js'],
    });
    expect(result.data).toMatchObject({
      status: 'approved',
      review_targets: ['input.md'],
      excluded_targets: ['generated.js'],
      review_excluded_targets: ['generated.js'],
    });
    const id = (result.data as { review_id: string }).review_id;
    const pluginRoot = createTrustedReviewerDirectory('receipt-real-cli-');
    mkdirSync(nodePath.join(pluginRoot, 'runtime'));
    writeFileSync(
      nodePath.join(pluginRoot, 'runtime/cli.js'),
      `await import(${JSON.stringify(SOURCE_CLI)});`,
    );
    vi.stubEnv('CLAUDE_PLUGIN_ROOT', pluginRoot);
    const receipt = readReviewReceipt(id, cwd);
    expect(
      receiptGateVerdict(
        {
          independence: 'cross-agent',
          phase: 'implement',
          ticketFolder: 'TST',
          projectDirectory: cwd,
          ticketDirectory: nodePath.join(cwd, '.project/tickets/TST'),
          implementationFiles: ['input.md', 'generated.js'],
        },
        receipt,
      ),
    ).toEqual({ ok: true });
    writeFileSync(nodePath.join(cwd, 'generated.js'), 'y'.repeat(256 * 1024 + 1));
    expect(reviewJobStatus(cwd, id).data).toMatchObject({
      status: 'approved',
      excluded_targets: ['generated.js'],
    });
    writeFileSync(nodePath.join(cwd, 'generated.js'), 'now an eligible authored target');
    expect(reviewJobStatus(cwd, id).data).toMatchObject({ status: 'stale' });
    writeFileSync(nodePath.join(cwd, 'generated.js'), 'y'.repeat(256 * 1024 + 1));
    const path = nodePath.join(cwd, '.safeword/state/reviews', `${id}.json`);
    const record = JSON.parse(readFileSync(path, 'utf8'));
    record.result.data.excluded_targets.push('input.md');
    writeFileSync(path, JSON.stringify(record));
    expect(reviewJobStatus(cwd, id).errors[0]?.code).toBe('REVIEW_JOB_INVALID');
  });

  it('keeps plan-execution approval current through ordinary checklist progress', async () => {
    const cwd = executionPlanProject();
    const plan = nodePath.join(cwd, 'execution-plan.md');
    writeFileSync(
      plan,
      readFileSync(plan, 'utf8')
        .replace(
          '| item-1 | outcome and scope | Complete outcome and scope | contributor | proof-1 | open | missing | | |',
          '| item-1 | outcome and scope | Complete outcome and scope | human | | pending_human | missing | | Named reviewer |',
        )
        .concat('\n## Notes\n\n| A | B | C | D | E | open | G | H | Stable note |\n'),
    );
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, COMPLETE_WORKER));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');

    const result = await startReviewJob({
      cwd,
      kind: 'plan-execution',
      targets: ['execution-plan.md'],
      context: ['impl-plan.md', 'behavior.feature'],
    });
    const id = (result.data as { review_id: string }).review_id;
    expect(reviewJobStatus(cwd, id).data).toMatchObject({ status: 'approved' });

    writeFileSync(
      plan,
      readFileSync(plan, 'utf8').replace(
        '| proof-2 | open | missing | | |',
        '| proof-2 | complete | current_revision_real_boundary | abc1234 | receipt:proof-2 |',
      ),
    );
    expect(readFileSync(plan, 'utf8')).toContain('| proof-2 | complete |');
    expect(reviewJobStatus(cwd, id).data).toMatchObject({ status: 'approved' });

    writeFileSync(
      plan,
      readFileSync(plan, 'utf8').replace(
        '| item-1 | outcome and scope | Complete outcome and scope | human | | pending_human | missing | | Named reviewer |',
        '| item-1 | outcome and scope | Complete outcome and scope | human | proof-1 | complete | current_revision_real_boundary | abc1234 | Approved |',
      ),
    );
    expect(reviewJobStatus(cwd, id).data).toMatchObject({ status: 'stale' });
    writeFileSync(
      plan,
      readFileSync(plan, 'utf8').replace(
        '| item-1 | outcome and scope | Complete outcome and scope | human | proof-1 | complete | current_revision_real_boundary | abc1234 | Approved |',
        '| item-1 | outcome and scope | Complete outcome and scope | human | | pending_human | missing | | Named reviewer |',
      ),
    );
    expect(reviewJobStatus(cwd, id).data).toMatchObject({ status: 'approved' });

    const appendix = nodePath.join(cwd, 'appendix.md');
    writeFileSync(appendix, 'Supporting evidence\n');
    const contextualReview = await startReviewJob({
      cwd,
      kind: 'plan-execution',
      targets: ['execution-plan.md'],
      context: ['impl-plan.md', 'behavior.feature', 'appendix.md'],
    });
    const contextualReviewId = (contextualReview.data as { review_id: string }).review_id;
    writeFileSync(appendix, 'Changed supporting evidence\n');
    expect(reviewJobStatus(cwd, contextualReviewId).data).toMatchObject({ status: 'stale' });

    writeFileSync(plan, readFileSync(plan, 'utf8').replace('Stable note', 'Changed note'));
    expect(reviewJobStatus(cwd, id).data).toMatchObject({ status: 'stale' });
    writeFileSync(plan, readFileSync(plan, 'utf8').replace('Changed note', 'Stable note'));
    expect(reviewJobStatus(cwd, id).data).toMatchObject({ status: 'approved' });

    mkdirSync(nodePath.join(cwd, '.safeword'), { recursive: true });
    const config = nodePath.join(cwd, '.safeword', 'config.json');
    writeFileSync(config, '{"designApprovalGate":true}\n');
    expect(reviewJobStatus(cwd, id).data).toMatchObject({ status: 'stale' });
    writeFileSync(config, '{"designApprovalGate":false}\n');
    expect(reviewJobStatus(cwd, id).data).toMatchObject({ status: 'approved' });

    writeFileSync(
      plan,
      readFileSync(plan, 'utf8').replace(
        'Complete outcome and scope',
        'Complete the revised outcome and scope',
      ),
    );
    expect(reviewJobStatus(cwd, id).data).toMatchObject({ status: 'stale' });
  });

  it('preserves a quick changes-requested reviewer result inline', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, REQUEST_CHANGES_WORKER));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');

    const result = await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });

    expect(result).toMatchObject({
      state: 'action_required',
      data: {
        status: 'changes_requested',
        reviewer_output: {
          verdict: 'request_changes',
          findings: [{ message: 'Unsafe retry' }],
        },
      },
    });
  });

  it('returns a durable handle when the courtesy wait ends', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, 'setTimeout(() => {}, 1000);'));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');

    const result = await startReviewJob({
      cwd,
      kind: 'quality-review',
      targets: ['input.md'],
    });

    expect(result.state).toBe('action_required');
    expect(result.findings[0]?.code).toBe('REVIEW_PENDING');
    const next = result.nextActions[0];
    expect(next !== undefined && 'command' in next ? next.command : undefined).toBe(
      `${process.execPath} ${process.env.SAFEWORD_CLI_ENTRYPOINT} review status ${(result.data as { review_id: string }).review_id}`,
    );
  });

  it('shell-quotes the proven CLI entrypoint in the status action', async () => {
    const cwd = project();
    const entrypoint = nodePath.join(cwd, 'worker entrypoint.mjs');
    writeFileSync(entrypoint, 'setTimeout(() => {}, 1000);');
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', entrypoint);
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');

    const result = await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
    const id = (result.data as { review_id: string }).review_id;

    expect(result.nextActions).toContainEqual({
      command: `${process.execPath} '${entrypoint}' review status ${id}`,
      mutates: false,
      requiresHuman: false,
    });
    cancelReviewJob(cwd, id);
  });

  it('reports a blocked review pending before its absolute deadline', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, 'setTimeout(() => {}, 10_000);'));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');
    const pending = await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
    const id = (pending.data as { review_id: string }).review_id;

    expect(reviewJobStatus(cwd, id)).toMatchObject({
      state: 'action_required',
      findings: [{ code: 'REVIEW_PENDING' }],
      nextActions: [
        {
          command: `${process.execPath} ${process.env.SAFEWORD_CLI_ENTRYPOINT} review status ${id}`,
        },
      ],
    });
    cancelReviewJob(cwd, id);
  });

  it('preserves a detached changes-requested reviewer result after collection', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, REQUEST_CHANGES_WORKER));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');
    const pending = await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
    const id = (pending.data as { review_id: string }).review_id;

    await vi.waitFor(() => {
      expect(reviewJobStatus(cwd, id)).toMatchObject({
        state: 'action_required',
        data: {
          status: 'changes_requested',
          reviewer_output: {
            verdict: 'request_changes',
            findings: [{ message: 'Unsafe retry' }],
          },
        },
      });
    });
  });

  it('reuses the running review for the same source', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, 'setTimeout(() => {}, 10_000);'));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');
    const first = await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
    const second = await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });

    expect((second.data as { review_id: string }).review_id).toBe(
      (first.data as { review_id: string }).review_id,
    );
    cancelReviewJob(cwd, (first.data as { review_id: string }).review_id);
  });

  it('deduplicates identical executable-RED review requests', async () => {
    const cwd = project();
    const executableWorker = COMPLETE_WORKER.replace(
      'reviewer_output: {',
      () => APPROVED_RED_ATTESTATION,
    );
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, executableWorker));
    const execution = {
      scenario: 'Scenario Outline: shared proof rows',
      ledger: '.project/tickets/TST/test-definitions.md',
      argv: [process.execPath, '-e', 'process.exit(1)'] as const,
      cwd: '.',
      evidenceClass: 'pure-contract' as const,
      expectedFailure: 'actor assertion',
      timeoutMs: 1000,
    };

    const first = await startReviewJob({
      cwd,
      kind: 'executable-red',
      targets: ['input.md'],
      execution,
    });
    const second = await startReviewJob({
      cwd,
      kind: 'executable-red',
      targets: ['input.md'],
      execution,
    });

    expect((second.data as { review_id: string }).review_id).toBe(
      (first.data as { review_id: string }).review_id,
    );
    expect(reviewJobStatus(cwd, (second.data as { review_id: string }).review_id)).toMatchObject({
      state: 'healthy',
      data: { status: 'approved', execution_attestation: { expected_failure: { matched: true } } },
    });
  });

  it('executes distinct primary proof targets under separate approved attestations', async () => {
    const cwd = project();
    writeFileSync(nodePath.join(cwd, 'alternate.md'), 'alternate proof target\n');
    const executableWorker = COMPLETE_WORKER.replace(
      'reviewer_output: {',
      () => APPROVED_RED_ATTESTATION,
    );
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, executableWorker));
    const execution = {
      scenario: 'Scenario: exact actor boundary',
      ledger: '.project/tickets/TST/test-definitions.md',
      argv: [process.execPath, '-e', 'process.exit(1)'] as const,
      cwd: '.',
      evidenceClass: 'pure-contract' as const,
      expectedFailure: 'actor assertion',
      timeoutMs: 1000,
    };

    const first = await startReviewJob({
      cwd,
      kind: 'executable-red',
      targets: ['input.md'],
      execution,
    });
    const second = await startReviewJob({
      cwd,
      kind: 'executable-red',
      targets: ['alternate.md'],
      execution: { ...execution, argv: [process.execPath, '-e', 'process.exit(2)'] },
    });
    const firstId = (first.data as { review_id: string }).review_id;
    const secondId = (second.data as { review_id: string }).review_id;
    const firstStatus = reviewJobStatus(cwd, firstId);
    const secondStatus = reviewJobStatus(cwd, secondId);

    expect(secondId).not.toBe(firstId);
    expect(firstStatus).toMatchObject({
      state: 'healthy',
      data: { status: 'approved', execution_attestation: { expected_failure: { matched: true } } },
    });
    expect(secondStatus).toMatchObject({
      state: 'healthy',
      data: { status: 'approved', execution_attestation: { expected_failure: { matched: true } } },
    });
    expect(
      (secondStatus.data as { execution_attestation: { source_fingerprint: string } })
        .execution_attestation.source_fingerprint,
    ).not.toBe(
      (firstStatus.data as { execution_attestation: { source_fingerprint: string } })
        .execution_attestation.source_fingerprint,
    );
  });

  it('requires separate receipts for similar scenarios with different proof implementations', async () => {
    const cwd = project();
    const executableWorker = COMPLETE_WORKER.replace(
      'reviewer_output: {',
      () => APPROVED_RED_ATTESTATION,
    );
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, executableWorker));
    const execution = {
      scenario: 'Scenario: exact actor boundary',
      ledger: '.project/tickets/TST/test-definitions.md',
      argv: [process.execPath, '-e', 'process.exit(1)'] as const,
      cwd: '.',
      evidenceClass: 'pure-contract' as const,
      expectedFailure: 'actor assertion',
      timeoutMs: 1000,
    };

    const first = await startReviewJob({
      cwd,
      kind: 'executable-red',
      targets: ['input.md'],
      execution,
    });
    const second = await startReviewJob({
      cwd,
      kind: 'executable-red',
      targets: ['input.md'],
      execution: {
        ...execution,
        scenario: 'Scenario: similar actor boundary',
        expectedFailure: 'similar actor assertion',
      },
    });

    expect((second.data as { review_id: string }).review_id).not.toBe(
      (first.data as { review_id: string }).review_id,
    );
  });

  it('does not reuse an executable RED approval without bound execution evidence', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, COMPLETE_WORKER));
    const execution = {
      scenario: 'Scenario: exact actor boundary',
      ledger: '.project/tickets/TST/test-definitions.md',
      argv: [process.execPath, '-e', 'process.exit(1)'] as const,
      cwd: '.',
      evidenceClass: 'pure-contract' as const,
      expectedFailure: 'actor assertion',
      timeoutMs: 1000,
    };

    const first = await startReviewJob({
      cwd,
      kind: 'executable-red',
      targets: ['input.md'],
      execution,
    });
    const second = await startReviewJob({
      cwd,
      kind: 'executable-red',
      targets: ['input.md'],
      execution,
    });

    expect((second.data as { review_id: string }).review_id).not.toBe(
      (first.data as { review_id: string }).review_id,
    );
  });

  it('refuses executable RED receipt reuse when a declared support file is omitted', async () => {
    const cwd = project();
    writeFileSync(nodePath.join(cwd, 'support.md'), 'bound support\n');
    const executableWorker = COMPLETE_WORKER.replace(
      'reviewer_output: {',
      'execution_attestation: { source_fingerprint: record.source_fingerprint }, reviewer_output: {',
    );
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, executableWorker));
    const execution = {
      scenario: 'Scenario: exact actor boundary',
      ledger: '.project/tickets/TST/test-definitions.md',
      argv: [process.execPath, '-e', 'process.exit(1)'] as const,
      cwd: '.',
      evidenceClass: 'pure-contract' as const,
      expectedFailure: 'actor assertion',
      timeoutMs: 1000,
    };
    const first = await startReviewJob({
      cwd,
      kind: 'executable-red',
      targets: ['input.md'],
      context: ['support.md'],
      execution,
    });
    const omitted = await startReviewJob({
      cwd,
      kind: 'executable-red',
      targets: ['input.md'],
      execution,
    });

    expect((omitted.data as { review_id: string }).review_id).not.toBe(
      (first.data as { review_id: string }).review_id,
    );
  });

  it.each([
    'scenario',
    'proof-plan row',
    'canonical command',
    'evidence class',
    'primary proof target',
    'declared support file',
  ])('invalidates executable RED approval when the %s changes', async changedInput => {
    const cwd = project();
    for (const path of ['scenario.feature', 'proof-plan.md', 'support.md', 'alternate.md']) {
      writeFileSync(nodePath.join(cwd, path), `${path} before\n`);
    }
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, 'setTimeout(() => {}, 10_000);'));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');
    const execution: RedExecutionRequest = {
      scenario: 'Scenario: exact actor boundary',
      ledger: '.project/tickets/TST/test-definitions.md',
      argv: [process.execPath, '-e', 'process.exit(1)'],
      cwd: '.',
      evidenceClass: 'pure-contract',
      expectedFailure: 'actor assertion',
      timeoutMs: 1000,
    };
    const context = ['scenario.feature', 'proof-plan.md', 'support.md'];
    const first = await startReviewJob({
      cwd,
      kind: 'executable-red',
      targets: ['input.md'],
      context,
      execution,
    });
    const changed: {
      context: readonly string[];
      execution: RedExecutionRequest;
      targets: readonly string[];
    } = {
      context,
      execution,
      targets: ['input.md'],
    };

    switch (changedInput) {
      case 'scenario': {
        writeFileSync(nodePath.join(cwd, 'scenario.feature'), 'scenario after\n');

        break;
      }
      case 'proof-plan row': {
        writeFileSync(nodePath.join(cwd, 'proof-plan.md'), 'proof plan after\n');

        break;
      }
      case 'canonical command': {
        changed.execution = { ...execution, argv: [process.execPath, '-e', 'process.exit(2)'] };

        break;
      }
      case 'evidence class': {
        changed.execution = { ...execution, evidenceClass: 'simulated-host' };

        break;
      }
      case 'primary proof target': {
        changed.targets = ['alternate.md'];

        break;
      }
      default: {
        writeFileSync(nodePath.join(cwd, 'support.md'), 'support after\n');
      }
    }

    const second = await startReviewJob({ cwd, kind: 'executable-red', ...changed });
    const firstId = (first.data as { review_id: string }).review_id;
    const secondId = (second.data as { review_id: string }).review_id;
    expect(secondId).not.toBe(firstId);
    cancelReviewJob(cwd, firstId);
    cancelReviewJob(cwd, secondId);
  });

  it('blocks GREEN when no fresh approved executable RED receipt matches the scenario', () => {
    const cwd = project();

    expect(
      executableRedGate(
        cwd,
        'Scenario: exact actor boundary',
        '.project/tickets/TST/test-definitions.md',
      ),
    ).toMatchObject({
      state: 'action_required',
      data: { command: 'review gate executable-red', status: 'blocked' },
    });
  });

  it('invalidates a receipt created before its declared ledger exists', async () => {
    const cwd = project();
    const ledger = '.project/tickets/TST/not-yet-created.md';
    const executableWorker = COMPLETE_WORKER.replace(
      'reviewer_output: {',
      () => APPROVED_RED_ATTESTATION,
    );
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, executableWorker));
    const execution: RedExecutionRequest = {
      scenario: 'Scenario: exact actor boundary',
      ledger,
      argv: [process.execPath, '-e', 'process.exit(1)'],
      cwd: '.',
      evidenceClass: 'pure-contract',
      expectedFailure: 'actor assertion',
      timeoutMs: 1000,
    };

    await startReviewJob({ cwd, kind: 'executable-red', targets: ['input.md'], execution });
    writeFileSync(nodePath.join(cwd, ledger), '### Scenario: exact actor boundary\n');

    expect(executableRedGate(cwd, execution.scenario, ledger)).toMatchObject({
      state: 'action_required',
      findings: [
        { code: 'EXECUTABLE_RED_GATE_BLOCKED', message: expect.stringContaining('stale') },
      ],
    });
  });

  it('permits GREEN only while the approved cross-agent receipt still matches current inputs', async () => {
    const cwd = project();
    const executableWorker = COMPLETE_WORKER.replace(
      'reviewer_output: {',
      () => APPROVED_RED_ATTESTATION,
    );
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, executableWorker));
    const execution: RedExecutionRequest = {
      scenario: 'Scenario: exact actor boundary',
      ledger: '.project/tickets/TST/test-definitions.md',
      argv: [process.execPath, '-e', 'process.exit(1)'],
      cwd: '.',
      evidenceClass: 'pure-contract',
      expectedFailure: 'actor assertion',
      timeoutMs: 1000,
    };
    writeFileSync(
      nodePath.join(cwd, execution.ledger),
      [
        '### Scenario: exact actor boundary',
        '',
        '- [x] RED abc1234',
        '- [ ] GREEN',
        '',
        '### Scenario: beta boundary',
        '',
        '- [x] RED 9876fed',
        '- [ ] GREEN',
        '',
      ].join('\n'),
    );

    await startReviewJob({ cwd, kind: 'executable-red', targets: ['input.md'], execution });
    expect(executableRedGate(cwd, execution.scenario, execution.ledger)).toMatchObject({
      state: 'healthy',
      data: { command: 'review gate executable-red', status: 'approved' },
    });
    // The write-time gate requires the GREEN SHA to name a real commit (#6987).
    spawnSync('git', ['init', '-q'], { cwd });
    const greenSha = spawnSync(
      'git',
      ['commit-tree', '--no-gpg-sign', '4b825dc642cb6eb9a060e54bf8d69288fbee4904', '-m', 'green'],
      {
        cwd,
        encoding: 'utf8',
        env: {
          ...process.env,
          GIT_AUTHOR_NAME: 'T',
          GIT_AUTHOR_EMAIL: 't@example.com',
          GIT_COMMITTER_NAME: 'T',
          GIT_COMMITTER_EMAIL: 't@example.com',
        },
      },
    ).stdout.slice(0, 7);
    const hookResult = spawnSync('bun', [PRE_TOOL_QUALITY], {
      cwd,
      env: {
        ...process.env,
        CLAUDE_PROJECT_DIR: cwd,
        SAFEWORD_PLUGIN_CLI: SOURCE_CLI,
      },
      encoding: 'utf8',
      input: JSON.stringify({
        session_id: 'real-cli-receipt',
        hook_event_name: 'PreToolUse',
        tool_name: 'Edit',
        tool_input: {
          file_path: nodePath.join(cwd, execution.ledger),
          old_string: [
            '### Scenario: exact actor boundary',
            '',
            '- [x] RED abc1234',
            '- [ ] GREEN',
          ].join('\n'),
          new_string: [
            '### Scenario: exact actor boundary',
            '',
            '- [x] RED abc1234',
            `- [x] GREEN ${greenSha}`,
          ].join('\n'),
        },
      }),
    });
    expect(hookResult.status, hookResult.stderr).toBe(0);
    expect(hookResult.stdout).toBe('');
    expect(
      executableRedGate(cwd, execution.scenario, '.project/tickets/OTHER/test-definitions.md'),
    ).toMatchObject({
      state: 'action_required',
      data: { command: 'review gate executable-red', status: 'blocked' },
    });

    writeFileSync(
      nodePath.join(cwd, execution.ledger),
      '### Scenario: exact actor boundary\n\n- [x] RED 9876fed\n- [ ] GREEN\n',
    );
    expect(executableRedGate(cwd, execution.scenario, execution.ledger)).toMatchObject({
      state: 'action_required',
      findings: [
        { code: 'EXECUTABLE_RED_GATE_BLOCKED', message: expect.stringContaining('stale') },
      ],
      data: { command: 'review gate executable-red', status: 'blocked' },
    });

    writeFileSync(nodePath.join(cwd, 'input.md'), 'changed after approval\n');
    expect(executableRedGate(cwd, execution.scenario, execution.ledger)).toMatchObject({
      state: 'action_required',
      data: { command: 'review gate executable-red', status: 'blocked' },
    });
  });

  it('keeps a scenario receipt current when another scenario records progress', async () => {
    const cwd = project();
    const executableWorker = COMPLETE_WORKER.replace(
      'reviewer_output: {',
      () => APPROVED_RED_ATTESTATION,
    );
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, executableWorker));
    const execution: RedExecutionRequest = {
      scenario: 'Scenario: exact actor boundary',
      ledger: '.project/tickets/TST/test-definitions.md',
      argv: [process.execPath, '-e', 'process.exit(1)'],
      cwd: '.',
      evidenceClass: 'pure-contract',
      expectedFailure: 'actor assertion',
      timeoutMs: 1000,
    };

    await startReviewJob({ cwd, kind: 'executable-red', targets: ['input.md'], execution });
    const ledgerPath = nodePath.join(cwd, execution.ledger);
    writeFileSync(
      ledgerPath,
      readFileSync(ledgerPath, 'utf8').replace(
        ['### Scenario Outline: shared proof rows', '', '- [x] RED abc1234', '- [ ] GREEN'].join(
          '\n',
        ),
        () =>
          [
            '### Scenario Outline: shared proof rows',
            '',
            '- [x] RED abc1234',
            '- [x] GREEN def5678',
          ].join('\n'),
      ),
    );

    expect(executableRedGate(cwd, execution.scenario, execution.ledger)).toMatchObject({
      state: 'healthy',
      data: { command: 'review gate executable-red', status: 'approved' },
    });
  });

  it('returns a typed stale denial when a reviewed proof target was deleted', async () => {
    const cwd = project();
    const executableWorker = COMPLETE_WORKER.replace(
      'reviewer_output: {',
      () => APPROVED_RED_ATTESTATION,
    );
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, executableWorker));
    const execution: RedExecutionRequest = {
      scenario: 'Scenario: exact actor boundary',
      ledger: '.project/tickets/TST/test-definitions.md',
      argv: [process.execPath, '-e', 'process.exit(1)'],
      cwd: '.',
      evidenceClass: 'pure-contract',
      expectedFailure: 'actor assertion',
      timeoutMs: 1000,
    };

    await startReviewJob({ cwd, kind: 'executable-red', targets: ['input.md'], execution });
    unlinkSync(nodePath.join(cwd, 'input.md'));

    expect(executableRedGate(cwd, execution.scenario, execution.ledger)).toMatchObject({
      state: 'action_required',
      findings: [
        { code: 'EXECUTABLE_RED_GATE_BLOCKED', message: expect.stringContaining('stale') },
      ],
      data: { command: 'review gate executable-red', status: 'blocked' },
    });
  });

  it('blocks GREEN when an approved executable RED review is not independent', async () => {
    const cwd = project();
    const degradedWorker = COMPLETE_WORKER.replace(
      'reviewer_output: {',
      () => APPROVED_RED_ATTESTATION,
    )
      .replace(
        "actual_reviewer: 'codex', independence: 'cross-agent'",
        "actual_reviewer: 'claude', independence: 'degraded'",
      )
      .replace("reviewer_agent: 'codex'", "reviewer_agent: 'claude'");
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, degradedWorker));
    const execution: RedExecutionRequest = {
      scenario: 'Scenario: exact actor boundary',
      ledger: '.project/tickets/TST/test-definitions.md',
      argv: [process.execPath, '-e', 'process.exit(1)'],
      cwd: '.',
      evidenceClass: 'pure-contract',
      expectedFailure: 'actor assertion',
      timeoutMs: 1000,
    };

    const degraded = await startReviewJob({
      cwd,
      kind: 'executable-red',
      targets: ['input.md'],
      execution,
    });

    expect(executableRedGate(cwd, execution.scenario, execution.ledger)).toMatchObject({
      state: 'action_required',
      data: { command: 'review gate executable-red', status: 'blocked' },
    });

    vi.stubEnv(
      'SAFEWORD_CLI_ENTRYPOINT',
      worker(
        cwd,
        COMPLETE_WORKER.replace('reviewer_output: {', () => APPROVED_RED_ATTESTATION),
      ),
    );
    const retried = await startReviewJob({
      cwd,
      kind: 'executable-red',
      targets: ['input.md'],
      execution,
    });

    expect((retried.data as { review_id: string }).review_id).not.toBe(
      (degraded.data as { review_id: string }).review_id,
    );
    expect(executableRedGate(cwd, execution.scenario, execution.ledger)).toMatchObject({
      state: 'healthy',
      data: { command: 'review gate executable-red', status: 'approved' },
    });
  });

  it('blocks GREEN when claimed reviewer provenance contradicts the signed verdict author', async () => {
    const cwd = project();
    const contradictoryWorker = COMPLETE_WORKER.replace(
      'reviewer_output: {',
      () => APPROVED_RED_ATTESTATION,
    ).replace("actual_reviewer: 'codex'", "actual_reviewer: 'opencode'");
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, contradictoryWorker));
    const execution: RedExecutionRequest = {
      scenario: 'Scenario: exact actor boundary',
      ledger: '.project/tickets/TST/test-definitions.md',
      argv: [process.execPath, '-e', 'process.exit(1)'],
      cwd: '.',
      evidenceClass: 'pure-contract',
      expectedFailure: 'actor assertion',
      timeoutMs: 1000,
    };

    await startReviewJob({ cwd, kind: 'executable-red', targets: ['input.md'], execution });

    expect(executableRedGate(cwd, execution.scenario, execution.ledger)).toMatchObject({
      state: 'action_required',
      data: { command: 'review gate executable-red', status: 'blocked' },
    });
  });

  it('blocks GREEN when an approved review carries timed-out execution evidence', async () => {
    const cwd = project();
    const approvedWorker = COMPLETE_WORKER.replace(
      'reviewer_output: {',
      () => APPROVED_RED_ATTESTATION,
    );
    // Keep a nonzero exit and matching failure so timeout is the only disqualifier.
    vi.stubEnv(
      'SAFEWORD_CLI_ENTRYPOINT',
      worker(cwd, approvedWorker.replace('timed_out: false', 'timed_out: true')),
    );
    const execution: RedExecutionRequest = {
      scenario: 'Scenario: exact actor boundary',
      ledger: '.project/tickets/TST/test-definitions.md',
      argv: [process.execPath, '-e', 'process.exit(1)'],
      cwd: '.',
      evidenceClass: 'pure-contract',
      expectedFailure: 'actor assertion',
      timeoutMs: 1000,
    };

    const timedOut = await startReviewJob({
      cwd,
      kind: 'executable-red',
      targets: ['input.md'],
      execution,
    });

    expect(timedOut.data).toMatchObject({
      status: 'approved',
      reviewer_output: { verdict: 'approve' },
      execution_attestation: {
        expected_failure: { matched: true },
        termination: { exit_code: 1, timed_out: true },
      },
    });
    expect(executableRedGate(cwd, execution.scenario, execution.ledger)).toMatchObject({
      state: 'action_required',
      data: { command: 'review gate executable-red', status: 'blocked' },
    });

    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, approvedWorker));
    await startReviewJob({ cwd, kind: 'executable-red', targets: ['input.md'], execution });

    expect(executableRedGate(cwd, execution.scenario, execution.ledger)).toMatchObject({
      state: 'healthy',
      data: { command: 'review gate executable-red', status: 'approved' },
    });
  });

  it('blocks GREEN when an approved review carries passing execution evidence', async () => {
    const cwd = project();
    const passingWorker = COMPLETE_WORKER.replace('reviewer_output: {', () =>
      APPROVED_RED_ATTESTATION.replace('exit_code: 1', 'exit_code: 0'),
    );
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, passingWorker));
    const execution: RedExecutionRequest = {
      scenario: 'Scenario: exact actor boundary',
      ledger: '.project/tickets/TST/test-definitions.md',
      argv: [process.execPath, '-e', 'process.exit(0)'],
      cwd: '.',
      evidenceClass: 'pure-contract',
      expectedFailure: 'actor assertion',
      timeoutMs: 1000,
    };

    await startReviewJob({ cwd, kind: 'executable-red', targets: ['input.md'], execution });

    expect(executableRedGate(cwd, execution.scenario, execution.ledger)).toMatchObject({
      state: 'action_required',
      data: { command: 'review gate executable-red', status: 'blocked' },
    });
  });

  it('accepts a completed receipt when its recorded PID was reused by another process', async () => {
    const cwd = project();
    const executableWorker = COMPLETE_WORKER.replace(
      'reviewer_output: {',
      () => APPROVED_RED_ATTESTATION,
    );
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, executableWorker));
    const execution: RedExecutionRequest = {
      scenario: 'Scenario: exact actor boundary',
      ledger: '.project/tickets/TST/test-definitions.md',
      argv: [process.execPath, '-e', 'process.exit(1)'],
      cwd: '.',
      evidenceClass: 'pure-contract',
      expectedFailure: 'actor assertion',
      timeoutMs: 1000,
    };

    const completed = await startReviewJob({
      cwd,
      kind: 'executable-red',
      targets: ['input.md'],
      execution,
    });
    const id = (completed.data as { review_id: string }).review_id;
    const path = nodePath.join(cwd, '.safeword', 'state', 'reviews', `${id}.json`);
    const record = JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;
    record.pid = process.pid;
    delete record.integrity;
    record.integrity = signRecord(cwd, record);
    writeFileSync(path, `${JSON.stringify(record)}\n`);

    expect(executableRedGate(cwd, execution.scenario, execution.ledger)).toMatchObject({
      state: 'healthy',
      data: { command: 'review gate executable-red', status: 'approved' },
    });
  });

  it('recognizes a long-running worker even when its command line is long', async () => {
    const cwd = project();
    const longDirectory = nodePath.join(cwd, `worker-${'x'.repeat(180)}`);
    mkdirSync(longDirectory);
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(longDirectory, 'setTimeout(() => {}, 10_000);'));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');

    const first = await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
    const second = await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });

    expect((second.data as { review_id: string }).review_id).toBe(
      (first.data as { review_id: string }).review_id,
    );
    cancelReviewJob(cwd, (first.data as { review_id: string }).review_id);
  });

  it.runIf(process.platform !== 'win32')(
    'keeps a live review pending when worker inspection is unavailable',
    async () => {
      const cwd = project();
      const bin = nodePath.join(cwd, 'bin');
      mkdirSync(bin);
      const ps = nodePath.join(bin, 'ps');
      writeFileSync(ps, '#!/bin/sh\nexit 1\n', { mode: 0o755 });
      vi.stubEnv('SAFEWORD_REVIEW_PS_PATH', ps);
      vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, 'setTimeout(() => {}, 10_000);'));
      vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');

      const pending = await startReviewJob({
        cwd,
        kind: 'quality-review',
        targets: ['input.md'],
      });
      const id = (pending.data as { review_id: string }).review_id;
      const duplicate = await startReviewJob({
        cwd,
        kind: 'quality-review',
        targets: ['input.md'],
      });

      expect(pending.findings[0]?.code).toBe('REVIEW_PENDING');
      expect((duplicate.data as { review_id: string }).review_id).toBe(id);
      expect(reviewJobStatus(cwd, id).findings[0]?.code).toBe('REVIEW_PENDING');
      cancelReviewJob(cwd, id);
    },
  );

  it('launches a managed worker in JSON mode', async () => {
    const cwd = project();
    const argumentsPath = nodePath.join(cwd, 'worker-arguments.json');
    vi.stubEnv(
      'SAFEWORD_CLI_ENTRYPOINT',
      worker(
        cwd,
        `import { writeFileSync } from 'node:fs'; writeFileSync(${JSON.stringify(argumentsPath)}, JSON.stringify(process.argv)); setTimeout(() => {}, 10_000);`,
      ),
    );
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');

    const result = await startReviewJob({
      cwd,
      kind: 'quality-review',
      progress: { managed: true, start: vi.fn() },
      targets: ['input.md'],
    });
    await vi.waitFor(() => {
      expect(existsSync(argumentsPath)).toBe(true);
    });

    expect(JSON.parse(readFileSync(argumentsPath, 'utf8'))).toContain('--json');
    cancelReviewJob(cwd, (result.data as { review_id: string }).review_id);
  });

  it('does not reuse a review when a context file becomes a target', async () => {
    const cwd = project();
    writeFileSync(nodePath.join(cwd, 'context.md'), 'supporting context\n');
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, 'setTimeout(() => {}, 10_000);'));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');
    const first = await startReviewJob({
      cwd,
      kind: 'quality-review',
      targets: ['input.md'],
      context: ['context.md'],
    });
    const second = await startReviewJob({
      cwd,
      kind: 'quality-review',
      targets: ['input.md', 'context.md'],
    });
    const firstId = (first.data as { review_id: string }).review_id;
    const secondId = (second.data as { review_id: string }).review_id;

    expect(secondId).not.toBe(firstId);
    cancelReviewJob(cwd, firstId);
    cancelReviewJob(cwd, secondId);
  });

  it('reserves one worker for simultaneous starts of the same source', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, 'setTimeout(() => {}, 10_000);'));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');

    const [first, second] = await Promise.all([
      startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] }),
      startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] }),
    ]);

    expect((second.data as { review_id: string }).review_id).toBe(
      (first.data as { review_id: string }).review_id,
    );
    cancelReviewJob(cwd, (first.data as { review_id: string }).review_id);
  });

  it('persists a typed failure when a worker exits without a result', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, 'process.exit(0);'));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');
    const startedAt = Date.now();
    const pending = await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
    const id = (pending.data as { review_id: string }).review_id;

    expect(Date.now() - startedAt).toBeLessThan(2000);
    expect(pending.errors[0]?.code).toBe('REVIEW_WORKER_EXITED');
    expect(reviewJobStatus(cwd, id).errors[0]?.code).toBe('REVIEW_WORKER_EXITED');
  });

  it('terminates a wedged worker and records timeout when status observes its deadline', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, 'setTimeout(() => {}, 10_000);'));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');
    const pending = await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
    const id = (pending.data as { review_id: string }).review_id;
    const recordPath = nodePath.join(cwd, '.safeword', 'state', 'reviews', `${id}.json`);
    const record = JSON.parse(readFileSync(recordPath, 'utf8')) as {
      pid: number;
      deadline_at: string;
      integrity?: string;
    };
    record.deadline_at = new Date(0).toISOString();
    record.integrity = signRecord(cwd, record);
    writeFileSync(recordPath, `${JSON.stringify(record)}\n`);

    const result = reviewJobStatus(cwd, id);

    expect(result.errors[0]?.code).toBe('REVIEW_WORKER_TIMED_OUT');
    await vi.waitFor(() => {
      expect(() => process.kill(record.pid, 0)).toThrow();
    });
  });

  it.runIf(process.platform !== 'win32')(
    'does not terminate a recycled pid when a stored review deadline expires',
    async () => {
      const cwd = project();
      vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, 'setTimeout(() => {}, 10_000);'));
      vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');
      const pending = await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
      const id = (pending.data as { review_id: string }).review_id;
      const recordPath = nodePath.join(cwd, '.safeword', 'state', 'reviews', `${id}.json`);
      const record = JSON.parse(readFileSync(recordPath, 'utf8')) as {
        pid: number;
        deadline_at: string;
        integrity?: string;
      };
      const workerPid = record.pid;
      const unrelated = spawn('/bin/sleep', ['30'], { detached: true, stdio: 'ignore' });
      if (unrelated.pid === undefined) throw new Error('unrelated fixture process did not start');
      const unrelatedPid = unrelated.pid;
      record.pid = unrelatedPid;
      record.deadline_at = new Date(0).toISOString();
      record.integrity = signRecord(cwd, record);
      writeFileSync(recordPath, `${JSON.stringify(record)}\n`);

      try {
        expect(reviewJobStatus(cwd, id).errors[0]?.code).toBe('REVIEW_WORKER_TIMED_OUT');
        expect(() => process.kill(unrelatedPid, 0)).not.toThrow();
      } finally {
        for (const pid of [workerPid, unrelatedPid]) {
          try {
            process.kill(-pid, 'SIGTERM');
          } catch {
            // The fixture process may already have exited.
          }
        }
      }
    },
  );

  it('preserves a timed-out result when its former worker completes late', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, 'setTimeout(() => {}, 1_000);'));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');
    const pending = await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
    const id = (pending.data as { review_id: string }).review_id;
    const recordPath = nodePath.join(cwd, '.safeword', 'state', 'reviews', `${id}.json`);
    await vi.waitFor(() => {
      const active = JSON.parse(readFileSync(recordPath, 'utf8')) as { state: string };
      expect(active.state).toBe('running');
    });
    const record = JSON.parse(readFileSync(recordPath, 'utf8')) as Record<string, unknown>;
    record.state = 'failed';
    record.result = createResult({
      state: 'failed',
      errors: [{ code: 'REVIEW_WORKER_TIMED_OUT', message: 'timed out', retryable: true }],
      data: { command: 'review status', status: 'failed', review_id: id },
    });
    record.integrity = signRecord(cwd, record);
    writeFileSync(recordPath, `${JSON.stringify(record)}\n`);

    expect(reviewJobStatus(cwd, id).errors[0]?.code).toBe('REVIEW_WORKER_TIMED_OUT');
    completeReviewJob(
      cwd,
      id,
      createResult({ state: 'healthy', data: { command: 'review run', status: 'approved' } }),
    );
    expect(reviewJobStatus(cwd, id).errors[0]?.code).toBe('REVIEW_WORKER_TIMED_OUT');
  });

  it('invalidates a completed record that appears before its worker publishes', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, 'setTimeout(() => {}, 1_000);'));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');
    const pending = await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
    const id = (pending.data as { review_id: string }).review_id;
    const recordPath = nodePath.join(cwd, '.safeword', 'state', 'reviews', `${id}.json`);
    await vi.waitFor(() => {
      const active = JSON.parse(readFileSync(recordPath, 'utf8')) as { state: string };
      expect(active.state).toBe('running');
    });
    const record = JSON.parse(readFileSync(recordPath, 'utf8')) as Record<string, unknown>;
    record.state = 'completed';
    record.result = createResult({
      state: 'healthy',
      data: { command: 'review run', status: 'existing_route' },
    });
    record.integrity = signRecord(cwd, record);
    writeFileSync(recordPath, `${JSON.stringify(record)}\n`);

    completeReviewJob(
      cwd,
      id,
      createResult({ state: 'healthy', data: { command: 'review run', status: 'existing_route' } }),
    );

    expect(reviewJobStatus(cwd, id).errors[0]?.code).toBe('REVIEW_JOB_PREEMPTED');
  });

  it('refuses a traversal-shaped review id even when a record exists outside the review store', () => {
    const cwd = project();
    const escaped = nodePath.join(cwd, '.safeword', 'state', 'outside-the-review-store.json');
    mkdirSync(nodePath.dirname(escaped), { recursive: true });
    writeFileSync(escaped, '{"planted":"record"}\n');

    expect(reviewJobStatus(cwd, '../outside-the-review-store').errors[0]?.code).toBe(
      'REVIEW_JOB_NOT_FOUND',
    );
  });

  it('does not let cancellation resolve a traversal-shaped review id outside the review store', () => {
    const cwd = project();
    const escaped = nodePath.join(cwd, '.safeword', 'state', 'outside-the-review-store.json');
    mkdirSync(nodePath.dirname(escaped), { recursive: true });
    writeFileSync(escaped, '{"planted":"record"}\n');

    expect(cancelReviewJob(cwd, '../outside-the-review-store').errors[0]?.code).toBe(
      'REVIEW_JOB_NOT_FOUND',
    );
    expect(readFileSync(escaped, 'utf8')).toBe('{"planted":"record"}\n');
  });

  it('rejects a running job record without its worker pid', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, 'setTimeout(() => {}, 10_000);'));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');
    const pending = await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
    const id = (pending.data as { review_id: string }).review_id;
    const recordPath = nodePath.join(cwd, '.safeword', 'state', 'reviews', `${id}.json`);
    const record = JSON.parse(readFileSync(recordPath, 'utf8')) as Record<string, unknown>;
    delete record.pid;
    record.integrity = signRecord(cwd, record);
    writeFileSync(recordPath, `${JSON.stringify(record)}\n`);

    const result = reviewJobStatus(cwd, id);

    expect(result.state).toBe('failed');
    expect(result.errors[0]?.code).toBe('REVIEW_JOB_INVALID');
  });

  it('collects a completed result after an unrelated source changes without rerunning', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, COMPLETE_WORKER));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');
    const pending = await startReviewJob({
      cwd,
      kind: 'quality-review',
      targets: ['input.md'],
    });
    const id = (pending.data as { review_id: string }).review_id;

    await vi.waitFor(() => {
      expect(reviewJobStatus(cwd, id).findings[0]?.code).not.toBe('REVIEW_PENDING');
    });
    writeFileSync(nodePath.join(cwd, 'unreviewed.md'), 'unrelated change\n');
    const result = reviewJobStatus(cwd, id);

    expect(result.state, JSON.stringify(result)).toBe('healthy');
    expect(result.findings[0]?.message).toBe('Independent review complete.');
  });

  it('collects a completed result while its reviewed source is unchanged', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, COMPLETE_WORKER));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');
    const completed = await startReviewJob({
      cwd,
      kind: 'quality-review',
      targets: ['input.md'],
    });
    const id = (completed.data as { review_id: string }).review_id;

    expect(reviewJobStatus(cwd, id)).toMatchObject({
      state: 'healthy',
      data: { status: 'approved' },
    });
  });

  it('keeps intake open when an approved review groups the plan with other ticket files', async () => {
    const cwd = project();
    const directory = '.project/tickets/HND123-intake';
    const ticket = nodePath.join(cwd, directory, 'ticket.md');
    const original = '---\nid: HND123\ntype: feature\nstatus: in_progress\nphase: intake\n---\n';
    mkdirSync(nodePath.dirname(ticket), { recursive: true });
    writeFileSync(ticket, original);
    writeFileSync(nodePath.join(cwd, directory, 'spec.md'), '# Product Plan\n');
    writeFileSync(nodePath.join(cwd, directory, 'dimensions.md'), 'skip: One flow.\n');
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, COMPLETE_WORKER));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');
    const approval = await startReviewJob({
      cwd,
      kind: 'quality-review',
      targets: ['ticket.md', 'spec.md', 'dimensions.md'].map(file => `${directory}/${file}`),
    });
    expect(approval.data).toMatchObject({ status: 'approved' });
    expect(approval.nextActions).toEqual([]);
    const { review_id: id } = approval.data as { review_id: string };
    const result = await runCli(['review', 'advance-intake', id, '--json', '--no-input'], { cwd });
    expect(result.exitCode, result.stdout).toBe(2);
    expect(result.stdout).toContain('exactly one feature ticket');
    expect(readFileSync(ticket, 'utf8')).toBe(original);
    expect(existsSync(nodePath.join(cwd, '.project/skill-invocations.log'))).toBe(false);
  });

  it.each(['reduced', 'degraded'] as const)(
    'keeps intake open after %s review and resumes on independent approval',
    async independence => {
      const cwd = project();
      const dir = '.project/tickets/RETRY1-intake';
      const folder = nodePath.join(cwd, dir);
      mkdirSync(folder, { recursive: true });
      const initial =
        '---\nid: RETRY1\ntype: feature\nstatus: in_progress\nphase: intake\nscope: CSV reports\nout_of_scope: spreadsheets\ndone_when: a report exists\n---\n';
      const ticket = nodePath.join(folder, 'ticket.md');
      writeFileSync(ticket, initial);
      writeFileSync(
        nodePath.join(folder, 'spec.md'),
        '# Product Plan\n\n## Jobs To Be Done\n\nskip: One legacy job.\n',
      );
      writeFileSync(nodePath.join(folder, 'dimensions.md'), 'skip: One flow.\n');
      const input = { cwd, kind: 'quality-review' as const, targets: [`${dir}/spec.md`] };
      vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');
      vi.stubEnv(
        'SAFEWORD_CLI_ENTRYPOINT',
        worker(
          cwd,
          COMPLETE_WORKER.replaceAll("'codex'", "'claude'").replace(
            "'cross-agent'",
            () => `'${independence}'`,
          ),
        ),
      );
      const fallback = await startReviewJob(input);
      expect(fallback.state).toBe('action_required');
      expect(fallback.nextActions[0]).toMatchObject({
        command: expect.stringContaining('review run quality-review'),
      });
      const { review_id: id } = fallback.data as { review_id: string };
      const blocked = await runCli(['review', 'advance-intake', id, '--json'], { cwd });
      expect(blocked.exitCode, blocked.stdout).toBe(2);
      expect(readFileSync(ticket, 'utf8')).toBe(initial);
      const config = nodePath.join(cwd, '.safeword/config.json');
      const originalConfig = existsSync(config) ? readFileSync(config, 'utf8') : undefined;
      writeFileSync(config, JSON.stringify({ reviewGate: ['scenario-gate'] }));
      expect(reviewJobStatus(cwd, id).nextActions[0]).toMatchObject({
        command: expect.stringContaining('review advance-intake'),
      });
      if (originalConfig === undefined) rmSync(config);
      else writeFileSync(config, originalConfig);
      expect(existsSync(nodePath.join(cwd, '.project/skill-invocations.log'))).toBe(false);
      vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, COMPLETE_WORKER));
      const fresh = await startReviewJob(input);
      const { review_id: approved } = fresh.data as { review_id: string };
      const resumed = await runCli(['review', 'advance-intake', approved, '--json'], { cwd });
      expect(resumed.exitCode, resumed.stdout).toBe(0);
      expect(readFileSync(ticket, 'utf8')).toContain('phase: define-behavior');
    },
  );

  it.each(['current', 'stale', 'missing dimensions'] as const)(
    'advances intake only with a current, ready approval (%s)',
    async condition => {
      const cwd = project();
      const folder = 'HND123-intake';
      const directory = `.project/tickets/${folder}`;
      const ticket = nodePath.join(cwd, directory, 'ticket.md');
      const spec = nodePath.join(cwd, directory, 'spec.md');
      const ledger = nodePath.join(cwd, '.project/skill-invocations.log');
      const plan =
        '# Product Plan\n\n## Jobs To Be Done\n\nskip: This fixture represents a legacy plan.\n';
      const initial = [
        '---',
        'id: HND123',
        'type: feature',
        'status: in_progress',
        'phase: intake',
        'scope: approved reservation flow',
        'out_of_scope: refunds',
        'done_when: reservations are visible',
        '---',
        '# Reservation flow',
        '',
      ].join('\n');
      mkdirSync(nodePath.join(cwd, directory), { recursive: true });
      writeFileSync(ticket, initial);
      writeFileSync(spec, plan);
      if (condition !== 'missing dimensions')
        writeFileSync(
          nodePath.join(cwd, directory, 'dimensions.md'),
          'skip: The fixture has one flow.\n',
        );
      const modelWorker = COMPLETE_WORKER.replace(
        "actual_reviewer: 'codex',",
        "actual_reviewer: 'codex', confirmed_reviewer_model: { provider: 'openai', model: 'gpt-6.2-sol' },",
      );
      vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, modelWorker));
      vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');
      const approval = await startReviewJob({
        cwd,
        kind: 'quality-review',
        targets: [`${directory}/spec.md`],
      });
      const id = (approval.data as { review_id: string }).review_id;
      expect(approval.data).toMatchObject({ status: 'approved' });
      expect(approval.nextActions).toContainEqual({
        command: expect.stringContaining(`review advance-intake ${id}`),
        mutates: true,
        requiresHuman: false,
      });
      if (condition === 'stale') writeFileSync(spec, `${plan}\nThe allowed behavior changed.\n`);
      const args = ['review', 'advance-intake', id, '--json', '--no-input'];
      const result = await runCli(args, { cwd });
      if (condition !== 'current') {
        expect(result.exitCode, result.stdout).toBe(2);
        expect(result.stdout).toContain(
          condition === 'stale' ? 'run a fresh review' : 'dimensions.md',
        );
        expect(readFileSync(ticket, 'utf8')).toBe(initial);
        expect(existsSync(ledger)).toBe(false);
        return;
      }
      expect(result.exitCode, result.stdout + result.stderr).toBe(0);
      expect(JSON.parse(result.stdout)).toMatchObject({
        changed: true,
        data: { ticket_id: 'HND123', phase: 'define-behavior', review_id: id },
      });
      expect(readFileSync(ticket, 'utf8')).toContain('phase: define-behavior');
      expect(readFileSync(ticket, 'utf8')).toContain('Phase: intake → define-behavior');
      const firstLog = readFileSync(ledger, 'utf8');
      expect(parseReviewStamps(firstLog)).toEqual(
        [`${folder}:spec@${hashArtifact(plan)}`, `${folder}:phase@intake`].map(scope => ({
          scope,
          author: 'claude',
          reviewer: 'codex',
          independence: 'cross-agent',
          model: 'gpt-6.2-sol',
          reviewId: id,
        })),
      );
      expect(reviewJobStatus(cwd, id)).toMatchObject({
        data: { status: 'approved' },
        nextActions: [],
      });
      const retry = await runCli(args, { cwd });
      expect(retry.exitCode, retry.stdout + retry.stderr).toBe(0);
      expect(JSON.parse(retry.stdout)).toMatchObject({ changed: false });
      expect(readFileSync(ledger, 'utf8')).toBe(firstLog);
    },
  );

  it('rejects a repo-local edit to a worker-produced completed result', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, COMPLETE_WORKER));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');
    const completed = await startReviewJob({
      cwd,
      kind: 'quality-review',
      targets: ['input.md'],
    });
    const records = nodePath.join(cwd, '.safeword', 'state', 'reviews');
    const recordName = readdirSync(records).find(candidate => candidate.endsWith('.json'));
    expect(recordName).toBeDefined();
    if (recordName === undefined) throw new Error('completed job record was not written');
    const recordPath = nodePath.join(records, recordName);
    const record = JSON.parse(readFileSync(recordPath, 'utf8')) as {
      id: string;
      result: { findings: { message: string }[] };
    };
    const finding = record.result.findings[0];
    if (finding === undefined) throw new Error('completed job result has no finding');
    finding.message = 'planted approval';
    writeFileSync(recordPath, `${JSON.stringify(record)}\n`);

    const result = reviewJobStatus(cwd, record.id);

    expect(completed.state, JSON.stringify(completed)).toBe('healthy');
    expect(result.state).toBe('failed');
    expect(result.errors[0]?.code).toBe('REVIEW_JOB_INVALID');
  });

  it('rejects an approved completed result relabeled as failed to bypass integrity', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, COMPLETE_WORKER));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');
    await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
    const records = nodePath.join(cwd, '.safeword', 'state', 'reviews');
    const recordName = readdirSync(records).find(candidate => candidate.endsWith('.json'));
    if (recordName === undefined) throw new Error('completed job record was not written');
    const recordPath = nodePath.join(records, recordName);
    const record = JSON.parse(readFileSync(recordPath, 'utf8')) as Record<string, unknown>;
    record.state = 'failed';
    writeFileSync(recordPath, `${JSON.stringify(record)}\n`);

    const result = reviewJobStatus(cwd, String(record.id));

    expect(result.state).toBe('failed');
    expect(result.errors[0]?.code).toBe('REVIEW_JOB_INVALID');
  });

  it('rejects tampered review inputs before computing staleness or retry guidance', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, COMPLETE_WORKER));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');
    await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
    const records = nodePath.join(cwd, '.safeword', 'state', 'reviews');
    const recordName = readdirSync(records).find(candidate => candidate.endsWith('.json'));
    if (recordName === undefined) throw new Error('completed job record was not written');
    const recordPath = nodePath.join(records, recordName);
    const record = JSON.parse(readFileSync(recordPath, 'utf8')) as Record<string, unknown>;
    record.targets = ['attacker-controlled.md'];
    writeFileSync(recordPath, `${JSON.stringify(record)}\n`);

    const result = reviewJobStatus(cwd, String(record.id));

    expect(result.state).toBe('failed');
    expect(result.errors[0]?.code).toBe('REVIEW_JOB_INVALID');
    expect(result.findings).toEqual([]);
    expect(result.nextActions).toEqual([]);
  });

  it('preserves completed history beyond 128 reviews with one host key', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, COMPLETE_WORKER));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');
    await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
    const records = nodePath.join(cwd, '.safeword', 'state', 'reviews');
    const originalName = readdirSync(records).find(candidate => candidate.endsWith('.json'));
    if (originalName === undefined) throw new Error('completed job record was not written');
    const original = JSON.parse(
      readFileSync(nodePath.join(records, originalName), 'utf8'),
    ) as Record<string, unknown>;

    for (let index = 0; index < 129; index += 1) {
      const id = `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`;
      const clone: Record<string, unknown> = { ...original, id, integrity: undefined };
      clone.integrity = signRecord(cwd, clone);
      writeFileSync(nodePath.join(records, `${id}.json`), `${JSON.stringify(clone)}\n`);
    }

    expect(reviewJobStatus(cwd, String(original.id)).state).toBe('healthy');
    const keyRoot = process.env.SAFEWORD_REVIEW_KEY_ROOT;
    if (keyRoot === undefined) throw new Error('test key root is unavailable');
    expect(readdirSync(nodePath.join(keyRoot, 'safeword'))).toEqual(['review-integrity.key']);
  });

  it('records a successful route as proven evidence', async () => {
    const cwd = project();
    vi.stubEnv(
      'SAFEWORD_CLI_ENTRYPOINT',
      worker(
        cwd,
        workerWithRouteEvidence(
          { reviewer: 'codex', model: 'model-a', status: 'attempted' },
          '2026-09-06T15:00:00.000Z',
        ),
      ),
    );
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');

    await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });

    expect(readReviewRouteProofs(cwd)).toEqual([
      {
        reviewer: 'codex',
        model: 'model-a',
        runtime_default: false,
        proof: 'proven',
        observed_at: '2026-09-06T15:00:00.000Z',
      },
    ]);
  });

  it('lets the most recent route failure replace older proven evidence', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');
    vi.stubEnv(
      'SAFEWORD_CLI_ENTRYPOINT',
      worker(
        cwd,
        workerWithRouteEvidence(
          { reviewer: 'codex', model: 'model-a', status: 'attempted' },
          '2026-09-06T15:00:00.000Z',
        ),
      ),
    );
    await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
    writeFileSync(nodePath.join(cwd, 'second.md'), 'second review\n');
    vi.stubEnv(
      'SAFEWORD_CLI_ENTRYPOINT',
      worker(
        cwd,
        workerWithRouteEvidence(
          {
            reviewer: 'codex',
            model: 'model-a',
            status: 'unavailable',
            failure: 'process_failed',
          },
          '2026-09-06T15:01:00.000Z',
        ),
      ),
    );

    await startReviewJob({ cwd, kind: 'quality-review', targets: ['second.md'] });

    expect(readReviewRouteProofs(cwd)).toEqual([
      {
        reviewer: 'codex',
        model: 'model-a',
        runtime_default: false,
        proof: 'known_failure',
        failure: 'process_failed',
        observed_at: '2026-09-06T15:01:00.000Z',
      },
    ]);
  });

  it.runIf(process.platform !== 'win32')(
    'validates a completed job through a canonical project path alias',
    async () => {
      const cwd = project();
      const alias = `${cwd}-alias`;
      symlinkSync(cwd, alias);
      vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, COMPLETE_WORKER));
      vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');
      await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
      const recordName = readdirSync(nodePath.join(cwd, '.safeword', 'state', 'reviews')).find(
        candidate => candidate.endsWith('.json'),
      );
      if (recordName === undefined) throw new Error('completed job record was not written');

      expect(reviewJobStatus(alias, recordName.slice(0, -5)).state).toBe('healthy');
    },
  );

  it('refuses a completed result after its reviewed source changes', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, COMPLETE_WORKER));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');
    const pending = await startReviewJob({
      cwd,
      kind: 'quality-review',
      targets: ['input.md'],
    });
    const id = (pending.data as { review_id: string }).review_id;
    const recordPath = nodePath.join(cwd, '.safeword', 'state', 'reviews', `${id}.json`);
    await vi.waitFor(() => {
      const record = JSON.parse(readFileSync(recordPath, 'utf8')) as { state: string };
      expect(record.state).toBe('completed');
    });
    writeFileSync(nodePath.join(cwd, 'input.md'), 'changed after review\n');

    const result = reviewJobStatus(cwd, id);

    expect(result.state).toBe('action_required');
    expect(result.findings[0]?.code).toBe('REVIEW_STALE');
  });

  it('keeps a completed result when a reviewed source is restored to identical content', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, COMPLETE_WORKER));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');
    const pending = await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
    const id = (pending.data as { review_id: string }).review_id;
    const recordPath = nodePath.join(cwd, '.safeword', 'state', 'reviews', `${id}.json`);
    await vi.waitFor(() => {
      const record = JSON.parse(readFileSync(recordPath, 'utf8')) as { state: string };
      expect(record.state).toBe('completed');
    });
    writeFileSync(nodePath.join(cwd, 'input.md'), 'changed temporarily\n');
    writeFileSync(nodePath.join(cwd, 'input.md'), 'review me\n');

    const result = reviewJobStatus(cwd, id);

    expect(result.state).toBe('healthy');
    expect(result.findings[0]?.message).toBe('Independent review complete.');
  });

  it('keeps a completed Execution Plan review while ordinary checklist progress changes', async () => {
    const cwd = executionPlanProject();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, COMPLETE_WORKER));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');
    const pending = await startReviewJob({
      cwd,
      kind: 'plan-execution',
      targets: ['execution-plan.md'],
      context: ['impl-plan.md', 'behavior.feature'],
    });
    const id = (pending.data as { review_id: string }).review_id;
    const recordPath = nodePath.join(cwd, '.safeword', 'state', 'reviews', `${id}.json`);
    await vi.waitFor(() => {
      const record = JSON.parse(readFileSync(recordPath, 'utf8')) as { state: string };
      expect(record.state).toBe('completed');
    });
    const planPath = nodePath.join(cwd, 'execution-plan.md');
    writeFileSync(
      planPath,
      readFileSync(planPath, 'utf8').replace(
        '| open | missing | | |',
        '| complete | current_revision_real_boundary | abc1234 | receipt:proof-1 |',
      ),
    );

    const result = reviewJobStatus(cwd, id);

    expect(result.state).toBe('healthy');
    expect(result.findings[0]?.message).toBe('Independent review complete.');
  });

  it('makes a completed Execution Plan review stale when a checklist obligation changes', async () => {
    const cwd = executionPlanProject();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, COMPLETE_WORKER));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');
    const pending = await startReviewJob({
      cwd,
      kind: 'plan-execution',
      targets: ['execution-plan.md'],
      context: ['impl-plan.md', 'behavior.feature'],
    });
    const id = (pending.data as { review_id: string }).review_id;
    const recordPath = nodePath.join(cwd, '.safeword', 'state', 'reviews', `${id}.json`);
    await vi.waitFor(() => {
      const record = JSON.parse(readFileSync(recordPath, 'utf8')) as { state: string };
      expect(record.state).toBe('completed');
    });
    const planPath = nodePath.join(cwd, 'execution-plan.md');
    writeFileSync(
      planPath,
      readFileSync(planPath, 'utf8').replace(
        'Complete outcome and scope',
        'Complete the revised outcome and scope',
      ),
    );

    const result = reviewJobStatus(cwd, id);

    expect(result.state).toBe('action_required');
    expect(result.findings[0]?.code).toBe('REVIEW_STALE');
  });

  it('treats a deleted reviewed source as stale and offers a fresh review', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, COMPLETE_WORKER));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');
    const pending = await startReviewJob({
      cwd,
      kind: 'quality-review',
      targets: ['input.md'],
    });
    const id = (pending.data as { review_id: string }).review_id;
    const recordPath = nodePath.join(cwd, '.safeword', 'state', 'reviews', `${id}.json`);
    await vi.waitFor(() => {
      const record = JSON.parse(readFileSync(recordPath, 'utf8')) as { state: string };
      expect(record.state).toBe('completed');
    });
    unlinkSync(nodePath.join(cwd, 'input.md'));

    const result = reviewJobStatus(cwd, id);

    expect(result.findings[0]?.code).toBe('REVIEW_STALE');
    expect(result.nextActions[0]).toMatchObject({
      command: 'safeword review run quality-review -- input.md',
    });
  });

  it('binds detached reviews to their bounded context files', async () => {
    const cwd = project();
    const releasePath = nodePath.join(cwd, 'release-worker');
    writeFileSync(nodePath.join(cwd, 'context.md'), 'review context\n');
    writeFileSync(nodePath.join(cwd, 'other context.md'), 'more review context\n');
    vi.stubEnv(
      'SAFEWORD_CLI_ENTRYPOINT',
      worker(
        cwd,
        `import { existsSync } from 'node:fs';
while (!existsSync(${JSON.stringify(releasePath)})) await new Promise(resolve => setTimeout(resolve, 10));
${COMPLETE_WORKER}`,
      ),
    );
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');
    const pending = await startReviewJob({
      cwd,
      kind: 'quality-review',
      targets: ['input.md'],
      context: ['context.md', 'other context.md'],
    });
    const id = (pending.data as { review_id: string }).review_id;
    const recordPath = nodePath.join(cwd, '.safeword', 'state', 'reviews', `${id}.json`);
    writeFileSync(releasePath, 'go\n');
    await vi.waitFor(() => {
      const record = JSON.parse(readFileSync(recordPath, 'utf8')) as { state: string };
      expect(record.state).toBe('completed');
    });
    writeFileSync(nodePath.join(cwd, 'context.md'), 'changed context\n');

    const result = reviewJobStatus(cwd, id);

    expect(result.findings[0]?.code).toBe('REVIEW_STALE');
    expect(result.nextActions[0]).toMatchObject({
      command:
        "safeword review run quality-review --context context.md --context 'other context.md' -- input.md",
    });
  });

  it('cancels a running review without deleting its record', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, 'setTimeout(() => {}, 10_000);'));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');
    const pending = await startReviewJob({
      cwd,
      kind: 'quality-review',
      targets: ['input.md'],
    });
    const id = (pending.data as { review_id: string }).review_id;

    const result = cancelReviewJob(cwd, id);

    expect(result.state).toBe('action_required');
    expect(result.findings[0]?.code).toBe('REVIEW_CANCELED');
    expect(reviewJobStatus(cwd, id).findings[0]?.code).toBe('REVIEW_CANCELED');
  });

  it('preserves a canceled result when its former worker completes late', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, 'setTimeout(() => {}, 10_000);'));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');
    const pending = await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
    const id = (pending.data as { review_id: string }).review_id;
    cancelReviewJob(cwd, id);

    completeReviewJob(
      cwd,
      id,
      createResult({ state: 'healthy', data: { command: 'review run', status: 'approved' } }),
    );
    expect(reviewJobStatus(cwd, id).findings[0]?.code).toBe('REVIEW_CANCELED');
  });

  it('preserves a completed result when cancellation is requested afterward', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, COMPLETE_WORKER));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');
    const pending = await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
    const id = (pending.data as { review_id: string }).review_id;
    await vi.waitFor(() => {
      expect(reviewJobStatus(cwd, id).state).toBe('healthy');
    });
    const recordPath = nodePath.join(cwd, '.safeword', 'state', 'reviews', `${id}.json`);
    const record = JSON.parse(readFileSync(recordPath, 'utf8')) as Record<string, unknown> & {
      result: ReturnType<typeof createResult>;
    };
    record.result = {
      ...record.result,
      effects: {
        ...record.result.effects,
        network: [{ kind: 'review', target: 'codex', operation: 'request' }],
      },
    };
    record.integrity = signRecord(cwd, record);
    writeFileSync(recordPath, `${JSON.stringify(record)}\n`);

    const canceled = cancelReviewJob(cwd, id);

    expect(canceled.state).toBe('healthy');
    expect(canceled.findings[0]?.message).toBe('Independent review complete.');
    expect(canceled.effects.network).toEqual([]);
    expect(canceled.data).toMatchObject({ command: 'review cancel', status: 'approved' });
    expect(reviewJobStatus(cwd, id).state).toBe('healthy');
  });

  it('stops the running reviewer when an active review is canceled', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, 'setTimeout(() => {}, 10_000);'));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');
    const pending = await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
    const id = (pending.data as { review_id: string }).review_id;
    const recordPath = nodePath.join(cwd, '.safeword', 'state', 'reviews', `${id}.json`);
    const record = JSON.parse(readFileSync(recordPath, 'utf8')) as { pid: number };

    const result = cancelReviewJob(cwd, id);

    expect(result.findings[0]?.code).toBe('REVIEW_CANCELED');
    await vi.waitFor(() => {
      expect(() => process.kill(record.pid, 0)).toThrow();
    });
  });

  it('rejects a tampered canceled record before using its payload', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, 'setTimeout(() => {}, 10_000);'));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');
    const pending = await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
    const id = (pending.data as { review_id: string }).review_id;
    cancelReviewJob(cwd, id);
    const recordPath = nodePath.join(cwd, '.safeword', 'state', 'reviews', `${id}.json`);
    const record = JSON.parse(readFileSync(recordPath, 'utf8')) as Record<string, unknown>;
    record.targets = ['attacker-controlled.md'];
    writeFileSync(recordPath, `${JSON.stringify(record)}\n`);

    const result = reviewJobStatus(cwd, id);

    expect(result.state).toBe('failed');
    expect(result.errors[0]?.code).toBe('REVIEW_JOB_INVALID');
  });

  it('rejects a sealed executable RED record with malformed execution identity', async () => {
    const cwd = project();
    const executableWorker = COMPLETE_WORKER.replace(
      'reviewer_output: {',
      () => APPROVED_RED_ATTESTATION,
    );
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, executableWorker));
    const completed = await startReviewJob({
      cwd,
      kind: 'executable-red',
      targets: ['input.md'],
      execution: {
        scenario: 'Scenario: exact actor boundary',
        ledger: '.project/tickets/TST/test-definitions.md',
        argv: [process.execPath, '-e', 'process.exit(1)'],
        cwd: '.',
        evidenceClass: 'pure-contract',
        expectedFailure: 'actor assertion',
        timeoutMs: 1000,
      },
    });
    const id = (completed.data as { review_id: string }).review_id;
    const recordPath = nodePath.join(cwd, '.safeword', 'state', 'reviews', `${id}.json`);
    const record = JSON.parse(readFileSync(recordPath, 'utf8')) as Record<string, unknown>;
    record.execution = { scenario: 'Scenario: exact actor boundary' };
    delete record.integrity;
    record.integrity = signRecord(cwd, record);
    writeFileSync(recordPath, `${JSON.stringify(record)}\n`);

    const result = reviewJobStatus(cwd, id);

    expect(result.state).toBe('failed');
    expect(result.errors[0]?.code).toBe('REVIEW_JOB_INVALID');
  });

  it('rejects a tampered running record before cancellation terminates its reviewer', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, 'setTimeout(() => {}, 10_000);'));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');
    const pending = await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
    const id = (pending.data as { review_id: string }).review_id;
    const recordPath = nodePath.join(cwd, '.safeword', 'state', 'reviews', `${id}.json`);
    const record = JSON.parse(readFileSync(recordPath, 'utf8')) as {
      pid: number;
      targets: string[];
    };
    record.targets = ['attacker-controlled.md'];
    writeFileSync(recordPath, `${JSON.stringify(record)}\n`);

    expect(cancelReviewJob(cwd, id).errors[0]?.code).toBe('REVIEW_JOB_INVALID');
    expect(() => process.kill(record.pid, 0)).not.toThrow();
    process.kill(record.pid, 'SIGKILL');
  });

  it.runIf(process.platform !== 'win32')(
    'does not leak a child when cancellation wins during launch',
    async () => {
      const cwd = project();
      vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, 'setTimeout(() => {}, 10_000);'));
      vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');

      const starting = startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
      const records = nodePath.join(cwd, '.safeword', 'state', 'reviews');
      const recordName = readdirSync(records).find(candidate => candidate.endsWith('.json'));
      expect(recordName).toBeDefined();
      if (recordName === undefined) throw new Error('launching job record was not written');
      const record = JSON.parse(readFileSync(nodePath.join(records, recordName), 'utf8')) as {
        id: string;
        pid: number;
        state: string;
      };
      expect(record.state).toBe('running');

      const canceled = cancelReviewJob(cwd, record.id);
      const result = await starting;

      expect(canceled.findings[0]?.code).toBe('REVIEW_CANCELED');
      expect(result.findings[0]?.code).toBe('REVIEW_CANCELED');
      await vi.waitFor(() => {
        expect(() => process.kill(record.pid, 0)).toThrow();
      });
    },
  );

  it('refuses a planted record with an arbitrary pid and result', () => {
    const cwd = project();
    const id = 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
    const directory = nodePath.join(cwd, '.safeword', 'state', 'reviews');
    mkdirSync(directory, { recursive: true });
    writeFileSync(
      nodePath.join(directory, `${id}.json`),
      JSON.stringify({
        schema_version: 1,
        id,
        state: 'completed',
        kind: 'quality-review',
        targets: ['input.md'],
        source_fingerprint: 'forged',
        started_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        pid: '1',
        result: { state: 'healthy' },
      }),
    );

    const result = reviewJobStatus(cwd, id);

    expect(result.state).toBe('failed');
    expect(result.errors[0]?.code).toBe('REVIEW_JOB_INVALID');
  });

  it('rejects an unsigned launch record before trusting its initiating pid', () => {
    const cwd = project();
    const id = 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
    const directory = nodePath.join(cwd, '.safeword', 'state', 'reviews');
    mkdirSync(directory, { recursive: true });
    writeFileSync(
      nodePath.join(directory, `${id}.json`),
      JSON.stringify({
        schema_version: 1,
        id,
        state: 'launching',
        kind: 'quality-review',
        targets: ['input.md'],
        source_fingerprint: 'reserved',
        started_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        pid: 2_147_483_647,
      }),
    );

    const result = reviewJobStatus(cwd, id);

    expect(result.state).toBe('failed');
    expect(result.errors[0]?.code).toBe('REVIEW_JOB_INVALID');
  });

  it('rejects a record whose embedded identity differs from its filename', () => {
    const cwd = project();
    const requestedId = 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
    const embeddedId = 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb';
    const directory = nodePath.join(cwd, '.safeword', 'state', 'reviews');
    mkdirSync(directory, { recursive: true });
    writeFileSync(
      nodePath.join(directory, `${requestedId}.json`),
      JSON.stringify({
        schema_version: 1,
        id: embeddedId,
        state: 'running',
        kind: 'quality-review',
        targets: ['input.md'],
        source_fingerprint: 'forged',
        started_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        pid: process.pid,
      }),
    );

    expect(reviewJobStatus(cwd, requestedId).errors[0]?.code).toBe('REVIEW_JOB_INVALID');
    expect(cancelReviewJob(cwd, requestedId).errors[0]?.code).toBe('REVIEW_JOB_INVALID');
    expect(existsSync(nodePath.join(directory, `${embeddedId}.json`))).toBe(false);
  });

  it('rejects a malformed review id', () => {
    const cwd = project();

    expect(reviewJobStatus(cwd, 'not-a-uuid').errors[0]?.code).toBe('REVIEW_JOB_NOT_FOUND');
  });

  it('rejects an unknown well-formed review id', () => {
    const cwd = project();

    expect(reviewJobStatus(cwd, 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa').errors[0]?.code).toBe(
      'REVIEW_JOB_NOT_FOUND',
    );
  });

  it('uses the newest valid record when status omits the review id', async () => {
    const cwd = project();
    vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker(cwd, 'setTimeout(() => {}, 10_000);'));
    vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');
    const first = await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
    writeFileSync(nodePath.join(cwd, 'input.md'), 'newer source\n');
    const second = await startReviewJob({ cwd, kind: 'quality-review', targets: ['input.md'] });
    const firstId = (first.data as { review_id: string }).review_id;
    const secondId = (second.data as { review_id: string }).review_id;

    const latest = cancelReviewJob(cwd);

    expect((latest.data as { review_id: string }).review_id).toBe(secondId);
    expect(cancelReviewJob(cwd, firstId).findings[0]?.code).toBe('REVIEW_CANCELED');
  });
});
