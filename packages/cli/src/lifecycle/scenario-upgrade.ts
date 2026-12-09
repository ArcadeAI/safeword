import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { observeApplicableClaudePlugins } from '../claude-plugin/profile.js';
import type { AgentIntegration } from '../cli-protocol/agent-selection.js';
import { type CliResult, combineEffects } from '../cli-protocol/result.js';
import { writeDurableFile } from '../codex-plugin/durable-write.js';
import {
  isCodexHostProcessIdentity,
  observeScenarioWriters,
  sameCodexHost,
} from '../codex-plugin/host-process.js';
import { selectedCodexPluginRoot } from '../codex-plugin/operations.js';
import { reviewIntegrityKeyExists, scenarioDecisionTag } from '../review/integrity-key.js';
import { withFileLock } from '../review/job.js';
import { hasSafewordProjectMarker } from '../utils/configured-paths.js';
import {
  SCENARIO_UPGRADE_PENDING as PENDING,
  verifiedScenarioStartup,
} from './scenario-startup.js';

function selectedScenarioBundles(cwd: string) {
  const observed = observeApplicableClaudePlugins(cwd);
  const installation = observed.installations.length === 1 ? observed.installations[0] : undefined;
  const claude = installation?.health === 'current' ? installation.plugin?.installPath : undefined;
  return {
    claude: typeof claude === 'string' ? claude : undefined,
    codex: selectedCodexPluginRoot(),
  };
}

export function reportScenarioUpgrade(
  cwd: string,
  result: CliResult,
  bundles = selectedScenarioBundles,
): CliResult {
  const pending = path.join(cwd, PENDING);
  if (!existsSync(pending) || existsSync(path.join(path.dirname(pending), 'active.json')))
    return result;
  const reason = pendingUpgradeReason(cwd, pending) ?? startupReason(cwd, bundles);
  return {
    ...result,
    findings: [
      ...result.findings,
      {
        code: 'SCENARIO_UPGRADE_PENDING',
        severity: 'info',
        message: `Scenario approval still uses the original reply. ${reason}`,
      },
    ],
  };
}

function startupReason(cwd: string, select: typeof selectedScenarioBundles) {
  try {
    const roots = select(cwd);
    const missing = (['codex', 'claude'] as const).filter(host => {
      const root = roots[host];
      return !root || !verifiedScenarioStartup(cwd, host, root);
    });
    if (missing.length > 0) {
      const hosts = missing.map(host => (host === 'codex' ? 'Codex' : 'Claude Code')).join(' and ');
      return `Start ${hosts} in this project with the selected Safeword plugin enabled.`;
    }
    return 'Both selected plugins have restarted. The project still uses the original approval protocol.';
  } catch {
    return 'Safeword could not verify the selected plugin installations.';
  }
}

function pendingUpgradeReason(cwd: string, file: string): string | undefined {
  try {
    const { tag, ...saved } = JSON.parse(readFileSync(file, 'utf8'));
    if (!reviewIntegrityKeyExists() || tag !== snapshotTag(cwd, saved))
      return 'Safeword could not verify the saved upgrade record.';
    const running = observeScenarioWriters();
    if (
      !running ||
      !Array.isArray(saved.writers) ||
      saved.writers.some((host: unknown) => !isCodexHostProcessIdentity(host))
    )
      return 'Safeword could not verify the old process inventory.';
    if (running.some(live => saved.writers.some((old: typeof live) => sameCodexHost(old, live))))
      return 'An earlier Codex or Claude Code process is still running.';
    return undefined;
  } catch {
    return 'Safeword could not read the saved upgrade record.';
  }
}

/** Capture old writers before either install surface can replace their bundle. */
function captureScenarioUpgrade() {
  const capturedAt = new Date().toISOString();
  const writers = observeScenarioWriters();
  return { captured_at: capturedAt, writers };
}

function snapshotTag(cwd: string, snapshot: ReturnType<typeof captureScenarioUpgrade>) {
  return scenarioDecisionTag(cwd, `install-snapshot-v2\0${JSON.stringify(snapshot)}`);
}

export function rememberScenarioUpgrade(
  cwd: string,
  observation: ReturnType<typeof captureScenarioUpgrade>,
) {
  const pending = path.join(cwd, PENDING);
  const directory = path.dirname(pending);
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  return withFileLock(path.join(directory, 'install.lock'), () => {
    if (existsSync(path.join(directory, 'active.json'))) return false;
    // A retry cannot discard an older, still-running writer. Preserve the original
    // snapshot; activation must check it against a fresh process table.
    if (existsSync(pending)) {
      try {
        const previous = JSON.parse(readFileSync(pending, 'utf8'));
        if (
          typeof previous?.captured_at !== 'string' ||
          previous.writers !== undefined ||
          !observation.writers
        )
          return false;
      } catch {
        // Never replace unreadable evidence with an empty list of old writers.
        return false;
      }
    }
    const record = { ...observation, tag: snapshotTag(cwd, observation) };
    writeDurableFile(pending, `${JSON.stringify(record)}\n`, { mode: 0o600 });
    return true;
  });
}

/** Fresh installs may create the enrollment marker; take the observation before setup in both cases. */
export async function installWithScenarioSnapshot(
  cwd: string,
  agents: readonly AgentIntegration[],
  scope: 'project' | 'user',
  installProject: () => Promise<CliResult>,
): Promise<CliResult> {
  if (scope !== 'project' || !agents.includes('claude') || !agents.includes('codex'))
    return installProject();
  const observation = captureScenarioUpgrade();
  const enrolled = hasSafewordProjectMarker(cwd);
  let captured = enrolled && rememberScenarioUpgrade(cwd, observation);
  const result = await installProject();
  if (!enrolled && result.ok && hasSafewordProjectMarker(cwd))
    captured = rememberScenarioUpgrade(cwd, observation);
  if (!captured) return result;
  return {
    ...result,
    changed: true,
    state: result.state === 'healthy' ? 'changed' : result.state,
    effects: combineEffects([result.effects, { files: [{ kind: 'update', target: PENDING }] }]),
  };
}
