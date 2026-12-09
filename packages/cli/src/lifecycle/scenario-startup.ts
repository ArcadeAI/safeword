import { createHash } from 'node:crypto';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';

import { writeDurableFile } from '../codex-plugin/durable-write.js';
import { scenarioDecisionTag } from '../review/integrity-key.js';

export const SCENARIO_UPGRADE_DIRECTORY = '.safeword/state/scenario-upgrade';
export const SCENARIO_UPGRADE_PENDING = path.join(SCENARIO_UPGRADE_DIRECTORY, 'pending.json');

const digest = (content: Buffer) => createHash('sha256').update(content).digest('hex');

/** A native startup acknowledges only the installer observation it actually read. */
export function recordScenarioStartup(
  cwd: string,
  host: 'claude' | 'codex',
  plugin: string,
  session: string | undefined,
) {
  const pending = path.join(cwd, SCENARIO_UPGRADE_PENDING);
  if (!session?.trim() || !existsSync(pending)) return;
  const root = realpathSync(plugin);
  const record = {
    host,
    bundle_root: root,
    runtime_sha256: digest(readFileSync(path.join(root, 'runtime/cli.js'))),
    manifest_sha256: digest(
      readFileSync(path.join(root, host === 'claude' ? 'hooks/hooks.json' : 'hooks.json')),
    ),
    snapshot_sha256: digest(readFileSync(pending)),
    recorded_at: new Date().toISOString(),
  };
  const tag = scenarioDecisionTag(cwd, `startup-v2\0${JSON.stringify(record)}`);
  writeDurableFile(
    path.join(cwd, SCENARIO_UPGRADE_DIRECTORY, `${host}-startup.json`),
    JSON.stringify({ ...record, tag }),
    { mode: 0o600 },
  );
}
