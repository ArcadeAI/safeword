import { randomUUID } from 'node:crypto';
import {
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

export interface Change {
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
  for (const part of relative.split(path.sep)) {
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
): void {
  mkdirSync(path.dirname(file), { recursive: true });
  const temporary = path.join(scratch, `${randomUUID()}.tmp`);
  try {
    writeFileSync(temporary, value, {
      flag: 'wx',
      mode: lstatSync(file, { throwIfNoEntry: false })?.mode ?? 0o644,
    });
    if (fresh) linkSync(temporary, file);
    else renameSync(temporary, file);
  } finally {
    rmSync(temporary, { force: true });
  }
}
export function update(root: string, change: Change, scratch: string, reverse = false): void {
  const file = safePath(root, change.file);
  const [expected, desired] = reverse
    ? [change.after, change.before]
    : [change.before, change.after];
  const current = contents(file);
  if (current === desired) return;
  if (current !== expected)
    throw new Error(`Concurrent edit at ${change.file}. Preserve it before retrying the split.`);
  if (desired === null) unlinkSync(file);
  else publish(file, desired, expected === null, scratch);
}
export function removeEmpty(directory: string): void {
  try {
    rmdirSync(directory);
  } catch (error) {
    if (!['ENOTEMPTY', 'ENOENT', 'EEXIST'].includes((error as NodeJS.ErrnoException).code ?? ''))
      throw error;
  }
}
