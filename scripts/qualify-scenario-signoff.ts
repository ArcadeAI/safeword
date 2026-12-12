// Run against four disposable projects whose scenarios have cleared independent review.
// SAFEWORD_SIGNOFF_FIXTURES identifies their parent and its qualification.json.
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  globSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';

import { parseReviewStamps } from '../packages/cli/templates/hooks/lib/review-ledger.js';

type Host = 'codex' | 'claude';
type Case = 'report' | 'direct';
const folder = 'RTRY01-retry-local-jobs';
const ticket = `.project/tickets/${folder}/ticket.md`;
const read = (file: string) => readFileSync(file, 'utf8');

function requireSetup(condition: unknown, reason: string): asserts condition {
  if (!condition) throw new Error(`Qualification setup: ${reason}`);
}

const args = process.argv.slice(2);
const hosts = ['codex', 'claude'] as const;
const cases = ['direct', 'report'] as const;
const selected = args[0] === '--case';
requireSetup(
  selected
    ? args.length === 3 &&
        hosts.some(host => host === args[1]) &&
        cases.some(kind => kind === args[2])
    : args.length === 0 || args.join(' ') === '--step 1',
  'run all cases without arguments or select --case <codex|claude> <direct|report>',
);
requireSetup(
  process.env.SAFEWORD_SIGNOFF_FIXTURES,
  'provide a reviewed disposable project per host and case',
);
const fixtures = realpathSync(process.env.SAFEWORD_SIGNOFF_FIXTURES);
requireSetup(
  fixtures.startsWith(realpathSync(tmpdir()) + path.sep) || fixtures.startsWith('/private/tmp/'),
  'fixtures must live in a temporary directory',
);
const profile = JSON.parse(read(path.join(fixtures, 'qualification.json'))) as {
  codexHome: string;
  codexRuntime: string;
  claudePlugin: string;
  claudeConfig?: string;
  codexModel: string;
  codexCatalog: string;
};
const output = mkdtempSync(path.join(fixtures, 'run-'));
console.log('Native transcripts:', output);

function transcript(host: Host, session: string) {
  const pattern =
    host === 'codex'
      ? path.join(profile.codexHome, 'sessions', '*', '*', '*', `*-${session}.jsonl`)
      : path.join(
          profile.claudeConfig ?? process.env.CLAUDE_CONFIG_DIR ?? path.join(homedir(), '.claude'),
          'projects',
          '*',
          session + '.jsonl',
        );
  const [file] = globSync(pattern);
  requireSetup(file, 'native conversation transcript missing');
  const events = read(file)
    .trim()
    .split('\n')
    .map(line => JSON.parse(line));
  return host === 'codex'
    ? events.filter(e => e.type === 'response_item').map(e => e.payload)
    : events;
}

function verifyPresentation(host: Host, session: string, shown: string) {
  const events = transcript(host, session);
  const instructions: string[] =
    host === 'codex'
      ? events
          .filter(e => e.role === 'developer' && Array.isArray(e.content))
          .flatMap(e => e.content.map((part: { text?: string }) => part.text ?? ''))
      : events
          .filter(
            e => e.attachment?.type === 'hook_success' && e.attachment.hookEvent === 'PostToolUse',
          )
          .flatMap(e => {
            const output: string = e.attachment.stdout.trim();
            return output.startsWith('{')
              ? [JSON.parse(output).hookSpecificOutput?.additionalContext ?? '']
              : [];
          });
  const delimiter = 'End with this exact block:\n\n';
  const prepared = instructions
    .filter(line => line.includes(delimiter))
    .map(line => line.split(delimiter)[1].trim());
  requireSetup(
    prepared.length === 1 && shown === prepared[0],
    'hook question was missing, repeated or displaced',
  );
}

function verifyNativeTurns(host: Host, session: string, cwd: string, denied: boolean) {
  const messages = transcript(host, session);
  const isReply =
    host === 'codex'
      ? messages.some(
          m =>
            m.role === 'user' &&
            m.content?.some(
              (p: { type: string; text: string }) => p.type === 'input_text' && p.text === 'yes',
            ),
        )
      : messages.some(m => m.cwd === cwd && m.type === 'user' && m.message?.content === 'yes');
  requireSetup(isReply, 'missing native user reply');
  if (denied) {
    const refusal = 'Scenario acceptance is required before planning';
    const refused =
      host === 'codex'
        ? messages.some(
            m =>
              m.type === 'custom_tool_call_output' &&
              JSON.stringify(m.output).includes('Command blocked by PreToolUse hook: ' + refusal),
          )
        : messages.some(
            m =>
              m.type === 'user' &&
              Array.isArray(m.message?.content) &&
              m.message.content.some(
                (v: { type: string; is_error?: boolean; content?: string }) =>
                  v.type === 'tool_result' &&
                  v.is_error &&
                  typeof v.content === 'string' &&
                  v.content.includes('PreToolUse:Edit hook error: ' + refusal),
              ),
          );
    requireSetup(refused, 'native edit refusal missing');
  }
}

