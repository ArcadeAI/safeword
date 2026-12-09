import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { expect, it } from 'vitest';

import { generateOpenCodeProfilePlugin, openCodeProfilePaths } from '../../src/opencode/profile.js';
import { CoverageCheckout } from '../fixtures/implementation-coverage.js';

const cli = path.resolve(import.meta.dirname, '../../codex-plugin/runtime/cli.js');
const dispatcher = path.resolve(import.meta.dirname, '../../dist/opencode/dispatcher.js');
const session = 'display-session';
const finish = ['review', 'coverage', 'finish', '--ticket', 'ABC123', '--json'];

function codexGuard(fixture: CoverageCheckout, command: string, output: string) {
  const transcript = path.join(fixture.root, '.git', 'session.jsonl');
  return (text: string, sourceSession: string, role: string) => {
    const records = [
      { type: 'session_meta', payload: { id: sourceSession } },
      { type: 'response_item', payload: { type: 'function_call_output', output } },
      {
        type: 'response_item',
        payload: { type: 'message', role, content: [{ type: 'output_text', text }] },
      },
    ];
    writeFileSync(transcript, records.map(r => JSON.stringify(r)).join('\n'));
    const result = spawnSync('bun', [cli, 'hook', 'codex', 'pre-tool-use', '--plugin-hook'], {
      cwd: fixture.root,
      env: { ...process.env, SAFEWORD_PLUGIN_CLI: cli },
      encoding: 'utf8',
      input: JSON.stringify({
        cwd: fixture.root,
        hook_event_name: 'PreToolUse',
        tool_name: 'Bash',
        session_id: session,
        transcript_path: transcript,
        tool_input: { command },
      }),
    });
    expect(result.status, result.stderr).toBe(0);
    return JSON.parse(result.stdout || '{}').hookSpecificOutput?.permissionDecision !== 'deny';
  };
}

async function openCodeGuard(fixture: CoverageCheckout, command: string, output: string) {
  const paths = openCodeProfilePaths(path.join(fixture.root, '.git', 'profile'));
  mkdirSync(path.dirname(paths.plugin), { recursive: true });
  mkdirSync(path.dirname(paths.identity), { recursive: true });
  writeFileSync(path.join(path.dirname(paths.plugin), 'package.json'), '{"type":"module"}');
  writeFileSync(paths.plugin, generateOpenCodeProfilePlugin());
  const digest = createHash('sha256').update(readFileSync(dispatcher)).digest('hex');
  writeFileSync(
    paths.identity,
    JSON.stringify({
      runtime_path: execFileSync('which', ['bun'], { encoding: 'utf8' }).trim(),
      dispatcher_path: dispatcher,
      dispatcher_sha256: digest,
    }),
  );
  const { Safeword } = await import(pathToFileURL(paths.plugin).href);
  return async (text: string, sourceSession: string, role: string) => {
    const common = { sessionID: sourceSession, messageID: 'm' };
    const data = [
      {
        info: { id: 'm', sessionID: sourceSession, role: 'assistant' },
        parts: [{ ...common, type: 'tool', tool: 'bash', state: { status: 'completed', output } }],
      },
      {
        info: { id: 'n', sessionID: sourceSession, role },
        parts: [{ ...common, messageID: 'n', type: 'text', text }],
      },
    ];
    const hooks = await Safeword({
      directory: fixture.root,
      client: { session: { messages: () => ({ data }) } },
    });
    try {
      await hooks['tool.execute.before'](
        { tool: 'bash', sessionID: session, callID: 'next' },
        { args: { command } },
      );
      return true;
    } catch (error) {
      expect(String(error)).toContain('Safeword denied');
      return false;
    }
  };
}

it.each(['codex', 'opencode'])(
  '%s dispatches only after the matching report in the same session',
  async host => {
    const fixture = new CoverageCheckout(1);
    try {
      symlinkSync(
        path.resolve(path.dirname(cli), '../templates/hooks'),
        path.join(fixture.root, '.safeword/hooks'),
        'dir',
      );
      appendFileSync(path.join(fixture.root, '.git/info/exclude'), '\n/.safeword/hooks\n');
      const reportOnly = fixture.versioned(finish, cli);
      const { report, report_identity: preview }: { report: string; report_identity: string } =
        JSON.parse(reportOnly.stdout).data;
      const args = [...finish, '--preview', preview];
      const command = ['bunx', 'safeword', ...args].join(' ');
      const guard =
        host === 'codex'
          ? codexGuard(fixture, command, reportOnly.stdout)
          : await openCodeGuard(fixture, command, reportOnly.stdout);
      const ambiguous = `${command} --preview=${preview}`;
      const ambiguousGuard =
        host === 'codex'
          ? codexGuard(fixture, ambiguous, reportOnly.stdout)
          : await openCodeGuard(fixture, ambiguous, reportOnly.stdout);
      expect(await ambiguousGuard(report, session, 'assistant')).toBe(false);
      for (const [text, sourceSession, role, allowed] of [
        ['', session, 'assistant', false],
        [`${report} changed`, session, 'assistant', false],
        [report, 'other-session', 'assistant', false],
        [report, session, 'user', false],
        [report, session, 'assistant', true],
      ] as const) {
        const permitted = await guard(text, sourceSession, role);
        if (permitted) fixture.versioned(args, cli);
        expect(fixture.receivedPackets()).toHaveLength(allowed ? 1 : 0);
        expect(permitted).toBe(allowed);
      }
    } finally {
      fixture.close();
    }
  },
  30_000,
);
