import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';

import { closestDefaultMergeBase } from '../../templates/hooks/lib/closest-base-ref.js';
import { currentWorkFiles } from '../../templates/hooks/lib/verify-stamp-claims.js';
import { resolveTicketDirectory } from '../utils/product-plan-contract.js';
import { archiveChanges } from './coverage-archive.js';
import { prepareReviewPacket } from './packet.js';
import { decodeReviewText } from './text.js';

export const coverageDigest = (value: string | Buffer): string =>
  createHash('sha256').update(value).digest('hex');

export interface CoverageSubject {
  readonly member?: string;
  readonly path: string;
  readonly identity: string;
  readonly content: string;
  readonly lineage: string;
}

export interface CoveragePortion {
  readonly selector: string;
  readonly subjects: readonly CoverageSubject[];
}

export function coverageGit(cwd: string, args: readonly string[], maxBuffer = 1024 * 1024): Buffer {
  return execFileSync('git', ['--no-replace-objects', ...args], {
    cwd,
    maxBuffer,
    timeout: 5000,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

export function currentFile(cwd: string, relative: string) {
  const prepared = prepareReviewPacket(cwd, 'quality-review', [relative]);
  try {
    const file = prepared.packet.logical_files[0];
    if (file?.path !== relative || prepared.sourceChanged())
      throw new Error('Source changed during capture');
    return file;
  } finally {
    prepared.cleanup();
  }
}

function baselineEntries(cwd: string, base: string, files: readonly string[]) {
  if (files.length === 0) return new Map<string, string>();
  const entries = coverageGit(cwd, [
    'ls-tree',
    '-z',
    base,
    '--',
    ...files.map(file => `:(literal)${file}`),
  ]);
  return new Map(
    entries
      .toString('utf8')
      .split('\0')
      .filter(Boolean)
      .map(entry => [entry.slice(entry.indexOf('\t') + 1), entry]),
  );
}

function sourceMode(cwd: string, relative: string) {
  const absolute = path.resolve(cwd, relative);
  const stat = lstatSync(absolute, { throwIfNoEntry: false });
  if (!stat) return 'deleted';
  if (!stat.isFile() || realpathSync(absolute) !== absolute)
    throw new Error('Unsupported source type');
  return stat.mode & 0o111 ? '100755' : '100644';
}

function deletedContent(cwd: string, entry: string | undefined, relative: string) {
  if (!entry) throw new Error('No reviewable baseline or current file');
  const oid = entry.split(' ', 3)[2]?.split('\t', 1)[0];
  if (!oid || !/^[a-f0-9]{40,64}$/u.test(oid)) throw new Error('Invalid baseline blob');
  const before = decodeReviewText(
    coverageGit(cwd, ['cat-file', 'blob', oid], 256 * 1024),
    relative,
  );
  if (before.includes('\0')) throw new Error('Unsupported binary deletion');
  return { deleted: true, before };
}

function capture(cwd: string, entry: string | undefined, relative: string): CoverageSubject {
  if (entry && !/^100(?:644|755) blob /u.test(entry)) throw new Error('Unsupported baseline entry');
  const mode = sourceMode(cwd, relative);
  const contents =
    mode === 'deleted' ? deletedContent(cwd, entry, relative) : currentFile(cwd, relative);
  const content = JSON.stringify({ path: relative, base: entry, mode, contents });
  if (Buffer.byteLength(content) > 256 * 1024)
    throw new Error('Rendered change exceeds the per-file review budget');
  const lineage = coverageDigest('content' in contents ? contents.content : contents.before);
  return { path: relative, identity: coverageDigest(content), lineage, content };
}

export function partition(
  subjects: CoverageSubject[],
  context: readonly string[],
): CoveragePortion[] {
  const portions: CoveragePortion[] = [];
  let group: CoverageSubject[] = [];
  let size = 0;
  const flush = () => {
    if (group.length > 0) {
      const ids = group.map(s => s.identity);
      portions.push({ selector: coverageDigest(JSON.stringify(ids)), subjects: group });
    }
    group = [];
    size = 0;
  };
  for (const subject of subjects) {
    const bytes = Buffer.byteLength(JSON.stringify(subject.content)) + 512;
    if (group.length + context.length >= 64 || size + bytes > 1024 * 1024 - 4096) flush();
    group.push(subject);
    size += bytes;
  }
  flush();
  return portions;
}

function captureFiles(
  cwd: string,
  files: string[],
  entries: Map<string, string>,
  staged: Set<string>,
  unstaged: Set<string>,
) {
  const subjects: CoverageSubject[] = [];
  const archiveSubjects: CoverageSubject[] = [];
  const unsupported: { path: string; reason: string }[] = [];
  for (const relative of files) {
    try {
      if (relative.startsWith('.safeword/state/') || relative.startsWith('.git/')) {
        throw new Error('Private workflow state requires separate review and remains outstanding');
      }
      if (staged.has(relative) && unstaged.has(relative))
        throw new Error('Staged and working copies differ; reconcile them before review');
      if (/\.(?:tar\.gz|tgz)$/u.test(relative)) {
        archiveSubjects.push(
          ...archiveChanges(cwd, relative, entries.get(relative), sourceMode(cwd, relative)),
        );
      } else subjects.push(capture(cwd, entries.get(relative), relative));
    } catch (error) {
      unsupported.push({
        path: relative,
        reason: error instanceof Error ? error.message : 'Capture failed',
      });
    }
  }
  return { subjects, archiveSubjects, unsupported };
}

export interface DispatchLineage {
  readonly policy: string;
  readonly base: string;
  readonly head: string;
}

/** A new baseline may reuse an original job only along the same first-parent branch history. */
export function continuesDispatch(
  cwd: string,
  current: DispatchLineage,
  original: DispatchLineage,
) {
  if (current.policy !== original.policy) return false;
  try {
    const bases = coverageGit(cwd, ['merge-base', '--all', original.base, current.base])
      .toString()
      .trim();
    if (bases !== original.base) return false;
    const distance = coverageGit(cwd, [
      'rev-list',
      '--first-parent',
      '--count',
      `${original.head}..${current.head}`,
    ])
      .toString()
      .trim();
    if (!/^\d+$/u.test(distance)) return false;
    return (
      coverageGit(cwd, ['rev-parse', '--verify', `${current.head}~${distance}`])
        .toString()
        .trim() === original.head
    );
  } catch {
    // Shallow, missing or rewritten history cannot establish continuity.
    return false;
  }
}

export function coverageInventory(directory: string, id: string, context: string[] = []) {
  const cwd = realpathSync(directory);
  const ticket = resolveTicketDirectory(cwd, id);
  if (!ticket) throw new Error('Select an existing implementation ticket');
  const base = closestDefaultMergeBase(cwd);
  if (base.state !== 'found') throw new Error('Cannot identify the change baseline');
  const branch = coverageGit(cwd, ['symbolic-ref', 'HEAD']).toString('utf8').trim();
  const configPath = path.join(cwd, '.safeword/config.json');
  const config = existsSync(configPath) ? JSON.parse(readFileSync(configPath, 'utf8')) : {};
  const binding = coverageDigest(
    JSON.stringify([
      cwd,
      ticket,
      branch,
      base.sha,
      config.crossAgentReview,
      config.crossAgentReviewRoutes,
    ]),
  );
  const ticketPrefix = path.relative(cwd, ticket) + path.sep;
  const files = currentWorkFiles(cwd)
    .filter(file => !file.startsWith(ticketPrefix))
    .toSorted((a, b) => a.localeCompare(b, 'en'));
  const entries = baselineEntries(cwd, base.sha, files);
  const staged = new Set(
    coverageGit(cwd, ['diff', '--cached', '--no-renames', '--relative', '--name-only', '-z'])
      .toString('utf8')
      .split('\0'),
  );
  const unstaged = new Set(
    coverageGit(cwd, ['diff', '--no-renames', '--relative', '--name-only', '-z'])
      .toString('utf8')
      .split('\0'),
  );
  const { subjects, archiveSubjects, unsupported } = captureFiles(
    cwd,
    files,
    entries,
    staged,
    unstaged,
  );
  const portions = [...partition(subjects, context), ...partition(archiveSubjects, context)];
  subjects.push(...archiveSubjects);
  const contextDigests = context.map(file =>
    coverageDigest(JSON.stringify(currentFile(cwd, file))),
  );
  const identity = coverageDigest(
    JSON.stringify([binding, subjects.map(s => s.identity), unsupported, contextDigests]),
  );
  return {
    cwd,
    ticketFolder: path.basename(ticket),
    owner: coverageDigest(JSON.stringify([cwd, ticket])),
    binding,
    lineage: {
      policy: coverageDigest(
        JSON.stringify([
          cwd,
          ticket,
          branch,
          config.crossAgentReview,
          config.crossAgentReviewRoutes,
        ]),
      ),
      head: coverageGit(cwd, ['rev-parse', 'HEAD']).toString().trim(),
      base: base.sha,
    },
    identity,
    files,
    subjects,
    unsupported,
    portions,
  };
}
