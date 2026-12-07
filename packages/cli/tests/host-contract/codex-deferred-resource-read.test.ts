import { readFileSync } from 'node:fs';
import path from 'node:path';

import { expect, it } from 'vitest';

import { resourceLoad } from '../helpers/codex-workflow-observation.js';

const target = path.join(import.meta.dirname, '../../codex-plugin/internal/testing/SKILL.md');
const body = readFileSync(target, 'utf8');
const marker = 'SAFEWORD:TESTING_CORE_START';

function observe(
  shell: string,
  cache: boolean,
  delivered = body,
  key = 'skill',
  { directive = '', intermediate = [] }: { directive?: string; intermediate?: string[] } = {},
) {
  const call = (id: string, input: string, output: string) => [
    { type: 'response_item', payload: { type: 'custom_tool_call', call_id: id, input } },
    { type: 'response_item', payload: { type: 'custom_tool_call_output', call_id: id, output } },
  ];
  const source = `const r = await tools.exec_command(${JSON.stringify({ cmd: shell })});`;
  const entries = cache
    ? [
        ...call('read', `${source}store("skill", r.output); text("Retrieved.");`, 'Retrieved.'),
        ...intermediate.flatMap((input, index) => call(`preview-${index}`, input, 'Preview')),
        ...call('emit', `${directive}text(load(${JSON.stringify(key)}));`, delivered),
      ]
    : call('read', `${source}text(r.output);`, delivered);
  const quoted = shell.replaceAll("'", String.raw`'\''`);
  const events = [
    {
      type: 'item.completed',
      item: {
        type: 'command_execution',
        command: `/bin/zsh -lc '${quoted}'`,
        aggregated_output: body,
        exit_code: 0,
      },
    },
  ];
  return resourceLoad({ entries, events }, target, marker);
}

const chain = (file: string) =>
  `SAFEWORD_PLUGIN_RUNTIME=/tmp/runtime; sed -n '1,$p' /tmp/public && sed -n '1,$p' ${file} && pwd && PROJECT_DIR="$(pwd)"; bun "$SAFEWORD_PLUGIN_RUNTIME" project record-skill-invocation`;

it('recognizes a full literal sed read before a dynamic suffix', () => {
  expect(observe(chain(target), false)).toMatchObject({ callIds: ['read'] });
});
it('records delivery when the stored shell output reaches the model', () => {
  expect(observe(`cat "${target}"`, true)).toMatchObject({ entryIndex: 3 });
});
it('rejects other paths even when the returned bytes match', () => {
  for (const [shell, cache] of [
    [chain('/tmp/other'), false],
    ['cat "/tmp/other"', true],
  ] as const)
    expect(() => observe(shell, cache)).toThrow('INTERNAL_WORKFLOW_UNMET');
});
it('requires the full stored output and the same storage key', () => {
  expect(() => observe(`cat "${target}"`, true, body.slice(1))).toThrow('INTERNAL_WORKFLOW_UNMET');
  expect(() => observe(`cat "${target}"`, true, body, 'other')).toThrow('INTERNAL_WORKFLOW_UNMET');
});

it('recognizes a complete stored read displayed with an output budget', () => {
  const budget = '// @exec: {"max_output_tokens": 30000}\n';
  expect(observe(`cat "${target}"`, true, body, 'skill', { directive: budget })).toMatchObject({
    callIds: ['read', 'emit'],
  });
  expect(() =>
    observe(`cat "${target}"`, true, body.slice(1), 'skill', { directive: budget }),
  ).toThrow('INTERNAL_WORKFLOW_UNMET');
});

it('preserves a stored read across a labeled two-file preview and requires the later exact display', () => {
  const preview = [
    'const a = load("skill");',
    'const b = load("guide");',
    'text("Skill" + a + "Guide" + b);',
  ].join('\n');
  const read = (content: string, ...intermediate: string[]) =>
    observe(`cat "${target}"`, true, content, 'skill', { intermediate });
  expect(read(body, preview)).toMatchObject({ callIds: ['read', 'emit'], entryIndex: 5 });
  expect(() => read(body.slice(1), preview)).toThrow('INTERNAL_WORKFLOW_UNMET');
  expect(() => read(body, `${preview}store("skill", b);`)).toThrow('INTERNAL_WORKFLOW_UNMET');
});
