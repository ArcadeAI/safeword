import { execFileSync } from 'node:child_process';
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import nodePath from 'node:path';

import { afterEach, expect, it, vi } from 'vitest';

import { createResult } from '../../src/cli-protocol/result.js';
import * as durable from '../../src/codex-plugin/durable-write.js';
import { completeReviewJob, reviewJobStatus, startReviewJob } from '../../src/review/job.js';
import { evaluateDecisionBriefCompliance } from '../../templates/hooks/lib/quality.js';
import { updateSessionState } from '../../templates/hooks/lib/quality-state.js';
import { spoolDrafts, spoolSiblingPath } from '../../templates/hooks/lib/retro-draft-spool.js';
import { formatReviewStamp } from '../../templates/hooks/lib/review-ledger.js';
import { resolveRunIdentity } from '../../templates/hooks/lib/run-identity.js';
import { initGitRepo, retroDraft } from '../helpers.js';

const { join } = nodePath;
const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
  vi.unstubAllEnvs();
});

function setupReviewProject(root: string) {
  vi.stubEnv('SAFEWORD_CLI_ENTRYPOINT', join(root, 'worker.mjs'));
  vi.stubEnv('SAFEWORD_REVIEW_FOREGROUND_MS', '0');
  writeFileSync(join(root, 'worker.mjs'), 'setTimeout(() => {}, 1500);');
  mkdirSync(join(root, 'features'));
  const session = (id: string) => resolveRunIdentity({ session_id: id }, { runtime: 'claude' });
  const ticket = '.project/tickets/AAA111-first/ticket.md';
  const ledger = '.project/tickets/AAA111-first/test-definitions.md';
  const feature = 'features/first.feature';
  for (const [id, slug] of [
    ['AAA111', 'first'],
    ['BBB222', 'second'],
  ] as const) {
    const dir = join(root, '.project/tickets', `${id}-${slug}`);
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      join(dir, 'ticket.md'),
      `---\nid: ${
        id
      }\nstatus: in_progress\ntype: feature\nphase: scenario-gate\n---\n\n## Work Log\n`,
    );
    writeFileSync(join(dir, 'spec.md'), '# Scope\nReport the result.\n');
    writeFileSync(
      join(dir, 'test-definitions.md'),
      `Feature source: \`features/${slug}.feature\`\n`,
    );
    writeFileSync(
      join(root, 'features', `${slug}.feature`),
      `Feature: ${slug}\n  Scenario: Reviewed example\n    Then the result is shown\n`,
    );
    updateSessionState(root, session(slug), state => {
      state.activeTicket = id;
    });
  }
  async function review(kind: 'quality-review' | 'scenario-gate', verdict = 'approve') {
    const targets = kind === 'scenario-gate' ? [feature] : [feature, ledger];
    const pending = await startReviewJob({
      cwd: root,
      kind,
      targets,
      context: [ticket.replace('ticket.md', 'spec.md'), ticket],
    });
    const id = (pending.data as { review_id: string }).review_id;
    completeReviewJob(
      root,
      id,
      createResult({
        state: verdict === 'approve' ? 'healthy' : 'action_required',
        data: {
          command: 'review run',
          status: verdict === 'approve' ? 'approved' : 'changes_requested',
          author_agent: 'claude',
          actual_reviewer: 'codex',
          reviewer_model: 'fixture-model',
          independence: 'cross-agent',
          reviewer_output: {
            schema_version: 1,
            dispatch_id: 'fixture',
            reviewer_agent: 'codex',
            verdict,
            summary: 'Reviewed.',
            findings:
              verdict === 'approve' ? [] : [{ severity: 'error', message: 'Boundary missing.' }],
            evidence_records: { schema_version: 1, records: [] },
          },
        },
      }),
    );
    if (verdict === 'approve') {
      expect(reviewJobStatus(root, id).data).toMatchObject({ status: 'approved' });
      const phase = kind === 'scenario-gate' ? kind : 'define-behavior';
      appendFileSync(
        join(root, '.project/skill-invocations.log'),
        `now session ${formatReviewStamp(
          `AAA111-first:phase@${phase}`,
          undefined,
          'fixture-model',
          'claude',
          'codex',
          'cross-agent',
          id,
        )}\n`,
      );
    }
    return id;
  }
  return { review, ticket, session };
}

