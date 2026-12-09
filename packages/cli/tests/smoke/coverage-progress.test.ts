import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { expect, it } from 'vitest';

import { SETTINGS_HOOKS } from '../../src/templates/config.js';

const report = '64 files approved, 1 outstanding\nsource-65.txt: uncovered';
const envelope = JSON.stringify({
  state: 'action_required',
  data: { command: 'review coverage', status: 'open', report, report_identity: 'a'.repeat(64) },
});
const command = 'safeword review coverage finish --ticket ABC123 --json';

function observe(shellCommand: string, error: string) {
  const event = {
    hook_event_name: 'PostToolUseFailure',
    tool_name: 'Bash',
    tool_input: { command: shellCommand },
    error,
  };
  const hook = path.resolve(
    import.meta.dirname,
    '../../templates/hooks/post-tool-coverage-progress.ts',
  );
  const result = spawnSync('bun', [hook], { input: JSON.stringify(event), encoding: 'utf8' });
  expect(result.status, result.stderr).toBe(0);
  return result.stdout.trim();
}

it('synchronously presents the actual buffered finish report on Claude’s failed Bash event', () => {
  expect(SETTINGS_HOOKS.PostToolUseFailure).toContainEqual({
    matcher: 'Bash',
    hooks: [
      { type: 'command', command: expect.stringContaining('/post-tool-coverage-progress.ts') },
    ],
  });
  for (const entry of [
    command,
    command.replace('safeword', 'bun "/path with spaces/runtime/cli.js"'),
  ]) {
    expect(JSON.parse(observe(entry, `Exit code 2\n${envelope}`))).toEqual({
      systemMessage: report,
    });
  }
});

it('ignores other errors, partial reports and commands that merely quote the invocation', () => {
  expect(observe(command, `Exit code 1\n${envelope}`)).toBe('');
  expect(observe(command, `Exit code 2\n${envelope.slice(0, -1)}`)).toBe('');
  expect(observe(`echo "${command}"`, `Exit code 2\n${envelope}`)).toBe('');
});

it('waits for Cursor to deliver the exact report before allowing the matching dispatch', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'cursor-progress-'));
  const hook = path.resolve(
    import.meta.dirname,
    '../../templates/hooks/post-tool-coverage-progress.ts',
  );
  const run = (event: Record<string, unknown>) => {
    const result = spawnSync('bun', [hook], {
      cwd: root,
      encoding: 'utf8',
      input: JSON.stringify({ conversation_id: 'smoke', workspace_roots: [root], ...event }),
    });
    expect(result.status, result.stderr).toBe(0);
    return JSON.parse(result.stdout || '{}');
  };
  try {
    mkdirSync(path.join(root, '.safeword/state'), { recursive: true });
    const preview = `${command} --preview ${'a'.repeat(64)}`;
    const before = {
      hook_event_name: 'beforeShellExecution',
      command: preview,
      tool_use_id: 'send',
    };
    run({ hook_event_name: 'afterShellExecution', command, output: envelope });
    const denied = run(before);
    expect(denied.permission).toBe('deny');
    expect(denied.user_message).toContain(report);
    const failed = {
      hook_event_name: 'postToolUseFailure',
      tool_name: 'Shell',
      tool_input: { command: preview },
      tool_use_id: 'send',
      failure_type: 'permission_denied',
    };
    run({ ...failed, error_message: 'another hook denied this command' });
    expect(run(before).permission).toBe('deny');
    run({
      ...failed,
      error_message: `Command execution was blocked by a hook: ${String(denied.user_message)}\n\nAgent note: test`,
    });
    expect(run(before).permission).toBe('allow');
    expect(run({ ...before, conversation_id: 'another-session' }).permission).toBe('deny');
    const changed = `${command} --preview ${'b'.repeat(64)}`;
    expect(run({ ...before, command: changed }).permission).toBe('deny');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
