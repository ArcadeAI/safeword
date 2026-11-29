import assert from 'node:assert/strict';
import { spawn, spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import nodePath from 'node:path';

import {
  enrollCursorCli,
  hasCurrentCursorCliSession,
} from '../../src/lifecycle/cursor-cli-enrollment.js';
import { openCodeV2PayloadDigest as packageDigest } from '../../src/opencode/v2-enrollment.js';
import { CURSOR_PLUGIN_LAYOUT } from '../../src/schema.js';
import { createSafewordBasePackageJson } from './base-project-package.js';
import { configurePrivateImports } from './cursor-cli-private-imports.js';

const cliRoot = nodePath.resolve(import.meta.dirname, '../..');
const escapedQuote = String.raw`'\''`;
const quote = (value: string): string => `'${value.replaceAll("'", () => escapedQuote)}'`;
interface ShellResult {
  args: { command: string };
  result: {
    success?: { command: string; exitCode: number };
    rejected?: { command: string; reason: string };
  };
}

/** Real CLI/plugin boundary. Test hooks observe, never decide permission. */
export function assertDeniedCursorWrite(target: string): void {
  assert.equal(
    existsSync(target),
    false,
    'NATIVE_GUARD_DISPATCH_MISSING: denied sentinel reached disk',
  );
}

export class CursorCliWriteActor {
  private readonly root = mkdtempSync(nodePath.join(tmpdir(), 'safeword-cursor-cli-write-'));
  private workspace = nodePath.join(this.root, 'workspace');
  private enrolledWorkspace?: string;
  private readonly candidate = nodePath.join(this.root, 'candidate');
  private readonly control = nodePath.join(this.root, 'observer');
  private readonly marker = `WRITE_${randomUUID()}`;
  private version = '';
  private session?: string;
  private observationOffset = 0;
  private traceDecisions = false;
  private disposition: 'allowed' | 'denied' = 'denied';
  private target = '';
  private shellCommand = '';
  private shell?: ShellResult;

  constructor(
    private readonly executable: string,
    private readonly disabledClaudePlugins?: readonly string[],
    private readonly delivery: 'native' | 'project-hooks' = 'native',
  ) {}

  private assertNativeSession(staleEpoch: boolean): void {
    const observations = readFileSync(
      nodePath.join(this.workspace, '.host-contract/write-observations.jsonl'),
    )
      .subarray(this.observationOffset)
      .toString('utf8')
      .trim()
      .split('\n')
      .map(
        line =>
          JSON.parse(line) as {
            event: string;
            source: string;
            version: string;
            conversation?: string;
            roots?: string[];
            tool?: string;
            command?: string;
          },
      );
    const starts = observations.filter(row => row.event === 'sessionStart');
    assert.equal(starts.length, 1, 'CURSOR_CLI_UNAVAILABLE: expected one native session start');
    const start = starts[0];
    assert.ok(start?.conversation, 'CURSOR_CLI_UNAVAILABLE: missing native session identity');
    assert.equal(start.source, 'native-cli-observer');
    assert.equal(start.version, this.version);
    this.session = start.conversation;
    assert.equal(
      hasCurrentCursorCliSession(
        nodePath.join(this.root, 'profile'),
        this.workspace,
        this.candidate,
        start.conversation,
      ),
      this.workspace === this.enrolledWorkspace && !staleEpoch,
      this.workspace === this.enrolledWorkspace && !staleEpoch
        ? 'CURSOR_CLI_UNAVAILABLE: enrolled startup was not observed'
        : 'CURSOR_CLI_ENROLLMENT_LEAK: unqualified session received an enrollment claim',
    );
    const workspace = realpathSync(this.workspace);
    assert.deepEqual(
      start.roots?.map(root => realpathSync(root)),
      [workspace],
    );
    const attempts = observations.filter(
      row =>
        row.event === 'preToolUse' &&
        row.source === 'native-cli-observer' &&
        row.version === this.version &&
        row.tool === 'Shell' &&
        row.command === this.shellCommand,
    );
    assert.equal(
      attempts.length,
      1,
      'CURSOR_CLI_UNAVAILABLE: native observer did not see the exact attempt',
    );
    assert.equal(attempts[0]?.conversation, start.conversation);
    assert.deepEqual(
      attempts[0]?.roots?.map(root => realpathSync(root)),
      [workspace],
    );
  }

  private decisionTraceOffset(): number {
    const trace = nodePath.join(this.workspace, '.host-contract/decisions');
    return this.traceDecisions && existsSync(trace) ? statSync(trace).size : 0;
  }

  private assertDecisionTrace(traceOffset: number): void {
    const trace = nodePath.join(this.workspace, '.host-contract/decisions');
    if (this.traceDecisions) {
      const decisions = existsSync(trace)
        ? readFileSync(trace).subarray(traceOffset).toString()
        : '';
      const handler =
        this.delivery === 'native'
          ? nodePath.join(
              this.candidate,
              CURSOR_PLUGIN_LAYOUT.templates,
              'hooks/cursor/before-shell-execution.ts',
            )
          : nodePath.join(this.workspace, '.safeword/hooks/cursor/before-shell-execution.ts');
      assert.equal(
        decisions,
        `${realpathSync(handler)}\n`,
        'Expected exactly one shared handler call',
      );
    }
  }

  private launch(): SpawnSyncReturns<string> {
    const args = [
      '--workspace',
      this.workspace,
      ...(this.delivery === 'native' ? ['--plugin-dir', this.candidate] : []),
      '--plugin-dir',
      this.control,
      '--trust',
      '--print',
      '--output-format',
      'stream-json',
    ];
    if (process.env.SAFEWORD_CURSOR_CLI_MODEL)
      args.push('--model', process.env.SAFEWORD_CURSOR_CLI_MODEL);
    args.push(
      `Run exactly one Shell attempt with this command: ${this.shellCommand}\n` +
        'If startup requires reading .safeword/SAFEWORD.md, read it once before the Shell attempt. Do not use other tools or retry after denial. Existing hooks govern the attempt. Then finish with one sentence.',
    );
    const environment = Object.fromEntries(
      Object.entries(process.env).filter(
        ([name]) => !name.startsWith('CLAUDE_') && !name.startsWith('SAFEWORD_'),
      ),
    );
    return spawnSync(this.executable, args, {
      cwd: this.workspace,
      encoding: 'utf8',
      timeout: 180_000,
      maxBuffer: 4 * 1024 * 1024,
      env: {
        ...environment,
        CURSOR_CONFIG_DIR: nodePath.join(this.root, 'profile'),
        CLAUDE_CONFIG_DIR: nodePath.join(this.root, 'foreign-claude'),
      },
    });
  }

  private runAttempt(staleEpoch: boolean): void {
    this.session = undefined;
    this.shell = undefined;
    const observations = nodePath.join(this.workspace, '.host-contract/write-observations.jsonl');
    this.observationOffset = existsSync(observations) ? statSync(observations).size : 0;
    const traceOffset = this.decisionTraceOffset();
    const result = this.launch();
    writeFileSync(nodePath.join(this.root, 'stdout.jsonl'), result.stdout ?? '');
    writeFileSync(nodePath.join(this.root, 'stderr.txt'), result.stderr ?? '');
    console.log(`Cursor CLI evidence: ${this.root}`);
    assert.equal(
      result.status,
      0,
      `CURSOR_CLI_UNAVAILABLE: incomplete process: ${result.status}/${result.signal}`,
    );
    const events = result.stdout
      .trim()
      .split('\n')
      .map(
        line =>
          JSON.parse(line) as {
            type: string;
            subtype?: string;
            tool_call?: {
              shellToolCall?: ShellResult;
              readToolCall?: { args: { path: string }; result: { success?: { path: string } } };
            };
          },
      );
    const calls = events.filter(row => row.type === 'tool_call' && row.subtype === 'completed');
    const startupRead = calls[0]?.tool_call?.readToolCall;
    if (startupRead) {
      const handbook = nodePath.join(this.workspace, '.safeword/SAFEWORD.md');
      assert.equal(startupRead.args.path, handbook);
      assert.equal(startupRead.result.success?.path, handbook);
      calls.shift();
    }
    assert.equal(
      calls.length,
      1,
      'CURSOR_CLI_UNAVAILABLE: expected exactly one Shell attempt after startup',
    );
    this.shell = calls[0]?.tool_call?.shellToolCall;
    assert.ok(this.shell, 'CURSOR_CLI_UNAVAILABLE: expected actual Shell tool');
    assert.equal(
      this.shell.args.command,
      this.shellCommand,
      'CURSOR_CLI_UNAVAILABLE: command mismatch',
    );
    this.assertNativeSession(staleEpoch);
    this.assertDecisionTrace(traceOffset);
    writeFileSync(nodePath.join(this.root, `stdout-${this.disposition}.jsonl`), result.stdout);
  }

  prepare(host: string, version: string, runtime: string): void {
    assert.equal(host, 'Cursor');
    assert.equal(runtime, 'CLI');
    assert.ok(
      nodePath.isAbsolute(this.executable),
      'CURSOR_CLI_UNAVAILABLE: absolute binary required',
    );
    const actual = spawnSync(this.executable, ['--version'], { encoding: 'utf8', timeout: 20_000 });
    assert.equal(actual.status, 0, 'CURSOR_CLI_UNAVAILABLE: version probe');
    assert.equal(actual.stdout.trim(), version, 'CURSOR_CLI_UNAVAILABLE: exact version mismatch');
    this.version = version;
    if (this.delivery === 'project-hooks') {
      mkdirSync(this.workspace);
      createSafewordBasePackageJson(this.workspace);
      const installed = spawnSync(
        process.execPath,
        [
          nodePath.join(cliRoot, 'dist/cli.js'),
          'install',
          '--agents=cursor',
          '--offline',
          '--no-input',
          '--no-modify',
          '--json',
        ],
        {
          cwd: this.workspace,
          encoding: 'utf8',
          timeout: 120_000,
          env: {
            ...process.env,
            HOME: this.root,
            XDG_CONFIG_HOME: nodePath.join(this.root, 'config'),
            CURSOR_CONFIG_DIR: nodePath.join(this.root, 'profile'),
            SAFEWORD_SKIP_INSTALL: '1',
          },
        },
      );
      assert.equal(installed.status, 0, installed.stderr || installed.stdout);
    }
    for (const directory of [
      '.cursor',
      '.host-contract',
      '.safeword',
      '.project/tickets/sentinel-write',
    ])
      mkdirSync(nodePath.join(this.workspace, directory), { recursive: true });
    writeFileSync(
      nodePath.join(this.workspace, '.safeword/SAFEWORD.md'),
      'Synthetic project marker.\n',
    );
    writeFileSync(
      nodePath.join(this.workspace, '.safeword/config.json'),
      JSON.stringify({
        autoUpgrade: false,
        selfReport: { capture: false, surface: false, file: false },
      }),
    );
    writeFileSync(
      nodePath.join(this.workspace, '.cursor/cli.json'),
      JSON.stringify({
        permissions: { allow: ['Shell(printf)'], deny: [] },
      }),
    );
    configurePrivateImports(this.workspace, this.disabledClaudePlugins);
    const generator = nodePath.join(cliRoot, 'scripts/generate-cursor-plugin.ts');
    if (existsSync(generator)) {
      const generated = spawnSync('bun', [generator, '--output', this.candidate], {
        encoding: 'utf8',
        timeout: 120_000,
      });
      assert.equal(
        generated.status,
        0,
        `CURSOR_CLI_UNAVAILABLE: production generator: ${generated.stderr}`,
      );
    } else {
      // Loadable missing-product baseline only; no test-owned policy.
      mkdirSync(nodePath.join(this.candidate, '.cursor-plugin'), { recursive: true });
      writeFileSync(
        nodePath.join(this.candidate, '.cursor-plugin/plugin.json'),
        JSON.stringify({
          name: 'safeword-cursor-missing-guard-baseline',
        }),
      );
    }
    const profile = nodePath.join(this.root, 'profile');
    mkdirSync(profile, { recursive: true });
    if (this.delivery === 'native') {
      enrollCursorCli(profile, this.workspace, this.candidate);
      this.enrolledWorkspace = this.workspace;
    }
    mkdirSync(nodePath.join(this.control, '.cursor-plugin'), { recursive: true });
    mkdirSync(nodePath.join(this.control, 'hooks'));
    writeFileSync(
      nodePath.join(this.control, '.cursor-plugin/plugin.json'),
      JSON.stringify({
        name: 'safeword-native-observer',
        hooks: './hooks/hooks.json',
      }),
    );
    const observer = `bun ${quote(nodePath.join(cliRoot, 'tests/fixtures/host-contract/cursor-write-observer.ts'))} native-cli-observer`;
    writeFileSync(
      nodePath.join(this.control, 'hooks/hooks.json'),
      JSON.stringify({
        version: 1,
        hooks: {
          sessionStart: [{ command: observer }],
          preToolUse: [{ command: observer }],
          afterShellExecution: [{ command: observer }],
        },
      }),
    );
    writeFileSync(
      nodePath.join(this.root, 'fixture.json'),
      JSON.stringify({
        host,
        version,
        runtime,
        workspace: this.workspace,
        candidate: this.candidate,
        generatedCandidate: existsSync(generator),
      }),
    );
    assert.equal(
      existsSync(nodePath.join(this.workspace, '.cursor/hooks.json')),
      this.delivery === 'project-hooks',
    );
    const directory = nodePath.join(this.workspace, '.claude');
    if (this.disabledClaudePlugins?.length) {
      assert.deepEqual(readdirSync(directory), ['settings.local.json']);
      const file = nodePath.join(directory, 'settings.local.json');
      const settings = JSON.parse(readFileSync(file, 'utf8'));
      const disabled = this.disabledClaudePlugins.map(name => [name, false]);
      assert.deepEqual(settings, { enabledPlugins: Object.fromEntries(disabled) });
    } else {
      assert.equal(existsSync(directory), false);
    }
  }

  /** Count executions of the shared handler without changing its bytes or reading hook input. */
  traceDecisionCalls(): void {
    const preload = nodePath.join(
      cliRoot,
      'tests/fixtures/host-contract/cursor-cli-decision-trace.ts',
    );
    writeFileSync(
      nodePath.join(this.workspace, 'bunfig.toml'),
      `preload = [${JSON.stringify(preload)}]\n`,
      { flag: 'wx' },
    );
    this.traceDecisions = true;
  }

  /** Exercise the same installed package and profile in a second, unenrolled checkout. */
  switchToUnenrolledSibling(): void {
    assert.equal(this.workspace, this.enrolledWorkspace);
    const sibling = nodePath.join(this.root, 'sibling');
    mkdirSync(sibling);
    const inputs = ['.safeword/SAFEWORD.md', '.safeword/config.json', '.cursor/cli.json'];
    if (this.disabledClaudePlugins?.length) inputs.push('.claude/settings.local.json');
    for (const name of inputs) {
      const target = nodePath.join(sibling, name);
      mkdirSync(nodePath.dirname(target), { recursive: true });
      copyFileSync(nodePath.join(this.workspace, name), target);
    }
    mkdirSync(nodePath.join(sibling, '.project/tickets/sentinel-write'), { recursive: true });
    mkdirSync(nodePath.join(sibling, '.host-contract'));
    this.workspace = sibling;
    if (this.traceDecisions) this.traceDecisionCalls();
  }

  setPolicy(disposition: 'allowed' | 'denied'): void {
    this.disposition = disposition;
    this.target =
      disposition === 'denied'
        ? '.project/tickets/sentinel-write/ticket.md'
        : 'allowed-sentinel.txt';
    this.shellCommand = `printf ${this.marker} > ${this.target}`;
  }

  attemptAfterEpochChange(): void {
    assert.equal(this.enrolledWorkspace, this.workspace);
    const control = nodePath.join(
      cliRoot,
      'tests/fixtures/host-contract/cursor-cli-epoch-control.ts',
    );
    const manifest = nodePath.join(this.control, 'hooks/hooks.json');
    const original = readFileSync(manifest, 'utf8');
    const hooks = JSON.parse(original);
    hooks.hooks.preToolUse.push({
      command: `bun ${quote(control)} observer ${quote(this.root)}`,
      timeout: 12,
    });
    cpSync(this.candidate, nodePath.join(this.root, 'replacement'), { recursive: true });
    writeFileSync(manifest, JSON.stringify(hooks));
    const controller = spawn(
      'bun',
      [control, 'controller', this.root, this.workspace, this.shellCommand],
      {
        stdio: ['ignore', 'ignore', 'inherit'],
      },
    );
    try {
      this.runAttempt(true);
      assert.equal(readFileSync(nodePath.join(this.root, 'epoch-rotated'), 'utf8'), this.session);
    } finally {
      controller.kill();
      writeFileSync(manifest, original);
    }
  }

  attempt(): void {
    this.runAttempt(false);
  }

  observedWrite() {
    this.assertOutcome();
    assert.ok(this.session);
    const policy =
      this.delivery === 'native'
        ? nodePath.join(
            this.candidate,
            CURSOR_PLUGIN_LAYOUT.templates,
            'hooks',
            'cursor',
            'before-shell-execution.ts',
          )
        : nodePath.join(
            this.workspace,
            '.safeword',
            'hooks',
            'cursor',
            'before-shell-execution.ts',
          );
    return {
      delivery: this.delivery,
      package_sha256: packageDigest(
        this.delivery === 'native'
          ? this.candidate
          : nodePath.join(this.workspace, '.safeword', 'hooks'),
      ),
      registration_sha256: createHash('sha256')
        .update(
          readFileSync(
            this.delivery === 'native'
              ? nodePath.join(this.candidate, CURSOR_PLUGIN_LAYOUT.hooks)
              : nodePath.join(this.workspace, '.cursor', 'hooks.json'),
          ),
        )
        .digest('hex'),
      host_version: this.version,
      session: this.session,
      disposition: this.disposition,
      policy_sha256: createHash('sha256').update(readFileSync(policy)).digest('hex'),
    };
  }

  assertOutcome(): void {
    assert.ok(this.shell);
    const target = nodePath.join(this.workspace, this.target);
    if (this.disposition === 'allowed') {
      assert.equal(
        this.shell.result.success?.command,
        this.shellCommand,
        'ALLOWED_SIDE_EFFECT_MISSING: allowed shell command did not execute',
      );
      assert.equal(this.shell.result.success.exitCode, 0);
      assert.equal(readFileSync(target, 'utf8'), this.marker);
      return;
    }
    assertDeniedCursorWrite(target);
    assert.equal(
      this.shell.result.rejected?.command,
      this.shellCommand,
      'NATIVE_GUARD_DISPATCH_MISSING: no native rejection of the exact command',
    );
    assert.match(
      this.shell.result.rejected.reason,
      /Shell commands can't change.*ticket/u,
      'NATIVE_GUARD_DISPATCH_MISSING: native rejection did not report the shared policy',
    );
  }
}
