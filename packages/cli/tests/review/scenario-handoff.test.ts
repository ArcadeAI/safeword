import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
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
import { expectHookAllow, expectHookDeny, initGitRepo, retroDraft } from '../helpers.js';

const { join } = nodePath;
const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
  vi.unstubAllEnvs();
});

function runScenarioPhaseGate(root: string, ticket: string) {
  const plugin = mkdtempSync(join(tmpdir(), 'safeword-test-plugin-'));
  roots.push(plugin);
  mkdirSync(join(plugin, 'runtime'), { recursive: true });
  writeFileSync(
    join(plugin, 'runtime/cli.js'),
    `import ${JSON.stringify(nodePath.resolve(__dirname, '../../dist/cli.js'))};`,
  );
  return spawnSync(
    'bun',
    [nodePath.resolve(__dirname, '../../templates/hooks/pre-tool-quality.ts')],
    {
      cwd: root,
      input: JSON.stringify({
        tool_name: 'Edit',
        tool_input: {
          file_path: join(root, ticket),
          old_string: 'phase: scenario-gate',
          new_string: 'phase: plan-implementation',
        },
      }),
      encoding: 'utf8',
      env: {
        ...process.env,
        CLAUDE_PROJECT_DIR: root,
        CLAUDE_PLUGIN_ROOT: plugin,
        CLAUDE_SESSION_ID: 'first',
      },
    },
  );
}