it('only accepts a presented current revision in its own ticket and session', async () => {
  const root = mkdtempSync(join(tmpdir(), 'safeword-handoff-'));
  roots.push(root);
  vi.stubEnv('SAFEWORD_REVIEW_KEY_ROOT', join(root, 'keys'));
  const { review, ticket, session } = setupReviewProject(root);
  const specialist = await review('scenario-gate');
  const { scenarioHandoff } = await import('../../src/review/scenario-handoff.js');
  const act = (action: 'prepare' | 'stop' | 'reply', text = '', who = 'first') =>
    scenarioHandoff(root, session(who), action, text);
  const config = join(root, '.safeword/config.json');
  expect(act('prepare').status).toBe('review-needed');
  writeFileSync(config, JSON.stringify({ reviewGate: ['scenario-gate'] }));
  expect(act('prepare').question).toContain(`Approve scenarios ${specialist}`);
  writeFileSync(config, '{}');
  const general = await review('quality-review');
  const reply = `Approve scenarios ${general}`;
  expect(act('prepare', '', 'second').status).toBe('review-needed');
  const prepared = act('prepare');
  expect(prepared.status).toBe('ready');
  expect(
    evaluateDecisionBriefCompliance(prepared.question ?? '', undefined, {
      substantiveEvidence: 'current-turn-tool',
    }).compliant,
  ).toBe(true);
  expect(act('reply', reply).status).toBe('unbound');
  expect(act('prepare')).toEqual(prepared);
  expect(act('reply', 'Which boundary do we want?').status).toBe('ordinary');
  expect(act('prepare')).toEqual(prepared);
  const original = readFileSync(join(root, ticket), 'utf8');
  appendFileSync(join(root, ticket), 'A product decision changed.\n');
  expect(act('prepare').status).toBe('review-needed');
  writeFileSync(join(root, ticket), original);
  expect(act('prepare')).toEqual(prepared);
  expect(act('stop', prepared.question).status).toBe('presented');
  expect(act('reply', 'Can you explain the boundary?').status).toBe('ordinary');
  expect(act('prepare').status).toBe('outstanding');
  expect(act('reply', reply, 'second').status).toBe('unbound');
  updateSessionState(root, session('first'), state => {
    state.activeTicket = 'BBB222';
  });
  expect(act('reply', reply).status).toBe('unbound');
  updateSessionState(root, session('first'), state => {
    state.activeTicket = 'AAA111';
  });
  appendFileSync(join(root, ticket), 'Changed after presentation.\n');
  expect(act('reply', reply).status).toBe('unbound');
  writeFileSync(join(root, ticket), original);
  const write = durable.writeDurableFile;
  const interrupted = vi
    .spyOn(durable, 'writeDurableFile')
    .mockImplementation((file, content, options) => {
      if (
        file.endsWith('decision.json') &&
        JSON.parse(JSON.parse(String(content)).body).stage === 'accepted'
      )
        throw new Error('Interrupted after ticket rename');
      write(file, content, options);
    });
  try {
    expect(act('reply', reply).status).toBe('unbound');
  } finally {
    interrupted.mockRestore();
  }
  expect(act('prepare').status).toBe('accepted');
  expect(act('reply', reply).status).toBe('accepted');
  expect(act('prepare').status).toBe('accepted');
  expect(readFileSync(join(root, ticket), 'utf8').slice(original.length)).toContain(
    `Specialist ${specialist}, general ${general}.`,
  );
  expect(readFileSync(join(root, ticket), 'utf8').match(/Human decision:/g)).toHaveLength(1);
  expect(reviewJobStatus(root, general).data).toMatchObject({ status: 'stale' });
  await review('scenario-gate', 'request_changes');
  expect(act('prepare').status).toBe('review-needed');
});

