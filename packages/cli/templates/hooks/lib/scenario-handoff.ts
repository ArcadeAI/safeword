import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { resolveProjectDirectory } from './project-directory.js';
import { trustedSafewordClis, trustedEnvironment } from './safeword-cli.js';
import { commandWords, splitShellSegments } from './shell-segments.js';

export interface ScenarioEvent {
  cwd?: string;
  session_id?: string;
  hook_event_name?: string;
  tool_name?: string;
  tool_input?: { command?: string; cmd?: string };
  last_assistant_message?: string;
  prompt?: string;
  ticket_path?: string;
}
export const approvalReply = /^Approve scenarios [a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/u;
function statusReviewId(segment: string) {
  const words = commandWords(segment);
  const executable = path.basename(words[0] ?? '');
  if (!['safeword', 'bun', 'bunx', 'node', 'run-review.ts', 'review'].includes(executable))
    return undefined;
  const index = words.indexOf('status');
  const previous = words[index - 1] ?? '';
  if (previous !== 'review' && path.basename(previous) !== 'run-review.ts') return undefined;
  const id = words[index + 1];
  return id && /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/u.test(id) ? id : undefined;
}
export function hasScenarioStatusCheck(event: ScenarioEvent, reviewId?: string) {
  const command = event.tool_input?.command ?? event.tool_input?.cmd;
  if (typeof command !== 'string' || !command.includes('status')) return false;
  return splitShellSegments(command).some(segment => {
    const id = statusReviewId(segment);
    return id !== undefined && (reviewId === undefined || id === reviewId);
  });
}

export function scenarioAction(cwd: string, event: ScenarioEvent) {
  switch (event.hook_event_name) {
    case 'ScenarioAcceptanceCheck':
      return 'check';
    case 'PreToolUse':
      if (hasScenarioStatusCheck(event)) return 'inspect';
      break;
    case 'PostToolUse':
      if (hasScenarioStatusCheck(event)) return 'prepare';
      break;
    case 'Stop':
      if (
        typeof event.last_assistant_message === 'string' &&
        event.last_assistant_message
          .trimEnd()
          .endsWith('to approve these reviewed scenarios, or describe a change.')
      )
        return 'stop';
      break;
    case 'UserPromptSubmit':
      if (
        typeof event.prompt === 'string' &&
        (approvalReply.test(event.prompt) ||
          existsSync(path.join(cwd, '.safeword/state/scenario-handoff')))
      )
        return 'reply';
      break;
  }
  return undefined;
}

/** Project-installed Claude hooks ask the same distribution-owned runtime that validates reviews. */
export function claudeScenarioEvent(event: ScenarioEvent): { status?: string; context?: string } {
  const cwd = resolveProjectDirectory({ cwd: event.cwd });
  if (!scenarioAction(cwd, event)) return {};
  const cli = trustedSafewordClis(cwd).find(candidate => !candidate.downloads);
  if (cli) {
    const run = spawnSync(cli.command, [...cli.args, 'hook', 'scenario-handoff'], {
      input: JSON.stringify({ ...event, cwd }),
      encoding: 'utf8',
      cwd: cli.cwd,
      env: trustedEnvironment(cwd),
      timeout: 10000,
    });
    if (run.status === 0 && run.stdout.trim()) {
      try {
        return JSON.parse(run.stdout);
      } catch {
        /* Fall through to the safe reply. */
      }
    }
  }
  if (event.hook_event_name === 'UserPromptSubmit' && approvalReply.test(event.prompt ?? ''))
    return { status: 'unbound' };
  if (event.hook_event_name === 'PostToolUse')
    return {
      status: 'unavailable',
      context:
        'The native scenario handoff is unavailable. Check the Safeword installation before requesting scenario approval.',
    };
  return {};
}