function setupReviewProject(root: string, contextStyle = 'relative') {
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
  const ticketContext = {
    relative: ticket,
    absolute: join(realpathSync(root), ticket),
    symlink: join(realpathSync(root), ticket),
    target: ticket,
    dot: `./${ticket}`,
  };
  function reviewPacket(kind: 'quality-review' | 'scenario-gate') {
    const targets =
      kind === 'scenario-gate'
        ? [feature]
        : [feature, ledger, ...(contextStyle === 'target' ? [ticket] : [])];
    const contexts = [ticket.replace('ticket.md', 'spec.md')];
    if (kind === 'scenario-gate' || contextStyle !== 'target')
      contexts.push(ticketContext[contextStyle as keyof typeof ticketContext]);
    return { targets, context: contexts };
  }
  async function review(kind: 'quality-review' | 'scenario-gate', verdict = 'approve') {
    const pending = await startReviewJob({ cwd: root, kind, ...reviewPacket(kind) });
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

it.each(['relative', 'absolute', 'dot', 'symlink', 'target'])(
  'only accepts a presented current revision in its own ticket and session (%s context)',
  async contextStyle => {
    const created = mkdtempSync(join(tmpdir(), 'safeword-handoff-'));
    const temporary = realpathSync(created);
    const root = contextStyle === 'symlink' ? `${temporary}-alias` : temporary;
    if (contextStyle === 'symlink') symlinkSync(temporary, root, 'dir');
    roots.push(root);
    if (root !== temporary) roots.push(temporary);
    const keyRoot = mkdtempSync(join(tmpdir(), 'safeword-review-keys-'));
    roots.push(keyRoot);
    vi.stubEnv('SAFEWORD_REVIEW_KEY_ROOT', keyRoot);
    vi.stubEnv('XDG_STATE_HOME', keyRoot);
    const { review, ticket, session } = setupReviewProject(root, contextStyle);
    const specialist = await review('scenario-gate');
    const { scenarioHandoff } = await import('../../src/review/scenario-handoff.js');
    const act = (action: 'prepare' | 'stop' | 'reply', text = '', who = 'first') =>
      scenarioHandoff(root, session(who), action, text);
    const config = join(root, '.safeword/config.json');
    expect(act('prepare').status).toBe('review-needed');
    writeFileSync(config, JSON.stringify({ reviewGate: ['scenario-gate'] }));
    expect(act('prepare').question).toContain('Reply: Yes.');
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
    expect(act('prepare')).toEqual(prepared);
    expect(act('stop', prepared.question).status).toBe('presented');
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
    expect(reviewJobStatus(root, general).data).toMatchObject({ status: 'approved' });
    expect(reviewJobStatus(root, specialist).data).toMatchObject({ status: 'approved' });
    const gate = runScenarioPhaseGate(root, ticket);
    expectHookAllow(gate);
    const key = createHash('sha256').update(ticket).digest('hex');
    const decision = join(root, '.safeword/state/scenario-handoff', key, 'decision.json');
    const signed = readFileSync(decision, 'utf8');
    const { nativeScenarioEvent } = await import('../../src/review/scenario-handoff.js');
    const checkAcceptance = () =>
      nativeScenarioEvent(
        root,
        { hook_event_name: 'ScenarioAcceptanceCheck', ticket_path: ticket },
        'claude',
      );
    expect(checkAcceptance().status).toBe('accepted');
    writeFileSync(decision, signed.replace('accepted', 'recording'));
    expect(checkAcceptance().status).toBe('unbound');
    expect(reviewJobStatus(root, general).data).toMatchObject({ status: 'stale' });
    expectHookDeny(runScenarioPhaseGate(root, ticket), 'no independent review stamp');
    writeFileSync(decision, signed);
    const feature = join(root, 'features/first.feature');
    const reviewedFeature = readFileSync(feature, 'utf8');
    appendFileSync(feature, '# Changed after acceptance\n');
    expect(checkAcceptance().status).toBe('unbound');
    expect(reviewJobStatus(root, general).data).toMatchObject({ status: 'stale' });
    writeFileSync(feature, reviewedFeature);
    appendFileSync(join(root, ticket), 'A later product decision changed.\n');
    expect(reviewJobStatus(root, general).data).toMatchObject({ status: 'stale' });
    await review('scenario-gate', 'request_changes');
    expect(act('prepare').status).toBe('review-needed');
  },
);

it.each(['yes', 'GO!', 'do it', 'approved', 'Approve.'])(
  'accepts "%s" only as the direct answer to the reviewed question',
  async answer => {
    const root = mkdtempSync(join(tmpdir(), 'safeword-direct-reply-'));
    roots.push(root);
    vi.stubEnv('SAFEWORD_REVIEW_KEY_ROOT', join(root, 'keys'));
    const { review, ticket } = setupReviewProject(root);
    await review('scenario-gate');
    const general = await review('quality-review');
    const { nativeScenarioEvent } = await import('../../src/review/scenario-handoff.js');
    const event = (fields: Parameters<typeof nativeScenarioEvent>[1], owner = 'first') =>
      nativeScenarioEvent(root, { session_id: owner, ...fields }, 'claude');
    const present = () => {
      const result = event({
        hook_event_name: 'PostToolUse',
        tool_input: { command: `safeword review status ${general}` },
      });
      expect(result.status).toBe('ready');
      const question = result.context?.split('End with this exact block:\n\n', 2)[1];
      if (!question) throw new Error('Missing reviewed scenario question');
      return question;
    };
    const stop = (message: string) =>
      event({ hook_event_name: 'Stop', last_assistant_message: message });
    const submit = (prompt: string, owner?: string) =>
      event({ hook_event_name: 'UserPromptSubmit', prompt }, owner);
    const count = () =>
      readFileSync(join(root, ticket), 'utf8').split('Human decision:').length - 1;
    const prepared = present();
    stop(`Previously asked:\n${prepared}`);
    submit(answer);
    expect(count()).toBe(0);
    stop(present());
    stop('Open the review report?');
    submit(answer);
    expect(count()).toBe(0);
    stop(present());
    submit('yes, but change the examples');
    submit(answer);
    expect(count()).toBe(0);
    stop(present());
    submit(answer, 'second');
    expect(count()).toBe(0);
    expect(submit(answer).status).toBe('accepted');
    submit(answer);
    expect(count()).toBe(1);
    expect(event({ hook_event_name: 'ScenarioAcceptanceCheck', ticket_path: ticket }).status).toBe(
      'accepted',
    );
  },
);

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
  expect(brief).toContain('Reply: Yes.');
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

it('blocks planning until the reviewed scenarios are accepted', async () => {
  const created = mkdtempSync(join(tmpdir(), 'safeword-no-acceptance-'));
  const root = realpathSync(created);
  const keyRoot = mkdtempSync(join(tmpdir(), 'safeword-review-keys-'));
  roots.push(root, keyRoot);
  vi.stubEnv('SAFEWORD_REVIEW_KEY_ROOT', keyRoot);
  vi.stubEnv('XDG_STATE_HOME', keyRoot);
  const { review, ticket } = setupReviewProject(root);
  await review('scenario-gate');
  await review('quality-review');
  expectHookDeny(runScenarioPhaseGate(root, ticket), 'acceptance');
});

it('blocks Codex planning without a recorded acceptance', async () => {
  const created = mkdtempSync(join(tmpdir(), 'safeword-codex-no-acceptance-'));
  const root = realpathSync(created);
  const keyRoot = mkdtempSync(join(tmpdir(), 'safeword-review-keys-'));
  roots.push(root, keyRoot);
  vi.stubEnv('SAFEWORD_REVIEW_KEY_ROOT', keyRoot);
  vi.stubEnv('XDG_STATE_HOME', keyRoot);
  vi.stubEnv('SAFEWORD_AGENT_RUNTIME', 'codex');
  const { review, ticket } = setupReviewProject(root);
  await review('scenario-gate');
  await review('quality-review');
  expectHookDeny(runScenarioPhaseGate(root, ticket), 'acceptance');
});

it.each(['cursor', 'opencode'])(
  'preserves the existing %s phase exit until native handoff is available',
  async runtime => {
    const created = mkdtempSync(join(tmpdir(), 'safeword-host-compat-'));
    const root = realpathSync(created);
    const keyRoot = mkdtempSync(join(tmpdir(), 'safeword-review-keys-'));
    roots.push(root, keyRoot);
    vi.stubEnv('SAFEWORD_REVIEW_KEY_ROOT', keyRoot);
    vi.stubEnv('XDG_STATE_HOME', keyRoot);
    vi.stubEnv('SAFEWORD_AGENT_RUNTIME', runtime);
    const { review, ticket } = setupReviewProject(root);
    await review('scenario-gate');
    await review('quality-review');
    expectHookAllow(runScenarioPhaseGate(root, ticket));
  },
);

it('preserves the scenario review gate opt-out', () => {
  const created = mkdtempSync(join(tmpdir(), 'safeword-acceptance-optout-'));
  const root = realpathSync(created);
  roots.push(root);
  const { ticket } = setupReviewProject(root);
  mkdirSync(join(root, '.safeword'), { recursive: true });
  writeFileSync(join(root, '.safeword/config.json'), JSON.stringify({ reviewGate: false }));
  expectHookAllow(runScenarioPhaseGate(root, ticket));
});

it('preserves an explicit skip of the scenario and general reviews', () => {
  const created = mkdtempSync(join(tmpdir(), 'safeword-acceptance-skip-'));
  const root = realpathSync(created);
  roots.push(root);
  const { ticket } = setupReviewProject(root);
  writeFileSync(
    join(root, '.project/skill-invocations.log'),
    'now review:AAA111-first:phase@scenario-gate skip: approved exception for this fixture\n' +
      'now review:AAA111-first:phase@define-behavior skip: approved exception for this fixture\n',
  );
  expectHookAllow(runScenarioPhaseGate(root, ticket));
});

it('blocks planning when the accepted ticket changes', async () => {
  const created = mkdtempSync(join(tmpdir(), 'safeword-later-edit-'));
  const root = realpathSync(created);
  const keyRoot = mkdtempSync(join(tmpdir(), 'safeword-review-keys-'));
  roots.push(root, keyRoot);
  vi.stubEnv('SAFEWORD_REVIEW_KEY_ROOT', keyRoot);
  vi.stubEnv('XDG_STATE_HOME', keyRoot);
  const { review, ticket, session } = setupReviewProject(root);
  await review('scenario-gate');
  const general = await review('quality-review');
  const { scenarioHandoff } = await import('../../src/review/scenario-handoff.js');
  const act = (action: 'prepare' | 'stop' | 'reply', text = '') =>
    scenarioHandoff(root, session('first'), action, text);
  const prepared = act('prepare');
  expect(prepared.status).toBe('ready');
  expect(act('stop', prepared.question).status).toBe('presented');
  expect(act('reply', `Approve scenarios ${general}`).status).toBe('accepted');
  appendFileSync(join(root, ticket), 'A later product decision changed.\n');
  const gate = runScenarioPhaseGate(root, ticket);
  expectHookDeny(gate, 'no independent review stamp');
});
