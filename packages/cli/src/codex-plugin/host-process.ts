/* eslint-disable unicorn/no-null -- host observations use explicit null when ancestry is unavailable */

import { spawnSync } from 'node:child_process';

export interface CodexHostProcessIdentity {
  pid: number;
  started_at: string;
}

interface ProcessRow extends CodexHostProcessIdentity {
  parentPid: number;
  command: string;
}

export interface CodexHostProcessObservation {
  available: boolean;
  running: CodexHostProcessIdentity[];
  current: CodexHostProcessIdentity | null;
}

const WINDOWS_PROCESS_COMMAND =
  'Get-CimInstance Win32_Process | ForEach-Object { $started = [DateTimeOffset]$_.CreationDate; Write-Output ("{0}`t{1}`t{2}`t{3}" -f $_.ProcessId, $_.ParentProcessId, $started.ToUnixTimeMilliseconds(), $_.CommandLine) }';

function parseProcessRows(output: string): ProcessRow[] {
  return output.split('\n').flatMap(line => {
    const columns = line.trim().split(/\s+/u);
    if (columns.length < 8) return [];
    const pid = Number(columns[0]);
    const parentPid = Number(columns[1]);
    if (!Number.isSafeInteger(pid) || !Number.isSafeInteger(parentPid)) return [];
    const startedAt = new Date(columns.slice(2, 7).join(' '));
    if (Number.isNaN(startedAt.getTime())) return [];
    return [
      {
        pid,
        parentPid,
        started_at: startedAt.toISOString(),
        command: columns.slice(7).join(' '),
      },
    ];
  });
}

function parseWindowsProcessRows(output: string): ProcessRow[] {
  return output.split('\n').flatMap(line => {
    const [pidText, parentPidText, startedAtText, ...command] = line.trimEnd().split('\t');
    const pid = Number(pidText);
    const parentPid = Number(parentPidText);
    const startedAt = new Date(Number(startedAtText));
    if (!Number.isSafeInteger(pid) || !Number.isSafeInteger(parentPid) || command.length === 0)
      return [];
    if (Number.isNaN(startedAt.getTime())) return [];
    return [
      {
        pid,
        parentPid,
        started_at: startedAt.toISOString(),
        command: command.join('\t'),
      },
    ];
  });
}

function isCodexAppServer(row: ProcessRow): boolean {
  const command = row.command.replaceAll('\\', '/');
  return (
    /(?:^|\/)codex(?:\.exe)?["']?\s/iu.test(command) && /(?:^|\s)app-server(?:\s|$)/u.test(command)
  );
}

export function codexHostsFromProcessTable(
  output: string,
  parentPid: number,
  format: 'posix' | 'windows' = 'posix',
): CodexHostProcessObservation {
  const rows = format === 'windows' ? parseWindowsProcessRows(output) : parseProcessRows(output);
  const running = rows
    .filter(row => isCodexAppServer(row))
    .map(({ pid, started_at }) => ({ pid, started_at }));
  const byPid = new Map(rows.map(row => [row.pid, row]));
  let candidate = byPid.get(parentPid);
  const visited = new Set<number>();
  while (candidate !== undefined && !visited.has(candidate.pid)) {
    if (isCodexAppServer(candidate)) {
      return {
        available: true,
        running,
        current: { pid: candidate.pid, started_at: candidate.started_at },
      };
    }
    visited.add(candidate.pid);
    candidate = byPid.get(candidate.parentPid);
  }
  return { available: true, running, current: null };
}

export function observeCodexHostProcesses(): CodexHostProcessObservation {
  const table = readProcessTable();
  return table
    ? codexHostsFromProcessTable(table.output, process.ppid, table.format)
    : { available: false, running: [], current: null };
}

function readProcessTable(includeProgram = false) {
  const format = process.platform === 'win32' ? 'windows' : 'posix';
  const options = {
    encoding: 'utf8' as const,
    timeout: 2000,
    env: { ...process.env, LC_ALL: 'C' },
    maxBuffer: 16 * 1024 * 1024,
  };
  const columns = includeProgram
    ? 'pid=,ppid=,lstart=,ucomm=,command='
    : 'pid=,ppid=,lstart=,command=';
  const windowsCommand = includeProgram
    ? WINDOWS_PROCESS_COMMAND.replace('$_.CommandLine)', '($_.Name + " " + $_.CommandLine))')
    : WINDOWS_PROCESS_COMMAND;
  const result =
    format === 'windows'
      ? spawnSync(
          'powershell.exe',
          ['-NoProfile', '-NonInteractive', '-Command', windowsCommand],
          options,
        )
      : spawnSync('ps', ['-axww', '-o', columns], options);
  return result.status === 0 && result.stdout.trim()
    ? ({ output: result.stdout, format } as const)
    : undefined;
}

/** Include standalone hosts and dispatched hooks that can outlive their parent. */
function isScenarioWriter(row: ProcessRow): boolean {
  // The first column is the kernel process name. A CLI's displayed argv can
  // contain unquoted paths with spaces or be replaced by its process title.
  const command = row.command.replaceAll('\\', '/');
  if (/^(?:claude|codex)(?:\.exe)?(?:\s|$)/u.test(command)) return true;
  if (!/^(?:bun|node)(?:\.exe)?\s/iu.test(command)) return false;
  return (
    /\/(?:@openai\/codex\/bin\/codex|@anthropic-ai\/claude-code\/cli)\.js["']?(?:\s|$)/u.test(
      command,
    ) ||
    /\/runtime\/(?:dispatch|cli)\.js["']?\s+(?:codex hook|hook|SessionStart|UserPromptSubmit|PreToolUse|PostToolUse|Stop)(?:\s|$)/u.test(
      command,
    ) ||
    /\/(?:runtime|\.safeword)\/hooks\/[^\s"']+\.[cm]?[jt]s["']?(?:\s|$)/u.test(command)
  );
}

export function scenarioWritersFromProcessTable(output: string, format: 'windows' | 'posix') {
  const rows = format === 'windows' ? parseWindowsProcessRows(output) : parseProcessRows(output);
  return rows.length > 0 && rows.length === output.trim().split('\n').length
    ? rows.filter(row => isScenarioWriter(row)).map(({ pid, started_at }) => ({ pid, started_at }))
    : undefined;
}

export function observeScenarioWriters(): CodexHostProcessIdentity[] | undefined {
  const table = readProcessTable(true);
  return table && scenarioWritersFromProcessTable(table.output, table.format);
}

export function isCodexHostProcessIdentity(value: unknown): value is CodexHostProcessIdentity {
  if (typeof value !== 'object' || value === null) return false;
  const host = value as Partial<CodexHostProcessIdentity>;
  return (
    Number.isSafeInteger(host.pid) &&
    (host.pid ?? 0) > 0 &&
    typeof host.started_at === 'string' &&
    !Number.isNaN(Date.parse(host.started_at))
  );
}

export function sameCodexHost(
  left: CodexHostProcessIdentity,
  right: CodexHostProcessIdentity,
): boolean {
  return left.pid === right.pid && left.started_at === right.started_at;
}
