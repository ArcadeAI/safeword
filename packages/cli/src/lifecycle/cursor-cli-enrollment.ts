import { createHash, randomUUID } from 'node:crypto';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { hostname } from 'node:os';
import nodePath from 'node:path';
import { isDeepStrictEqual } from 'node:util';

import { writeDurableFile } from '../codex-plugin/durable-write.js';
import { openCodeV2PayloadDigest as packagePayloadDigest } from '../opencode/v2-enrollment.js';
import { CURSOR_CLI_PROFILE_LAYOUT as layout, PROJECT_MUTATION_LOCK } from '../schema.js';
import { hasSafewordProjectMarker } from '../utils/configured-paths.js';
import { acquireProfileLock, releaseProfileLock } from '../utils/profile-lock.js';
import targets from './host-releases.json' with { type: 'json' };

const key = (value: string) => createHash('sha256').update(value).digest('hex');
const publish = (file: string, value: object) => {
  writeDurableFile(file, JSON.stringify(value), { mode: 0o600 });
};

function readRecord(file: string): unknown {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return undefined;
  }
}

function binding(profile: string, project: string, pkg: string) {
  return {
    schema_version: 1,
    machine: hostname(),
    runtime: 'CLI',
    version: targets.cursorCli.version,
    profile: realpathSync(profile),
    project: realpathSync(project),
    package: realpathSync(pkg),
    package_sha256: packagePayloadDigest(pkg),
  };
}

function eligible(project: string): boolean {
  return (
    hasSafewordProjectMarker(project) &&
    ['hooks.json', 'rules', 'commands'].every(
      name => !existsSync(nodePath.join(project, '.cursor', name)),
    )
  );
}

function enrollmentFile(profile: string, project: string): string {
  return nodePath.join(profile, layout.enrollments, `${key(project)}.json`);
}

function currentEpoch(file: string, selected: ReturnType<typeof binding>): string | undefined {
  const record = readRecord(file);
  if (
    !record ||
    typeof record !== 'object' ||
    !('epoch' in record) ||
    typeof record.epoch !== 'string' ||
    !record.epoch
  )
    return undefined;
  return isDeepStrictEqual(record, { ...selected, epoch: record.epoch }) ? record.epoch : undefined;
}

/** Selected lifecycle operation for the engineering CLI lane. Hooks cannot create enrollments. */
export function enrollCursorCli(profile: string, project: string, pkg: string): string {
  const workspace = realpathSync(project);
  const projectLock = acquireProfileLock(nodePath.join(workspace, PROJECT_MUTATION_LOCK));
  if (!projectLock) throw new Error('Cursor project enrollment is busy');
  try {
    const profileLock = acquireProfileLock(
      nodePath.join(realpathSync(profile), layout.profileLock),
    );
    if (!profileLock) throw new Error('Cursor profile enrollment is busy');
    try {
      if (!eligible(workspace))
        throw new Error('Cursor CLI native enrollment requires a clean selected project');
      const selected = binding(profile, workspace, pkg);
      const file = enrollmentFile(selected.profile, workspace);
      const existing = currentEpoch(file, selected);
      if (existing) return existing;
      const epoch = randomUUID();
      publish(file, { ...selected, epoch });
      return epoch;
    } finally {
      releaseProfileLock(profileLock);
    }
  } finally {
    releaseProfileLock(projectLock);
  }
}

interface SessionReceipt {
  path: string;
  record: ReturnType<typeof binding> & { epoch: string; session: string };
}

function sessionReceipt(
  profile: string,
  project: string,
  pkg: string,
  session: string,
): SessionReceipt | undefined {
  const workspace = realpathSync(project);
  const file = enrollmentFile(profile, workspace);
  if (!existsSync(file) || !eligible(workspace)) return;
  const selected = binding(profile, workspace, pkg);
  const epoch = currentEpoch(file, selected);
  if (!epoch) return;
  return {
    path: nodePath.join(
      selected.profile,
      layout.activations,
      key(workspace),
      `${key(session)}.json`,
    ),
    record: { ...selected, epoch, session },
  };
}

function singleWorkspace(roots: unknown): string | undefined {
  if (!Array.isArray(roots) || roots.length !== 1) return undefined;
  const [root] = roots;
  return typeof root === 'string' && nodePath.isAbsolute(root) ? root : undefined;
}

function startupSession(raw: string): { session: string; workspace: string } | undefined {
  const event = JSON.parse(raw);
  if (
    event?.cursor_version !== targets.cursorCli.version ||
    event.hook_event_name !== 'sessionStart'
  )
    return undefined;
  const session = event.conversation_id ?? event.session_id;
  const workspace = singleWorkspace(event.workspace_roots);
  if (typeof session === 'string' && session && workspace) return { session, workspace };
  return undefined;
}

/** Capture the enrollment before startup. Publish only if the installed callback succeeds. */
export function cursorCliStartupObservation(raw: string, pkg: string): (() => void) | undefined {
  try {
    const profile = process.env.CURSOR_CONFIG_DIR;
    if (!profile) return undefined;
    const start = startupSession(raw);
    if (!start) return undefined;
    const receipt = sessionReceipt(profile, start.workspace, pkg, start.session);
    if (receipt)
      return () => {
        publish(receipt.path, receipt.record);
      };
  } catch {
    // Missing or unreadable evidence cannot qualify a session.
  }
  return undefined;
}

export function hasCurrentCursorCliSession(
  profile: string,
  project: string,
  pkg: string,
  session: string,
): boolean {
  try {
    const receipt = sessionReceipt(profile, project, pkg, session);
    return receipt !== undefined && isDeepStrictEqual(readRecord(receipt.path), receipt.record);
  } catch {
    return false;
  }
}
