import { lstatSync, realpathSync } from 'node:fs';
import path from 'node:path';

import { coverageDigest, coverageGit } from './coverage-inventory.js';
import { MAX_FILE_BYTES } from './packet.js';
import { decodeReviewText } from './text.js';

export interface DeletedContext {
  path: string;
  current: 'deleted';
  previous: { commit: string; digest: string; content: string }[];
}

/** Only committed absence in this checkout can replace a required live context file. */
export function committedAbsence(cwd: string, relative: string): boolean {
  if (
    /[\\\0]/u.test(relative) ||
    relative.split('/').some(part => ['', '.', '..', '.git'].includes(part))
  )
    return false;
  const absolute = path.join(cwd, relative);
  if (lstatSync(absolute, { throwIfNoEntry: false })) return false;
  let parent = path.dirname(absolute);
  while (!lstatSync(parent, { throwIfNoEntry: false })) parent = path.dirname(parent);
  if (realpathSync(parent) !== parent) return false;
  const literal = `:(literal)${relative}`;
  return (
    coverageGit(cwd, ['ls-tree', '-z', 'HEAD', '--', literal]).length === 0 &&
    coverageGit(cwd, ['ls-files', '--stage', '-z', '--', literal]).length === 0
  );
}

export function requireContinuedAbsence(cwd: string, deleted: DeletedContext[] = []) {
  if (deleted.some(item => !committedAbsence(cwd, item.path)))
    throw new Error('Deleted supporting context changed before review dispatch');
}

function regularBlob(cwd: string, commit: string, literal: string) {
  const entry = coverageGit(cwd, ['ls-tree', '-z', commit, '--', literal]).toString();
  return /^100(?:644|755) blob ([a-f0-9]{40,64})\t/u.exec(entry)?.[1];
}

export function deletedContext(
  cwd: string,
  relative: string,
  required: ReadonlySet<string>,
): DeletedContext {
  if (required.size === 0 || !committedAbsence(cwd, relative))
    throw new Error(`Cannot verify deleted required context: ${relative}`);
  // Search a bounded first-parent history. A Git path alone never authenticates the text.
  const literal = `:(literal)${relative}`;
  const commits = coverageGit(cwd, ['log', '-64', '--first-parent', '--format=%H', '--', literal])
    .toString()
    .trim()
    .split('\n')
    .filter(Boolean);
  const previous: DeletedContext['previous'] = [];
  const missing = new Set(required);
  const seenBlobs = new Set<string>();
  for (const commit of commits) {
    const blob = regularBlob(cwd, commit, literal);
    if (!blob || seenBlobs.has(blob)) continue;
    seenBlobs.add(blob);
    if (Number(coverageGit(cwd, ['cat-file', '-s', blob]).toString()) > MAX_FILE_BYTES) continue;
    const bytes = coverageGit(cwd, ['cat-file', 'blob', blob], MAX_FILE_BYTES);
    const content = decodeReviewText(bytes, relative);
    const digest = coverageDigest(JSON.stringify({ path: relative, content }));
    if (missing.delete(digest)) previous.push({ commit, digest, content });
    if (missing.size === 0) break;
  }
  if (missing.size > 0)
    throw new Error(`Authenticated historical context unavailable: ${relative}`);
  return { path: relative, current: 'deleted', previous };
}
