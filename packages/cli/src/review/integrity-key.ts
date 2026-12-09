import { createHmac, randomBytes } from 'node:crypto';
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import nodePath from 'node:path';

function integrityKeyPath(): string {
  const testRoot = process.env.SAFEWORD_REVIEW_KEY_ROOT;
  const stateRoot =
    process.env.NODE_ENV === 'test' && testRoot !== undefined
      ? testRoot
      : (process.env.XDG_STATE_HOME ?? nodePath.join(homedir(), '.local', 'state'));
  return nodePath.join(stateRoot, 'safeword', 'review-integrity.key');
}

/** Whether review jobs can be authenticated without creating observe-time state. */
export function reviewIntegrityKeyExists(): boolean {
  return existsSync(integrityKeyPath());
}

export function readOrCreateIntegrityKey(): Buffer {
  const keyPath = integrityKeyPath();
  try {
    return decodeIntegrityKey(readFileSync(keyPath, 'utf8'));
  } catch {
    mkdirSync(nodePath.dirname(keyPath), { recursive: true, mode: 0o700 });
    const key = randomBytes(32);
    try {
      const descriptor = openSync(keyPath, 'wx', 0o600);
      try {
        writeFileSync(descriptor, `${key.toString('hex')}\n`);
      } finally {
        closeSync(descriptor);
      }
      return key;
    } catch (error) {
      if (!(error instanceof Error && 'code' in error && error.code === 'EEXIST')) throw error;
      return decodeIntegrityKey(readFileSync(keyPath, 'utf8'));
    }
  }
}

function decodeIntegrityKey(value: string): Buffer {
  const encoded = value.trim();
  if (!/^[a-f\d]{64}$/u.test(encoded)) throw new Error('invalid review integrity key');
  return Buffer.from(encoded, 'hex');
}

export function scenarioDecisionTag(cwd: string, content: string): string {
  return createHmac('sha256', readOrCreateIntegrityKey())
    .update(realpathSync.native(cwd))
    .update('\0scenario-handoff\0')
    .update(content)
    .digest('hex');
}
