import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Use the public CLI to observe which logical changes the coordinator can actually send. */
export function proveArchivePreview(): void {
  const cwd = mkdtempSync(path.join(tmpdir(), 'review-archive-'));
  const source = mkdtempSync(path.join(tmpdir(), 'archive-members-'));
  try {
    const git = (...args: string[]) => execFileSync('git', args, { cwd, stdio: 'pipe' });
    git('init', '-b', 'main');
    const ticket = path.join(cwd, '.project/tickets/ABC123-coverage');
    mkdirSync(ticket, { recursive: true });
    writeFileSync(path.join(ticket, 'ticket.md'), '---\nid: ABC123\nphase: implement\n---\n');
    git('add', '.');
    git(
      '-c',
      'user.name=Test',
      '-c',
      'user.email=test@example.invalid',
      '-c',
      'commit.gpgsign=false',
      'commit',
      '-m',
      'baseline',
    );
    git('switch', '-c', 'work');
    for (let i = 0; i < 70; i++)
      writeFileSync(path.join(source, `record-${i}.txt`), `ledger row ${i}\n`);
    execFileSync('tar', ['-czf', path.join(cwd, 'evidence.tar.gz'), '-C', source, '.']);
    writeFileSync(path.join(cwd, 'broken.tar.gz'), 'incomplete archive');
    const cli = fileURLToPath(new URL('../../dist/cli.js', import.meta.url));
    const output = execFileSync(
      'bun',
      [cli, 'review', 'coverage', 'preview', '--ticket', 'ABC123', '--json'],
      { cwd, encoding: 'utf8' },
    );
    const data = JSON.parse(output).data;
    assert.deepEqual(
      data.unsupported.map((row: { path: string }) => row.path),
      ['broken.tar.gz'],
      'A readable multipart archive must have a bounded route while a malformed archive remains named',
    );
    assert.ok(data.portions.length >= 2);
    for (const portion of data.portions) assert.ok(portion.targets.length <= 64);
  } finally {
    rmSync(source, { recursive: true, force: true });
    rmSync(cwd, { recursive: true, force: true });
  }
}

if (import.meta.main) proveArchivePreview();