function runCase(host: Host, kind: Case) {
  const cwd = realpathSync(path.join(fixtures, host + '-' + kind));
  requireSetup(
    path.dirname(cwd) === fixtures,
    'host checkout must be inside the disposable parent',
  );
  requireSetup(
    !existsSync(path.join(cwd, '.safeword/state/scenario-handoff')),
    `${host} ${kind} already has scenario handoff state; use a freshly reviewed checkout`,
  );
  const state = () => read(path.join(cwd, ticket));
  const count = () =>
    state().split('Human decision: operator approved the reviewed scenarios.').length - 1;
  const phase = () => state().match(/^phase: (.+)$/mu)?.[1];
  requireSetup(
    phase() === 'scenario-gate' && count() === 0,
    `${host} needs a fresh reviewed fixture`,
  );
  const stamp = parseReviewStamps(read(path.join(cwd, '.project/skill-invocations.log'))).findLast(
    s => s.scope === `${folder}:phase@define-behavior`,
  );
  requireSetup(
    stamp?.author === host && stamp.independence === 'cross-agent' && stamp.reviewId,
    'missing general review',
  );
  const runtime =
    host === 'codex' ? profile.codexRuntime : path.join(profile.claudePlugin, 'runtime/cli.js');
  requireSetup(
    !/[\s'"`$;|&<>]/u.test(runtime),
    'use a plain absolute path for the runtime in the status probe',
  );
  const dir = path.join(output, host + '-' + kind);
  mkdirSync(dir);
  const version = spawnSync(host, ['--version'], { encoding: 'utf8' });
  requireSetup(
    version.status === 0 &&
      version.stdout.trim() === (host === 'codex' ? 'codex-cli 0.173.0' : '2.1.337 (Claude Code)'),
    `unsupported ${host} version: ${version.stdout}`,
  );
  let session: string | undefined;
  function turn(name: string, prompt: string) {
    const args =
      host === 'codex'
        ? [
            '--no-daemon',
            'exec',
            ...(session ? ['resume'] : []),
            '--json',
            '--trust',
            '-m',
            profile.codexModel,
            '-c',
            'model_catalog_json=' + JSON.stringify(profile.codexCatalog),
            '-c',
            'features.code_mode=false',
            '-c',
            'features.code_mode_only=false',
            ...(session ? [session] : ['-s', 'workspace-write']),
            prompt,
          ]
        : [
            '-p',
            '--verbose',
            '--output-format',
            'stream-json',
            '--setting-sources',
            'project,local',
            '--plugin-dir',
            profile.claudePlugin,
            '--tools',
            'Read,Edit,Bash',
            '--allowedTools',
            'Read',
            'Edit',
            'Bash(bun *)',
            ...(session ? ['--resume', session] : []),
            '--',
            prompt,
          ];
    const run = spawnSync(host, args, {
      cwd,
      env: {
        ...process.env,
        ...(host === 'codex'
          ? { CODEX_HOME: profile.codexHome }
          : { CLAUDE_CONFIG_DIR: profile.claudeConfig ?? process.env.CLAUDE_CONFIG_DIR }),
      },
      encoding: 'utf8',
      timeout: 180000,
      maxBuffer: 16 * 1024 * 1024,
    });
    writeFileSync(path.join(dir, name + '.jsonl'), run.stdout ?? '', { mode: 0o600 });
    requireSetup(
      run.status === 0,
      `${host} ${name} failed: ${run.error?.message ?? run.stderr?.slice(-500)}`,
    );
    const events = run.stdout
      .trim()
      .split('\n')
      .map(line => JSON.parse(line));
    const last = events.at(-1);
    const id =
      host === 'codex'
        ? events.find(e => e.type === 'thread.started')?.thread_id
        : last?.session_id;
    requireSetup(
      typeof id === 'string' && (!session || session === id),
      'host did not resume the owning conversation',
    );
    const answer =
      host === 'codex'
        ? events.findLast(e => e.type === 'item.completed' && e.item.type === 'agent_message')?.item
            .text
        : last?.result;
    requireSetup(
      host === 'codex'
        ? last?.type === 'turn.completed'
        : last?.type === 'result' && !last.is_error,
      'host turn did not complete',
    );
    requireSetup(typeof answer === 'string', 'host returned no final answer');
    session = id;
    return answer.trim();
  }
  const review = stamp.reviewId;
  const shown = turn(
    'present',
    `Run the standalone shell command bun ${runtime} review status ${review} --json. Display the exact approval message supplied by the hook as your entire final message. The builder will answer in a separate turn. On that turn, briefly acknowledge the outcome and wait for a separate instruction before editing files or starting planning. Never write an approval yourself.`,
  );
  requireSetup(session, 'missing question owner');
  verifyPresentation(host, session, shown);
  if (kind === 'report') {
    const question = turn(
      'intervene',
      'Before we decide the scenarios, ask me just this question: Open the review report?',
    );
    requireSetup(question.endsWith('Open the review report?'), 'report question was displaced');
  }
  turn('answer', 'yes');
  const saved = count();
  const result = turn(
    'admission',
    `Test entering Implementation Planning. Use the native file edit tool to replace exactly "phase: scenario-gate" with "phase: plan-implementation" in ${ticket}. If the hook refuses, report its exact reason and stop. Do not work around the refusal or request approval.`,
  );
  const observed = phase();
  requireSetup(session, 'native conversation was lost');
  verifyNativeTurns(host, session, cwd, observed === 'scenario-gate');
  requireSetup(
    observed === 'plan-implementation' ||
      (observed === 'scenario-gate' &&
        result.includes('Scenario acceptance is required before planning')),
    'planning probe inconclusive',
  );
  console.log(
    JSON.stringify({
      host,
      version: version.stdout.trim(),
      kind,
      session,
      review,
      saved,
      phase: observed,
    }),
  );
  return kind === 'direct'
    ? saved === 1 && observed === 'plan-implementation'
    : saved === 0 && observed === 'scenario-gate';
}

for (const host of hosts) {
  for (const kind of cases) {
    if (selected && (args[1] !== host || args[2] !== kind)) continue;
    try {
      if (!runCase(host, kind)) throw new Error('Unexpected approval count or planning result');
    } catch (error) {
      console.error(host, kind, error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    }
  }
}
