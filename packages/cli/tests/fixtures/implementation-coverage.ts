import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import {
  closeSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { claudeReviewerShellPrelude, createTrustedReviewerDirectory } from '../review-fixtures.js';

const cli = fileURLToPath(new URL('../../dist/cli.js', import.meta.url));
const ticket = 'ABC123-coverage';

/** Drive the installed CLI in a disposable change. Only the reviewer transport is scripted. */
export class CoverageCheckout {
  private readonly reviewerRoot = createTrustedReviewerDirectory('coverage-');
  private readonly env: NodeJS.ProcessEnv;
  readonly root = mkdtempSync(path.join(tmpdir(), 'safeword-coverage-'));

  constructor(
    count: number,
    python?: string,
    findings = [{ severity: 'error', message: 'Correct the boundary condition' }],
  ) {
    const bin = path.join(this.reviewerRoot, 'bin');
    mkdirSync(bin);
    symlinkSync(execFileSync('which', ['bun'], { encoding: 'utf8' }).trim(), path.join(bin, 'bun'));
    writeFileSync(
      path.join(bin, 'claude'),
      String.raw`${claudeReviewerShellPrelude()}
printf '\nPROVIDER_SUBMISSION %s\n' "$dispatch_id" >> "$0.trace"
printf '%s' "$payload" > "$0.packet.$dispatch_id"
if printf '%s' "$payload" | /usr/bin/grep -q 'reject-this-source' && ! printf '%s' "$payload" | /usr/bin/grep -q 'withdrawn'; then
  printf '{"schema_version":1,"dispatch_id":"%s","reviewer_agent":"claude","verdict":"request_changes","summary":"Repair the implementation","findings":${JSON.stringify(findings)}}\n' "$dispatch_id"
  exit 0
fi
printf '{"schema_version":1,"dispatch_id":"%s","reviewer_agent":"claude","verdict":"approve","summary":"approved","findings":[]}\n' "$dispatch_id"
`,
      { mode: 0o755 },
    );
    if (python) symlinkSync(python, path.join(bin, 'python3'));
    this.env = {
      ...process.env,
      CODEX_THREAD_ID: 'fixture',
      NODE_ENV: 'test',
      SAFEWORD_AGENT_RUNTIME: 'codex',
      SAFEWORD_NO_UPDATE_CHECK: '1',
      SAFEWORD_REVIEW_KEY_ROOT: this.reviewerRoot,
      PATH: [bin, '/usr/bin', '/bin'].join(path.delimiter),
    };
    const git = (...args: string[]) => execFileSync('git', args, { cwd: this.root, stdio: 'pipe' });
    git('init', '-b', 'main');
    const folder = path.join(this.root, '.project', 'tickets', ticket);
    mkdirSync(folder, { recursive: true });
    mkdirSync(path.join(this.root, '.safeword'));
    writeFileSync(path.join(this.root, '.safeword/enrolled'), '');
    writeFileSync(path.join(this.root, '.safeword/config.json'), '{}\n');
    writeFileSync(path.join(this.root, '.gitignore'), '.safeword/state/\n.project/*.log\n');
    writeFileSync(
      path.join(folder, 'ticket.md'),
      '---\nid: ABC123\nslug: coverage\ntype: feature\nphase: implement\nstatus: in_progress\n---\n',
    );
    if (count >= 65) writeFileSync(path.join(this.root, 'source-65.txt'), 'baseline 65\n');
    git('add', '.');
    git(
      '-c',
      'user.name=Fixture',
      '-c',
      'user.email=fixture@example.invalid',
      '-c',
      'commit.gpgsign=false',
      'commit',
      '-m',
      'base',
    );
    git('switch', '-c', 'coverage');
    for (let i = 1; i <= count; i++) {
      writeFileSync(
        path.join(this.root, `source-${String(i).padStart(2, '0')}.txt`),
        `item ${i}\n`,
      );
    }
  }

  invoke(args: string[], environment = this.env, executable = cli) {
    const run = spawnSync('bun', [executable, ...args], {
      cwd: this.root,
      env: environment,
      encoding: 'utf8',
      timeout: 120_000,
    });
    if (run.error) throw run.error;
    return run;
  }

  coverage(action: string, ...args: string[]) {
    const run = this.invoke([
      'review',
      'coverage',
      action,
      '--ticket',
      'ABC123',
      ...args,
      '--json',
    ]);
    assert.equal(
      run.status,
      0,
      `Coverage ${action} must return the implementation inventory: ${run.stderr} ${run.stdout}`,
    );
    return JSON.parse(run.stdout).data;
  }

  stamp(reviewId?: string) {
    return this.invoke([
      'project',
      'runtime',
      'write-review-stamp',
      '--',
      '--phase',
      'implement',
      '--ticket',
      ticket,
      '--author-agent',
      'codex',
      '--reviewer-agent',
      'claude',
      '--independence',
      'cross-agent',
      ...(reviewId ? ['--review-id', reviewId] : ['--coverage']),
    ]);
  }

  versioned(args: string[], executable: string) {
    return this.invoke(args, { ...this.env, SAFEWORD_PLUGIN_CLI: executable }, executable);
  }

  verifyRecordedStamps(ledgerModule: string, verifyModule: string, executable: string) {
    const code = [
      'const {parseReviewStamps,gatePhaseAdvance} = await import(process.argv[1]);',
      'const {verifiedStamps} = await import(process.argv[2]);',
      'const scope = "ABC123-coverage:phase@implement";',
      'const ledger = await Bun.file(".project/skill-invocations.log").text();',
      'const stamps=parseReviewStamps(ledger); const verified=verifiedStamps(stamps,process.cwd(),scope);',
      'const answer = gatePhaseAdvance(scope, verified);',
      'console.log(JSON.stringify(answer));',
    ].join('\n');
    const stdout = execFileSync('bun', ['-e', code, ledgerModule, verifyModule], {
      cwd: this.root,
      env: { ...this.env, SAFEWORD_PLUGIN_CLI: executable },
      encoding: 'utf8',
    });
    return JSON.parse(stdout).ok;
  }

  startFinish() {
    return spawn('bun', [cli, 'review', 'coverage', 'finish', '--ticket', 'ABC123'], {
      cwd: this.root,
      env: this.env,
      timeout: 120_000,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  }

  finishWithTrace() {
    // Both the real CLI progress stream and the scripted transport append to this file.
    const trace = path.join(this.reviewerRoot, 'bin', 'claude.trace');
    writeFileSync(trace, '');
    const output = openSync(trace, 'a');
    try {
      const run = spawnSync('bun', [cli, 'review', 'coverage', 'finish', '--ticket', 'ABC123'], {
        cwd: this.root,
        env: this.env,
        timeout: 120_000,
        stdio: ['ignore', output, output],
      });
      if (run.error) throw run.error;
      return { status: run.status, text: readFileSync(trace, 'utf8') };
    } finally {
      closeSync(output);
    }
  }

  receivedPackets(): string[] {
    const bin = path.join(this.reviewerRoot, 'bin');
    return readdirSync(bin)
      .filter(file => file.startsWith('claude.packet.'))
      .map(file => readFileSync(path.join(bin, file), 'utf8'));
  }

  asClaude(args: string[]) {
    const env: NodeJS.ProcessEnv = {
      ...this.env,
      SAFEWORD_AGENT_RUNTIME: 'claude',
      CLAUDECODE: '1',
    };
    delete env.CODEX_THREAD_ID;
    return this.invoke(args, env);
  }

  close(): void {
    rmSync(this.root, { recursive: true, force: true });
    rmSync(this.reviewerRoot, { recursive: true, force: true });
  }

  completeInTwoPortions(): string[] {
    const preview = this.coverage('preview');
    assert.deepEqual(
      preview.portions.map((p: { targets: string[] }) => p.targets.length),
      [64, 1],
    );
    const run = (index: number) =>
      this.coverage(
        'run',
        '--preview',
        preview.identity,
        '--portion',
        preview.portions[index].selector,
      );
    const first = run(0);
    assert.deepEqual(this.coverage('status').uncovered, ['source-65.txt']);
    const partial = this.stamp();
    assert.notEqual(partial.status, 0, 'A partial approval must hold implementation exit');
    assert.match(partial.stdout + partial.stderr, /source-65\.txt/u);
    const last = run(1);
    const stamped = this.stamp();
    assert.equal(stamped.status, 0, stamped.stdout + stamped.stderr);
    assert.ok(stamped.stdout.includes(first.review_id) && stamped.stdout.includes(last.review_id));
    const resumed = this.coverage('status');
    assert.equal(resumed.status, 'complete');
    assert.deepEqual(new Set(resumed.review_ids), new Set([first.review_id, last.review_id]));
    assert.notEqual(first.review_id, last.review_id);
    return resumed.review_ids;
  }

  recoverRejectedPortion(withdrawn = false): string[] {
    const edit = (name: string, content: string) => {
      writeFileSync(path.join(this.root, name), content);
    };
    const dispatch = (followUp?: string) => {
      const preview = this.coverage('preview');
      const args = [
        'review',
        'coverage',
        'run',
        '--ticket',
        'ABC123',
        '--preview',
        preview.identity,
        '--portion',
        preview.portions[0].selector,
        '--json',
      ];
      if (followUp) args.push('--follow-up', followUp);
      const result = this.invoke(args);
      const response = JSON.parse(result.stdout);
      assert.ok(response.data?.review_id, result.stdout + result.stderr);
      return response.data;
    };
    edit('source-01.txt', 'reject-this-source');
    const rejection = dispatch();
    assert.equal(rejection.status, 'changes_requested');
    execFileSync('git', ['branch', '-m', 'renamed-coverage'], { cwd: this.root });
    if (withdrawn) rmSync(path.join(this.root, 'source-01.txt'));
    else edit('source-01.txt', 'fixed');
    edit('added-test.txt', 'boundary test');
    assert.equal(dispatch().status, 'approved');
    assert.deepEqual(this.coverage('status').uncovered, ['source-01.txt']);
    const blocked = this.stamp();
    assert.notEqual(blocked.status, 0);
    assert.match(blocked.stdout + blocked.stderr, /source-01\.txt/u);
    assert.equal(dispatch(rejection.review_id).status, 'approved');
    assert.equal(this.coverage('status').status, 'complete');
    const cleared = this.stamp();
    assert.equal(cleared.status, 0, cleared.stdout + cleared.stderr);
    edit('source-01.txt', 'revised again');
    assert.deepEqual(this.coverage('status').uncovered, ['source-01.txt']);
    assert.notEqual(this.stamp().status, 0);
    return this.coverage('status').uncovered;
  }
}

if (import.meta.main) {
  const recovery = process.argv.includes('--recovery');
  const change = new CoverageCheckout(recovery ? 1 : 65);
  try {
    if (recovery) change.recoverRejectedPortion(process.argv.includes('--withdrawn'));
    else change.completeInTwoPortions();
  } finally {
    change.close();
  }
}