it('withholds a stale stamped final status while other review polls and product questions pass', async () => {
  const root = mkdtempSync(join(tmpdir(), 'safeword-final-signoff-'));
  roots.push(root);
  vi.stubEnv('SAFEWORD_REVIEW_KEY_ROOT', join(root, 'keys'));
  const { review, ticket } = setupReviewProject(root);
  const { nativeScenarioEvent } = await import('../../src/review/scenario-handoff.js');
  const shell = (command: string, hookEvent = 'PostToolUse') =>
    nativeScenarioEvent(
      root,
      {
        session_id: 'first',
        hook_event_name: hookEvent,
        tool_name: 'Bash',
        tool_input: { command },
      },
      'claude',
    );
  const status = (id: string) => `safeword review status ${id} --json`;
  const poll = (id: string, hookEvent = 'PostToolUse') => shell(status(id), hookEvent);
  const specialist = await review('scenario-gate');
  expect(poll(specialist).status).toBe('review-needed');
  const general = await review('quality-review');
  expect(poll(general, 'PreToolUse')).toEqual({});
  expect(poll(general).status).toBe('ready');
  appendFileSync(join(root, ticket), 'Edited after stamping.\n');
  expect(shell(`cd . && echo "${status(general)}"`, 'PreToolUse')).toEqual({});
  expect(shell(`cd . && ${status(general)}`, 'PreToolUse').status).toBe('withheld');
  expect(shell(`${status(specialist)} && ${status(general)}`).status).toBe('withheld');
  expect(poll(general, 'PreToolUse').status).toBe('withheld');
  expect(poll(general).status).toBe('withheld');
  expect(poll(specialist).status).toBe('review-needed');
  expect(
    nativeScenarioEvent(
      root,
      {
        session_id: 'first',
        hook_event_name: 'UserPromptSubmit',
        prompt: 'Use the local weekday.',
      },
      'claude',
    ).status,
  ).toBe('ordinary');
});

it('defers a launch-checkout reminder while Claude presents approval in a linked worktree', async () => {
  const sandbox = mkdtempSync(join(tmpdir(), 'safeword-handoff-worktree-'));
  roots.push(sandbox);
  const launch = join(sandbox, 'launch');
  const active = join(sandbox, 'active');
  mkdirSync(launch);
  initGitRepo(launch);
  execFileSync('git', ['-c', 'commit.gpgSign=false', 'commit', '--allow-empty', '-m', 'fixture'], {
    cwd: launch,
  });
  execFileSync('git', ['worktree', 'add', '--quiet', '--detach', active], { cwd: launch });
  for (const project of [launch, active]) {
    mkdirSync(join(project, '.safeword'));
    writeFileSync(join(project, '.safeword/enrolled'), '');
  }

  vi.stubEnv('SAFEWORD_REVIEW_KEY_ROOT', join(sandbox, 'state'));
  vi.stubEnv('XDG_STATE_HOME', join(sandbox, 'state'));
  const { review, ticket } = setupReviewProject(active);
  await review('scenario-gate');
  const general = await review('quality-review');
  spoolDrafts(launch, 'first', [retroDraft('retro:aaaaaaaaaaaa', 'Launch feedback')]);
  const attempts = spoolSiblingPath(launch, 'first', '.filing-attempts');

  const hooks = nodePath.resolve(import.meta.dirname, '../../../../plugin/runtime/hooks');
  function hook(script: string, fields: Record<string, unknown>): string {
    return execFileSync('bun', [join(hooks, script)], {
      cwd: launch,
      env: {
        ...process.env,
        CLAUDE_PROJECT_DIR: launch,
        SAFEWORD_PLUGIN_CLI: join(hooks, '../cli.js'),
      },
      input: JSON.stringify({ ...fields, cwd: active, session_id: 'first' }),
      encoding: 'utf8',
    }).trim();
  }
  const status = () =>
    JSON.parse(
      hook('scenario-handoff.ts', {
        hook_event_name: 'PostToolUse',
        tool_input: { command: `safeword review status ${general}` },
      }),
    ).hookSpecificOutput.additionalContext as string;
  const prepared = status();
  expect(prepared).toContain('**CONFIDENT**');
  const brief = prepared.slice(prepared.indexOf('**CONFIDENT**'));
  const reply = `Approve scenarios ${general}`;
  expect(brief).toContain(reply);
  const stop = (message: string) =>
    hook('stop-retro-filing.ts', {
      hook_event_name: 'Stop',
      last_assistant_message: message,
    });
  expect(stop(brief)).toBe('');
  expect(existsSync(attempts)).toBe(false);
  expect(status()).toContain('already presented');
  expect(
    hook('scenario-handoff.ts', { hook_event_name: 'UserPromptSubmit', prompt: reply }),
  ).toContain('already accepted');
  expect(readFileSync(join(active, ticket), 'utf8').match(/Human decision:/g)).toHaveLength(1);
  expect(status()).toContain('already accepted');

  const reminder = JSON.parse(stop('Approval recorded.'));
  expect(reminder.decision).toBe('block');
  expect(reminder.reason).toContain(join(launch, '.safeword/retro-drafts'));
  expect(JSON.parse(readFileSync(attempts, 'utf8')).attempts).toBe(1);
});
