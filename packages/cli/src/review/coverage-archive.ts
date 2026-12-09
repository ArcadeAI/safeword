import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  closeSync,
  constants,
  existsSync,
  fstatSync,
  openSync,
  readSync,
  realpathSync,
  statSync,
} from 'node:fs';
import path from 'node:path';
import process from 'node:process';

import { decodeReviewText } from './text.js';

// -I and -S disable user configuration and site imports. Nothing is extracted to the filesystem.
const reader = String.raw`
import io, json, pathlib, sys, tarfile, zlib
if sys.version_info[:2] != (3, 12) or sys.version_info[:3] < (3, 12, 14):
    raise ValueError("archive review requires a qualified Python 3.12.14+ interpreter")
compressed = sys.stdin.buffer.read(8 * 1024**2 + 1)
limit = 16 * 1024**2
if len(compressed) > 8 * 1024**2:
    raise ValueError("compressed archive exceeds 8 MiB")
decoder = zlib.decompressobj(31)
raw = decoder.decompress(compressed, limit + 1)
if len(raw) > limit or not decoder.eof or decoder.unused_data or decoder.unconsumed_tail:
    raise ValueError("oversized, incomplete or concatenated gzip stream")
offset = 0
headers = 0
while raw[offset:offset + 512] != bytes(512):
    block = raw[offset:offset + 512]
    if len(block) != 512 or headers >= 8192:
        raise ValueError("invalid tar header count or termination")
    header = tarfile.TarInfo.frombuf(block, "utf-8", "strict")
    if header.type not in (tarfile.REGTYPE, tarfile.AREGTYPE, tarfile.DIRTYPE, tarfile.XHDTYPE):
        raise ValueError("unsupported tar member type at " + header.name)
    if header.size < 0 or (header.isdir() and header.size):
        raise ValueError("invalid member size at " + header.name)
    end = offset + 512 + header.size
    offset = (end + 511) // 512 * 512
    if offset > len(raw) or any(raw[end:offset]):
        raise ValueError("invalid tar member padding")
    headers += 1
if len(raw) % 512 or len(raw) - offset < 1024 or any(raw[offset:]):
    raise ValueError("invalid trailing tar data")
entries = []
seen = set()
with tarfile.open(fileobj=io.BytesIO(raw), mode="r:", errors="surrogateescape") as archive:
    for member in archive:
        name = pathlib.PurePosixPath(member.name)
        if name.is_absolute() or ".." in name.parts or str(name) in seen or len(entries) >= 4096:
            raise ValueError("unsafe, duplicate or excessive member at " + member.name)
        if not (member.isfile() or member.isdir()) or member.issparse() or member.size > 256 * 1024:
            raise ValueError("unsupported member or size at " + member.name)
        allowed = {"path","mtime","atime","ctime","uid","gid","uname","gname",
                   "SCHILY.xattr.com.apple.provenance","LIBARCHIVE.xattr.com.apple.provenance"}
        if set(member.pax_headers) - allowed:
            raise ValueError("unsupported PAX metadata at " + member.name)
        member.name.encode("utf-8", "strict")
        pax = dict(member.pax_headers)
        for key, value in member.pax_headers.items():
            if key.startswith("SCHILY.xattr."):
                pax[key] = {"encoding":"hex","value":value.encode("utf-8","surrogateescape").hex()}
            else:
                value.encode("utf-8", "strict")
        seen.add(str(name))
        text = archive.extractfile(member).read().decode("utf-8") if member.isfile() else ""
        if "\x00" in text:
            raise ValueError("binary member at " + member.name)
        entries.append({"name":member.name, "type":"file" if member.isfile() else "directory",
                        "mode":member.mode, "uid":member.uid, "gid":member.gid, "mtime":member.mtime,
                        "uname":member.uname, "gname":member.gname, "pax":pax,
                        "ordinal":len(entries), "text":text})
print(json.dumps(entries, ensure_ascii=True))
`;

function trustedInterpreter(file: string, cwd: string): boolean {
  const owner = process.getuid?.();
  for (let current = file; ; current = path.dirname(current)) {
    const stat = statSync(current);
    if (current === cwd || (stat.uid !== 0 && stat.uid !== owner) || stat.mode & 0o022)
      return false;
    if (current === path.dirname(current)) return true;
  }
}

interface ArchiveMember {
  readonly name: string;
  readonly text: string;
}

