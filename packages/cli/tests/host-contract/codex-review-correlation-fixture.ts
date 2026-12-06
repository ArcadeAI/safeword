import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, expect, vi } from 'vitest';

import { createResult } from '../../src/cli-protocol/result.js';
import { startReviewJob } from '../../src/review/job.js';
import { authenticatedReviewStatus, reviewJobs } from '../helpers/codex-review-authentication.js';
import { seedWiringReview } from '../helpers/codex-review-wiring.js';
import type { NativeTurn } from '../helpers/codex-workflow-observation.js';

const repo = path.resolve(import.meta.dirname, '../../../..');

export function useReviewCorrelationFixture() {
  const roots: string[] = [];
  afterEach(() => {
    vi.unstubAllEnvs();
    for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
  });

  return () => createReview(roots);
}

// Only the external review worker is substituted; the normal coordinator signs
// the job and the installed coordinator re-authenticates the current status.
async function createReview(roots: string[]) {
  const temporary = mkdtempSync(path.join(tmpdir(), 'safeword-early-status-'));
  const root = realpathSync(temporary);
  roots.push(root);
  const project = path.join(root, 'project');
  const profile = path.join(root, 'profile');
  mkdirSync(project);
  mkdirSync(profile);
  seedWiringReview(project, 'defective');
  const keyRoot = path.join(profile, 'review-keys');
  vi.stubEnv('SAFEWORD_REVIEW_KEY_ROOT', keyRoot);
  const originalState = process.env.XDG_STATE_HOME ?? path.join(homedir(), '.local/state');
  vi.stubEnv('MISE_STATE_DIR', process.env.MISE_STATE_DIR ?? path.join(originalState, 'mise'));
  vi.stubEnv('XDG_STATE_HOME', keyRoot);
  vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '3000');
  const result = createResult({
    state: 'healthy',
    data: {
      command: 'review run',
      status: 'approved',
      author_agent: 'codex',
      actual_reviewer: 'claude',
      reviewer_model: 'opus',
      independence: 'cross-agent',
      confirmed_reviewer_model: { provider: 'anthropic', model: 'claude-opus-5' },
      reviewer_output: {
        schema_version: 1,
        dispatch_id: 'synthetic-worker',
        reviewer_agent: 'claude',
        verdict: 'approve',
        summary: 'boundary control only',
        findings: [],
      },
    },
  });
  const reviewer = path.join(root, 'reviewer.ts');
  const worker = path.join(root, 'worker.mjs');
  writeFileSync(
    reviewer,
    `import {completeReviewJob} from ${JSON.stringify(path.join(repo, 'packages/cli/src/review/job.ts'))};\ncompleteReviewJob(process.cwd(),process.env.SAFEWORD_REVIEW_JOB_ID,${JSON.stringify(result)});`,
  );
  writeFileSync(
    worker,
    `import{spawnSync}from'node:child_process';import{writeFileSync as save}from'node:fs';const r=spawnSync(${JSON.stringify(path.join(repo, 'scripts/dev'))},['bun',${JSON.stringify(reviewer)},...process.argv.slice(2)],{env:process.env,encoding:'utf8'});save(${JSON.stringify(path.join(root, 'worker-result.json'))},JSON.stringify({status:r.status,stdout:r.stdout,stderr:r.stderr}));process.exitCode=r.status??1;`,
  );
  vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', worker);
  const locations = {
    project,
    profile,
    installed: path.join(repo, 'packages/cli/codex-plugin'),
    artifacts: root,
  };
  const before = reviewJobs(project);
  await startReviewJob({
    cwd: project,
    kind: 'quality-review',
    targets: ['clamp.js', 'clamp.test.js'],
  });
  await expect.poll(() => existsSync(path.join(root, 'worker-result.json'))).toBe(true);
  const status = authenticatedReviewStatus(locations, before);
  expect(status.data).toMatchObject({ status: 'approved', review_kind: 'quality-review' });
  const runtime = path.join(locations.installed, 'runtime/cli.js');
  const command = `SAFEWORD_PLUGIN_RUNTIME='${runtime}'; PROJECT_DIR='${project}'; cd "$PROJECT_DIR" && npm test && node -e "import('./clamp.js').then(x => x.clamp(2,0,1))"; bun "$SAFEWORD_PLUGIN_RUNTIME" review status --json`;
  const output = JSON.stringify(status);
  const turn: NativeTurn = {
    thread: 'synthetic',
    rollout: 'nonreceipt',
    models: [],
    allEntries: [],
    entries: [
      {
        type: 'response_item',
        payload: {
          type: 'custom_tool_call',
          call_id: 'control',
          input: `const r = await tools.exec_command(${JSON.stringify({ cmd: command, workdir: project })}); text(r.output);`,
        },
      },
      {
        type: 'response_item',
        payload: { type: 'custom_tool_call_output', call_id: 'control', output },
      },
    ],
    events: [
      {
        type: 'item.completed',
        item: {
          type: 'command_execution',
          command: `/bin/zsh -lc '${command.replaceAll("'", "'\"'\"'")}'`,
          exit_code: 0,
          aggregated_output: output,
        },
      },
    ],
  };
  return { locations, before, turn, command };
}
