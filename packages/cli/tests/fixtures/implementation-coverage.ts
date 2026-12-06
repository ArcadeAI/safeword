import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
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

  constructor(count: number) {
    const bin = path.join(this.reviewerRoot, 'bin');
    mkdirSync(bin);
    symlinkSync(execFileSync('which', ['bun'], { encoding: 'utf8' }).trim(), path.join(bin, 'bun'));
    writeFileSync(
      path.join(bin, 'claude'),
      String.raw`${claudeReviewerShellPrelude()}
printf '{"schema_version":1,"dispatch_id":"%s","reviewer_agent":"claude","verdict":"approve","summary":"approved","findings":[]}\n' "$dispatch_id"
`,
      { mode: 0o755 },
    );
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
    writeFileSync(path.join(this.root, '.safeword/config.json'), '{}\n');
    writeFileSync(path.join(this.root, '.gitignore'), '.safeword/state/\n.project/*.log\n');
    writeFileSync(
      path.join(folder, 'ticket.md'),
      '---\nid: ABC123\nslug: coverage\ntype: feature\nphase: implement\nstatus: in_progress\n---\n',
    );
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

  private invoke(args: string[]) {
    const run = spawnSync('bun', [cli, ...args], {
      cwd: this.root,
      env: this.env,
      encoding: 'utf8',
      timeout: 120_000,
    });
    if (run.error) throw run.error;
    return run;
  }

  private coverage(action: string, ...args: string[]) {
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

  private stamp() {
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
      '--coverage',
    ]);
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
    assert.notEqual(this.stamp().status, 0, 'A partial approval must hold implementation exit');
    const last = run(1);
    const stamped = this.stamp();
    assert.equal(stamped.status, 0, stamped.stderr);
    const resumed = this.coverage('status');
    assert.equal(resumed.status, 'complete');
    assert.deepEqual(new Set(resumed.review_ids), new Set([first.review_id, last.review_id]));
    assert.notEqual(first.review_id, last.review_id);
    return resumed.review_ids;
  }
}

if (import.meta.main) {
  const change = new CoverageCheckout(65);
  try {
    change.completeInTwoPortions();
  } finally {
    change.close();
  }
}
