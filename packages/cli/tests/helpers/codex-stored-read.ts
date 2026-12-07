import { resourceReadPosition } from './codex-resource-segments.js';
import { nativeShellCommand } from './codex-review-receipt.js';
import type { NativeTurn } from './codex-workflow-observation.js';

const storeCall =
  /^const r = await tools\.exec_command\((\{[^\n]+\})\);\s*store\("(\w+)", r\.output\);\s*text\("[\w .]+"\);$/u;
const outputBudget = /^\/\/ @exec: \{[ \t]*"max_output_tokens":[ \t]*\d+[ \t]*\}\r?\n/u;
const emitCall = /^text\(load\("(\w+)"\)\);$/u;

// String literals are normalized before matching this read-only, labeled preview.
const labeledPairPreview =
  /^const (?<first>[a-zA-Z_]\w*) = load\(""\);\s+const (?<second>[a-zA-Z_]\w*) = load\(""\);\s+text\("" \+ \k<first> \+ "" \+ \k<second>\);$/u;

// These intermediate displays inspect stored strings without writing to storage.
function inspection(input: string): boolean {
  const expression = input.replaceAll(/"(?:[^"\\]|\\.)*"/gu, '""');
  return (
    labeledPairPreview.test(expression) ||
    /^text\(load\(""\)(?:\.slice\(\d+, \d+\)| \+ "" \+ load\(""\))?\);$/u.test(expression) ||
    /^text\(JSON\.stringify\(\{\w+:load\(""\)\.length(?:,\w+:load\(""\)\.length)*\}\)\);$/u.test(
      expression,
    )
  );
}

type Turn = Pick<NativeTurn, 'entries' | 'events'>;

function successfulRead(events: Turn['events'], shell: string, body: string) {
  const matching = events.filter(
    event =>
      event.type === 'item.completed' &&
      event.item?.type === 'command_execution' &&
      nativeShellCommand(event.item.command) === shell,
  );
  return (
    matching.length === 1 &&
    matching[0]?.item?.exit_code === 0 &&
    matching[0].item.aggregated_output === body
  );
}

function storedCommand(input: string) {
  const match = storeCall.exec(input);
  return match?.[1] && match[2]
    ? { key: match[2], shell: (JSON.parse(match[1]) as { cmd?: string }).cmd }
    : undefined;
}

function delivered(entries: Turn['entries'], source: string, emit: string, body: string) {
  const read = resourceReadPosition(entries, source);
  const display = resourceReadPosition(entries, emit);
  const raw = entries[display.end]?.payload?.output;
  const full =
    raw === body ||
    (Array.isArray(raw) && raw.some(part => part?.type === 'input_text' && part.text === body));
  if (read.end >= display.start || !full) return [];
  return [
    {
      method: 'correlated-tool-read',
      completeBody: true,
      callIds: [source, emit],
      entryIndex: display.end,
    },
  ];
}

function applyStore(keys: Map<string, string>, input: string, id: string, shell: string) {
  const save = storedCommand(input);
  if (!save) return false;
  if (save.shell === shell) keys.set(save.key, id);
  else keys.delete(save.key);
  return true;
}

export function storedResourceRead(turn: Turn, target: string, body: string, after: number) {
  const shell = `cat "${target}"`;
  if (!successfulRead(turn.events, shell, body)) return [];
  const keys = new Map<string, string>();
  const calls = turn.entries
    .slice(after + 1)
    .filter(entry => entry.type === 'response_item' && entry.payload?.type === 'custom_tool_call');
  for (const { payload } of calls) {
    if (!payload?.call_id) continue;
    const input = String(payload.input).trim().replace(outputBudget, '');
    if (applyStore(keys, input, payload.call_id, shell)) continue;
    const source = keys.get(emitCall.exec(input)?.[1] ?? '');
    if (source) return delivered(turn.entries, source, payload.call_id, body);
    if (!inspection(input)) keys.clear();
  }
  return [];
}