function candidateInterpreters(): string[] {
  const candidates = (process.env.PATH ?? '')
    .split(path.delimiter)
    .filter(part => path.isAbsolute(part))
    .map(part => path.join(part, 'python3'));
  return [...new Set(candidates.filter(file => existsSync(file)).map(file => realpathSync(file)))];
}

export function qualifiedInterpreter(cwd: string): string {
  for (const file of candidateInterpreters()) {
    if (!trustedInterpreter(file, cwd)) continue;
    const version = spawnSync(
      file,
      [
        '-I',
        '-S',
        '-c',
        'import sys; sys.exit(0 if sys.version_info[:2] == (3,12) and sys.version_info[:3] >= (3,12,14) else 1)',
      ],
      {
        cwd: path.dirname(file),
        env: {},
        timeout: 2000,
        maxBuffer: 1024,
      },
    );
    if (version.status === 0) return file;
  }
  throw new Error('No trusted qualified Python 3.12.14+ reader found');
}

export function archiveMembers(bytes: Buffer, cwd: string): Map<string, ArchiveMember> {
  if (bytes.length > 8 * 1024 * 1024) throw new Error('Compressed archive exceeds 8 MiB');
  const interpreter = qualifiedInterpreter(cwd);
  const result = spawnSync(interpreter, ['-I', '-S', '-c', reader], {
    cwd: path.dirname(interpreter),
    env: {},
    input: bytes,
    timeout: 5000,
    maxBuffer: 32 * 1024 * 1024,
  });
  if (result.status !== 0) {
    const reason =
      result.stderr?.toString('utf8').trim().split('\n').at(-1) ?? 'Reader unavailable';
    throw new Error(`Archive could not be reviewed: ${reason}`);
  }
  const members: ArchiveMember[] = JSON.parse(result.stdout.toString('utf8'));
  for (const member of members) decodeReviewText(Buffer.from(JSON.stringify(member)), member.name);
  return new Map(members.map(member => [member.name, member]));
}

const maxArchive = 8 * 1024 * 1024;
const digest = (bytes: string | Buffer) => createHash('sha256').update(bytes).digest('hex');

function currentArchive(cwd: string, relative: string): Buffer {
  const file = path.join(cwd, relative);
  if (realpathSync(file) !== file) throw new Error('Unsupported archive source type');
  const fd = openSync(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.size > maxArchive)
      throw new Error('Unsupported archive size or type');
    const bytes = Buffer.alloc(stat.size);
    const after = readSync(fd, bytes, 0, bytes.length, 0);
    if (
      after !== bytes.length ||
      stat.mtimeMs !== fstatSync(fd).mtimeMs ||
      stat.ino !== statSync(file).ino
    )
      throw new Error('Archive changed during capture');
    return bytes;
  } finally {
    closeSync(fd);
  }
}

function baselineArchive(cwd: string, entry?: string) {
  const oid = /^100(?:644|755) blob ([a-f0-9]{40,64})\t/u.exec(entry ?? '')?.[1];
  if (!oid) throw new Error('Invalid baseline blob');
  return execFileSync('git', ['--no-replace-objects', 'cat-file', 'blob', oid], {
    cwd,
    maxBuffer: maxArchive,
    timeout: 5000,
  });
}

export function archiveChanges(
  cwd: string,
  relative: string,
  entry: string | undefined,
  mode: string,
) {
  const before = entry ? baselineArchive(cwd, entry) : undefined;
  const after = mode === 'deleted' ? undefined : currentArchive(cwd, relative);
  const oldMembers = before ? archiveMembers(before, cwd) : new Map<string, ArchiveMember>();
  const newMembers = after ? archiveMembers(after, cwd) : new Map<string, ArchiveMember>();
  const source = {
    path: relative,
    base: entry,
    mode,
    before_sha256: before && digest(before),
    after_sha256: after && digest(after),
  };
  const names = new Set([...oldMembers.keys(), ...newMembers.keys()]);
  const changes = [
    {
      member: '(archive metadata)',
      content: JSON.stringify({
        ...source,
        before_count: oldMembers.size,
        after_count: newMembers.size,
      }),
    },
  ];
  for (const name of names) {
    const content = JSON.stringify({
      ...source,
      member: name,
      before: oldMembers.get(name),
      after: newMembers.get(name),
    });
    if (Buffer.byteLength(content) + 128 > 256 * 1024)
      throw new Error(`Rendered member exceeds the review budget: ${name}`);
    changes.push({ member: name, content });
  }
  return changes.map(({ member, content }) => ({
    member,
    path: relative,
    content,
    identity: digest(content),
    lineage: digest(content),
  }));
}
