#!/usr/bin/env bun
// A buffered coverage report exits 2. Claude therefore sends it to PostToolUseFailure.
import path from 'node:path';

import { commandWords, splitShellSegments } from './lib/shell-segments.ts';

function isCoverageFinish(command: string): boolean {
  const segments = splitShellSegments(command);
  if (segments.length !== 1) return false;
  const words = commandWords(segments[0]!);
  const binary = path.basename(words[0] ?? '');
  const offset = binary === 'safeword' ? 1 : 2;
  if (offset === 2 && !(binary === 'bun' && path.basename(words[1] ?? '') === 'cli.js'))
    return false;
  return words.slice(offset, offset + 3).join(' ') === 'review coverage finish';
}

function visibleReport(error: string): string | undefined {
  const [exit, output] = error.trim().split('\n');
  if (exit !== 'Exit code 2' || !output) return undefined;
  try {
    const envelope = JSON.parse(output);
    const data = envelope?.data;
    if (
      envelope.state === 'action_required' &&
      data?.command === 'review coverage' &&
      data.status === 'open' &&
      typeof data.report === 'string' &&
      /^\d+ files approved, \d+ outstanding(?:\n|$)/u.test(data.report) &&
      /^[a-f\d]{64}$/u.test(data.report_identity)
    )
      return data.report;
  } catch {
    // Another command's error or a truncated envelope cannot supply a complete report.
  }
  return undefined;
}

const event = await Bun.stdin.json();
if (
  event.hook_event_name === 'PostToolUseFailure' &&
  event.tool_name === 'Bash' &&
  typeof event.tool_input?.command === 'string' &&
  typeof event.error === 'string' &&
  isCoverageFinish(event.tool_input.command)
) {
  const report = visibleReport(event.error);
  if (report) console.log(JSON.stringify({ systemMessage: report }));
}
