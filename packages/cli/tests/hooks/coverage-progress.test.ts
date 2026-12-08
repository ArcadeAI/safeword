import { spawnSync } from 'node:child_process';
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
