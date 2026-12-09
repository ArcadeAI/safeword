import { createHash } from 'node:crypto';
import { closeSync, constants, fstatSync, openSync, readSync } from 'node:fs';

import { commandWords, splitShellSegments } from '../../templates/hooks/lib/shell-segments.js';

export type DisplayObservation = { output: string } | { text: string };

export function continuationIdentity(command: string): string | undefined {
  const segments = splitShellSegments(command);
  for (const segment of segments) {
    const words = commandWords(segment);
    const index = words.findIndex(
      (word, i) => word === 'review' && words[i + 1] === 'coverage' && words[i + 2] === 'finish',
    );
    if (index === -1) continue;
    const args = words.slice(index + 3);
    if (!args.includes('--json')) continue;
    const previews = args.filter(word => word === '--preview' || word.startsWith('--preview='));
    const [option] = previews;
    if (!option) continue;
    if (segments.length !== 1 || previews.length !== 1) return '';
    return option === '--preview'
      ? (args[args.indexOf(option) + 1] ?? '')
      : option.slice('--preview='.length);
  }
  return undefined;
}

function matchingReport(line: string, preview: string): string | undefined {
  const { data, state } = JSON.parse(line);
  if (
    state !== 'action_required' ||
    data?.command !== 'review coverage' ||
    data.report_identity !== preview ||
    typeof data.identity !== 'string' ||
    typeof data.report !== 'string'
  )
    return undefined;
  const digest = createHash('sha256')
    .update(JSON.stringify([data.identity, data.report]))
    .digest('hex');
  return digest === preview ? data.report : undefined;
}

function reportFromOutput(output: string, preview: string): string | undefined {
  for (const line of output.split('\n')) {
    if (!line.startsWith('{') || !line.includes('"report_identity"')) continue;
    try {
      const report = matchingReport(line, preview);
      if (report) return report;
    } catch {
      // Only a complete CLI envelope can identify a report.
    }
  }
  return undefined;
}

export function observedCoverageDisplay(
  events: Iterable<DisplayObservation>,
  preview: string,
): boolean {
  if (!/^[a-f0-9]{64}$/u.test(preview)) return false;
  let report: string | undefined;
  for (const event of events) {
    if ('output' in event) {
      report = reportFromOutput(event.output, preview) ?? report;
    } else if (report && `\n${event.text.trim()}\n`.includes(`\n${report}\n`)) {
      return true;
    }
  }
  return false;
}

function conversationObservation(line: string): DisplayObservation[] {
  const { type, payload } = JSON.parse(line);
  if (type !== 'response_item' || !payload) return [];
  if (
    ['function_call_output', 'custom_tool_call_output'].includes(payload.type) &&
    typeof payload.output === 'string'
  )
    return [{ output: payload.output }];
  if (
    payload.type !== 'message' ||
    payload.role !== 'assistant' ||
    payload.channel === 'analysis' ||
    !Array.isArray(payload.content)
  )
    return [];
  return payload.content
    .filter(
      (part: { type: string; text?: string }) =>
        part.type === 'output_text' && typeof part.text === 'string',
    )
    .map((part: { text: string }) => ({ text: part.text }));
}

function* conversationEvents(lines: string[]): Generator<DisplayObservation> {
  for (const line of lines) if (line) yield* conversationObservation(line);
}

export function codexObservedDisplay(
  transcript: string | undefined,
  session: string | undefined,
  preview: string,
): boolean {
  if (!transcript || !session) return false;
  let fd: number | undefined;
  try {
    fd = openSync(transcript, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    const stat = fstatSync(fd);
    if (!stat.isFile()) return false;
    const header = Buffer.alloc(Math.min(stat.size, 256 * 1024));
    readSync(fd, header, 0, header.length, 0);
    const meta = JSON.parse(header.toString().split('\n', 1)[0] ?? '');
    if (meta.type !== 'session_meta' || meta.payload.id !== session) return false;
    const tail = Buffer.alloc(Math.min(stat.size, 4 * 1024 * 1024));
    readSync(fd, tail, 0, tail.length, stat.size - tail.length);
    const lines = tail.toString().split('\n');
    if (tail.length !== stat.size) lines.shift();
    return observedCoverageDisplay(conversationEvents(lines), preview);
  } catch {
    return false;
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}
