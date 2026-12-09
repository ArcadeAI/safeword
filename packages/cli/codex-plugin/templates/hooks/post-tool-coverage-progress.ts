#!/usr/bin/env bun
// Buffered host progress for the supported standalone coverage finish command.
import { createHash, randomUUID } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';

import { commandWords, splitShellSegments } from './lib/shell-segments.ts';

interface HookEvent {
  hook_event_name: string;
  command?: string;
  tool_name?: string;
  tool_use_id?: string;
  tool_input?: { command?: string };
  output?: string;
  error?: string;
  error_message?: string;
  failure_type?: string;
  conversation_id?: string;
  workspace_roots?: string[];
}

function finishArguments(segment: string) {
  const words = commandWords(segment);
  const binary = path.basename(words[0] ?? '');
  const offset = binary === 'safeword' ? 1 : 2;
  if (offset === 2 && !(binary === 'bun' && path.basename(words[1] ?? '') === 'cli.js'))
    return undefined;
  if (words.slice(offset, offset + 3).join(' ') !== 'review coverage finish') return undefined;
  return words.slice(offset + 3);
}

function progress(output: string) {
  try {
    const envelope = JSON.parse(output);
    const data = envelope?.data;
    if (
      envelope.state === 'action_required' &&
      data?.command === 'review coverage' &&
      data.status === 'open' &&
      typeof data.report === 'string' &&
      /^\d+ files? approved, \d+ outstanding(?:\n|$)/u.test(data.report) &&
      (envelope.findings?.[0]?.code === 'COVERAGE_WAITING' ||
        /^[a-f\d]{64}$/u.test(data.report_identity))
    )
      return { identity: String(data.report_identity), report: data.report };
  } catch {
    // A truncated or unrelated command result cannot supply a progress report.
  }
  return undefined;
}

function claudeProgress(event: HookEvent, args: string[] | undefined) {
  if (!args || event.tool_name !== 'Bash') return;
  const [exit, output] = (event.error ?? '').trim().split('\n');
  const parsed = exit === 'Exit code 2' && output ? progress(output) : undefined;
  if (parsed) console.log(JSON.stringify({ systemMessage: parsed.report }));
}

interface Display {
  identity: string;
  report: string;
  displayed?: boolean;
}

function stateFile(event: HookEvent, ticket: string) {
  const workspace = event.workspace_roots?.[0];
  if (!workspace || !event.conversation_id) return undefined;
  const root = realpathSync(workspace);
  const directory = path.join(root, '.safeword/state');
  if (
    !existsSync(path.dirname(directory)) ||
    realpathSync(path.dirname(directory)) !== path.dirname(directory)
  )
    return undefined;
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  if (realpathSync(directory) !== directory) return undefined;
  const key = createHash('sha256')
    .update(JSON.stringify([event.conversation_id, ticket]))
    .digest('hex');
  return path.join(directory, 'cursor-coverage-display-' + key + '.json');
}

function save(file: string, display: Display) {
  const temporary = file + '.' + randomUUID();
  writeFileSync(temporary, JSON.stringify(display), { flag: 'wx', mode: 0o600 });
  renameSync(temporary, file);
}

function load(file: string): Display | undefined {
  try {
    if (realpathSync(file) !== file) return undefined;
    return JSON.parse(readFileSync(file, 'utf8')) as Display;
  } catch {
    return undefined;
  }
}

function userMessage(report: string) {
  return (
    'Safeword progress before reviewer submission:\n' +
    report +
    '\n\nProgress displayed. Continue automatically by repeating the same finish command once.'
  );
}

function observeOutput(file: string, output: string) {
  const parsed = progress(output);
  if (parsed && /^[a-f\d]{64}$/u.test(parsed.identity)) {
    if (load(file)?.identity !== parsed.identity) save(file, parsed);
  } else {
    rmSync(file, { force: true });
  }
}

// A hook decision alone proves nothing about delivery. Only Cursor's subsequent
// permission_denied event echoes the user_message that the client actually presented.
function continuation(event: HookEvent, file: string | undefined, preview: string) {
  const display = file ? load(file) : undefined;
  const before = event.hook_event_name === 'beforeShellExecution';
  if (!display || display.identity !== preview)
    return before
      ? {
          permission: 'deny',
          user_message:
            'Read current coverage progress with the same finish command without --preview.',
        }
      : {};
  const message = userMessage(display.report);
  if (before)
    return display.displayed
      ? { permission: 'allow' }
      : { permission: 'deny', user_message: message };
  if (
    file &&
    event.failure_type === 'permission_denied' &&
    event.error_message?.startsWith('Command execution was blocked by a hook: ' + message)
  )
    save(file, { ...display, displayed: true });
  return {};
}

function cursorProgress(event: HookEvent, args: string[] | undefined, combined: boolean) {
  const before = event.hook_event_name === 'beforeShellExecution';
  const idle = before ? { permission: 'allow' } : {};
  if (!args?.includes('--json')) return idle;
  if (combined)
    return before
      ? {
          permission: 'deny',
          user_message: 'Run buffered coverage finish as a standalone shell command.',
        }
      : {};
  const ticketIndex = args.indexOf('--ticket');
  const ticket = ticketIndex >= 0 ? args[ticketIndex + 1] : undefined;
  if (!ticket) return idle;
  const file = stateFile(event, ticket);
  if (event.hook_event_name === 'afterShellExecution') {
    if (file) observeOutput(file, event.output ?? '');
    return {};
  }
  const index = args.indexOf('--preview');
  return index < 0 ? idle : continuation(event, file, args[index + 1] ?? '');
}

const event: HookEvent = await Bun.stdin.json();
const segments = splitShellSegments(event.command ?? event.tool_input?.command ?? '');
const args = segments.map(finishArguments).find(item => item !== undefined);
if (event.hook_event_name === 'PostToolUseFailure') {
  if (segments.length === 1) claudeProgress(event, args);
} else {
  console.log(JSON.stringify(cursorProgress(event, args, segments.length !== 1)));
}
