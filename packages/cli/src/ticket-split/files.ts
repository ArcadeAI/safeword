import { createHash, randomUUID } from 'node:crypto';
import {
  chmodSync,
  existsSync,
  linkSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmdirSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';

export class SplitConflict extends Error {}

export interface Change {
  mode?: number;
  file: string;
  before: string | null;
  after: string | null;
}
export function safePath(root: string, relative: string): string {
  if (
    !relative ||
    path.isAbsolute(relative) ||
    relative.split(/[\\/]/u).some(p => !p || p === '..' || p === '.')
  )
    throw new Error(`Expected a project-relative path: ${relative}`);
  let current = root;
  const parts = path.normalize(relative).split(path.sep);
  for (const part of parts) {
    current = path.join(current, part);
    if (lstatSync(current, { throwIfNoEntry: false })?.isSymbolicLink())
      throw new Error(`Cannot split through a symbolic link: ${current}`);
  }
  return current;
}
// eslint-disable-next-line unicorn/no-null -- Missing files must survive a JSON journal round trip.
export const contents = (file: string) => (existsSync(file) ? readFileSync(file, 'utf8') : null);

// Publish complete bytes on the same filesystem. An exclusive link protects fresh destinations.
export function publish(
  file: string,
  value: string,
  fresh: boolean,
  scratch = path.dirname(file),
  mode?: number,
): void {
  mkdirSync(path.dirname(file), { recursive: true });
  const temporary = path.join(scratch, `${randomUUID()}.tmp`);
  try {
    writeFileSync(temporary, value, {
      flag: 'wx',
      mode: mode ?? lstatSync(file, { throwIfNoEntry: false })?.mode ?? 0o644,
    });
    if (mode !== undefined) chmodSync(temporary, mode & 0o777);
    if (fresh) linkSync(temporary, file);
    else renameSync(temporary, file);
  } finally {
    rmSync(temporary, { force: true });
  }
}
// Moving the directory entry captures the exact version we are about to replace.
// A stable name lets the next run recover even if the process exits after the move.
function capturedFile(change: Change, scratch: string): string {
  return path.join(scratch, createHash('sha256').update(change.file).digest('hex'));
}
export function recoverCapture(root: string, change: Change, scratch: string): void {
  const captured = capturedFile(change, scratch);
  if (!existsSync(captured)) return;
  const file = safePath(root, change.file);
  try {
    linkSync(captured, file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    const saved = contents(captured);
    if (saved !== change.before && saved !== change.after && contents(file) !== saved)
      throw new SplitConflict(
        `Two edits at ${change.file}. Preserve the additional version at ${captured} before retrying.`,
      );
  }
  unlinkSync(captured);
}
export function update(root: string, change: Change, scratch: string, reverse = false): void {
  const file = safePath(root, change.file);
  const [expected, desired] = reverse
    ? [change.after, change.before]
    : [change.before, change.after];
  const current = contents(file);
  if (current === desired) return;
  if (current !== expected)
    throw new Error(
      `Concurrent edit at ${change.file}. Save your edit elsewhere and restore the file to its original state before retrying the same plan.`,
    );
  if (expected === null) {
    if (desired !== null) publish(file, desired, true, scratch, change.mode);
    return;
  }
  const captured = capturedFile(change, scratch);
  renameSync(file, captured);
  if (contents(captured) !== expected) {
    recoverCapture(root, change, scratch);
    throw new SplitConflict(`Another writer changed ${change.file} during the split.`);
  }
  if (desired !== null) publish(file, desired, true, scratch, lstatSync(captured).mode);
  unlinkSync(captured);
}
export function removeEmpty(directory: string): void {
  try {
    rmdirSync(directory);
  } catch (error) {
    if (!['ENOTEMPTY', 'ENOENT', 'EEXIST'].includes((error as NodeJS.ErrnoException).code ?? ''))
      throw error;
  }
}
