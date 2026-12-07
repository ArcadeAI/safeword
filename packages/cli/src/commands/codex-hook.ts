import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import nodePath from 'node:path';
import process from 'node:process';

import { FEATURE_EDIT_DENIED_EXIT_CODE } from '../../templates/hooks/lib/quality-state.js';
import { scenarioAction, type ScenarioEvent } from '../../templates/hooks/lib/scenario-handoff.js';
import { legacyCodexEventIsViable } from '../codex-plugin/legacy-authority.js';
import {
  CODEX_PLUGIN_HOOK_EVENTS,
  type CodexPluginHookEvent,
  recordCodexHookProof,
} from '../codex-plugin/profile-proof.js';
import { resolveCodexProjectDirectory } from '../codex-plugin/project-directory.js';
import {
  resourceRevisionContext,
  validatedResourceRevision,
} from '../codex-plugin/resource-revision.js';
import { generateOwnedPathsModule } from '../owned-paths.js';
import { SAFEWORD_SCHEMA } from '../schema.js';
import {
  CODEX_SKILL_METADATA_LIMIT,
  CODEX_STARTUP_CONTEXT_LIMIT,
  CODEX_WORKFLOW_LAYOUT,
  TESTING_CORE_LAYOUT,
} from '../schema-layouts.js';
import { assertTestingCore, testingCoreBlock } from '../testing/shared-core.js';
import { hasSafewordProjectMarker, resolveNamespaceRoot } from '../utils/configured-paths.js';

declare const __SAFEWORD_OPENCODE_CODEX_PRE_TOOL_SOURCE__: string | undefined;
declare const __SAFEWORD_OPENCODE_PRE_TOOL_SOURCE__: string | undefined;

type AdditionalContextHookEvent = 'PostToolUse' | 'SessionStart' | 'UserPromptSubmit';
type SupportedCodexHookEvent = CodexPluginHookEvent;

interface CodexHookInput extends ScenarioEvent {
  cwd?: string;
  hook_event_name?: string;
  session_id?: string;
  tool_name?: string;
  tool_input?: {
    command?: string;
    file_path?: string;
    notebook_path?: string;
  };
}

interface DenialOutput {
  systemMessage: string;
  hookSpecificOutput: {
    hookEventName: 'PreToolUse';
    permissionDecision: 'deny';
    permissionDecisionReason: string;
  };
}

interface AdditionalContextOutput {
  hookSpecificOutput: {
    hookEventName: AdditionalContextHookEvent;
    additionalContext: string;
  };
}

interface StopContinuationOutput {
  decision: 'block';
  reason: string;
}

interface HookProcessResult {
  error?: Error;
  status?: number;
  stderr: string;
  stdout: string;
}

const EXIT_CODE_DENY_MODE = 'exit-code';
const PRE_TOOL_QUALITY_HOOK_PATH = 'codex/pre-tool-quality.ts';
const MODULE_DIRECTORY = import.meta.dirname;
const TEMPLATE_DIRECTORIES = [
  nodePath.resolve(MODULE_DIRECTORY, '../resources'),
  nodePath.resolve(MODULE_DIRECTORY, '../templates'),
  nodePath.resolve(MODULE_DIRECTORY, '../../templates'),
];
const POST_TOOL_GUIDANCE_PATH = '.project/codex-post-tool-guidance.txt';
const PROMPT_CONTEXT_PATH = '.project/codex-prompt-context.txt';
const STOP_CONTINUATION_PATH = '.project/codex-stop-continuation.txt';
const CODEX_RUN_IDENTITY_CACHE = 'codex-run-identity.json';
const CODEX_REVIEW_STAMP_IDENTITY_CACHE = 'codex-review-stamp-identity.json';
const RECORD_SKILL_INVOCATION_SCRIPT = '.safeword/hooks/record-skill-invocation.ts';
const WRITE_REVIEW_STAMP_SCRIPT = '.safeword/hooks/write-review-stamp.ts';
const PACKAGED_RECORD_SKILL_INVOCATION = 'project record-skill-invocation';
const PACKAGED_WRITE_REVIEW_STAMP = 'project runtime write-review-stamp';
const REVIEW_STAMP_CACHE_KEY = 'review-stamp';
const SKILL_NAME_PATTERN = /^[a-z][a-z0-9-]*$/u;
const SHELL_SEPARATORS = ';&|';
const SHELL_WHITESPACE = [' ', '\n', '\r', '\t', '\v', '\f'].join('');
const SUPPORTED_CODEX_HOOK_EVENTS: ReadonlySet<string> = new Set(CODEX_PLUGIN_HOOK_EVENTS);

async function readStdin(): Promise<string> {
  stdinCache.body ??= (async () => {
    let body = '';
    process.stdin.setEncoding('utf8');
    for await (const chunk of process.stdin) body += String(chunk);
    return body;
  })();
  return await stdinCache.body;
}

const stdinCache: { body?: Promise<string> } = {};

function parseCodexHookInput(raw: string): CodexHookInput | undefined {
  try {
    const value = JSON.parse(raw) as unknown;
    if (typeof value !== 'object' || value === null) return undefined;
    const input = value as Record<string, unknown>;
    return {
      cwd: optionalString(input, 'cwd'),
      hook_event_name: optionalString(input, 'hook_event_name'),
      last_assistant_message: optionalString(input, 'last_assistant_message'),
      prompt: optionalString(input, 'prompt'),
      session_id: optionalString(input, 'session_id'),
      tool_name: optionalString(input, 'tool_name'),
      tool_input: normalizeToolInput(input.tool_input),
    };
  } catch {
    return undefined;
  }
}

function optionalString(record: Record<string, unknown>, key: string): string | undefined {
  return typeof record[key] === 'string' ? record[key] : undefined;
}

function normalizeToolInput(value: unknown): CodexHookInput['tool_input'] {
  if (typeof value !== 'object' || value === null) return undefined;
  const toolInput = value as Record<string, unknown>;
  return {
    command: optionalString(toolInput, 'command') ?? optionalString(toolInput, 'cmd'),
    file_path: optionalString(toolInput, 'file_path'),
    notebook_path: optionalString(toolInput, 'notebook_path'),
  };
}

function normalizeEvent(event: string): SupportedCodexHookEvent | undefined {
  if (SUPPORTED_CODEX_HOOK_EVENTS.has(event)) return event as SupportedCodexHookEvent;
  return undefined;
}

function isShellWhitespace(character: string | undefined): boolean {
  return character !== undefined && SHELL_WHITESPACE.includes(character);
}

function isShellSeparator(character: string | undefined): boolean {
  return character !== undefined && SHELL_SEPARATORS.includes(character);
}

function readShellArgument(
  command: string,
  startIndex: number,
): { value: string; nextIndex: number } | undefined {
  let index = startIndex;
  while (isShellWhitespace(command[index])) index += 1;

  const quote = command[index];
  if (quote === '"' || quote === "'") {
    const endIndex = command.indexOf(quote, index + 1);
    if (endIndex === -1) return undefined;
    return { value: command.slice(index + 1, endIndex), nextIndex: endIndex + 1 };
  }

  let endIndex = index;
  while (
    endIndex < command.length &&
    !isShellWhitespace(command[endIndex]) &&
    !isShellSeparator(command[endIndex])
  ) {
    endIndex += 1;
  }

  if (endIndex === index) return undefined;
  return { value: command.slice(index, endIndex), nextIndex: endIndex };
}

export function parsePackagedRecordSkillInvocation(command: string): string | undefined {
  const packagedIndex = command.indexOf(PACKAGED_RECORD_SKILL_INVOCATION);
  if (packagedIndex === -1) return undefined;
  let nextIndex = packagedIndex + PACKAGED_RECORD_SKILL_INVOCATION.length;
  while (nextIndex < command.length) {
    const argument = readShellArgument(command, nextIndex);
    if (argument === undefined) return undefined;
    nextIndex = argument.nextIndex;
    if (argument.value === '--cwd') {
      const cwd = readShellArgument(command, nextIndex);
      if (cwd === undefined) return undefined;
      nextIndex = cwd.nextIndex;
      continue;
    }
    if (argument.value === '--') continue;
    return SKILL_NAME_PATTERN.test(argument.value) ? argument.value : undefined;
  }
  return undefined;
}

function parseRecordSkillInvocationCommand(command: string): string | undefined {
  const scriptIndex = command.indexOf(RECORD_SKILL_INVOCATION_SCRIPT);
  if (scriptIndex === -1) return parsePackagedRecordSkillInvocation(command);

  let nextIndex = scriptIndex + RECORD_SKILL_INVOCATION_SCRIPT.length;
  const closingQuote = command[nextIndex];
  if (closingQuote === '"' || closingQuote === "'") nextIndex += 1;

  const projectArgument = readShellArgument(command, nextIndex);
  if (!projectArgument) return undefined;

  const skillArgument = readShellArgument(command, projectArgument.nextIndex);
  const skillName = skillArgument?.value;
  return skillName && SKILL_NAME_PATTERN.test(skillName) ? skillName : undefined;
}

export function commandInvokesWriteReviewStamp(command: string): boolean {
  const normalized = command.replaceAll('\\', '/');
  return (
    normalized.includes(WRITE_REVIEW_STAMP_SCRIPT) ||
    normalized.includes(PACKAGED_WRITE_REVIEW_STAMP)
  );
}

function writeCodexIdentityCache(input: {
  projectDirectory: string;
  cacheFile: string;
  sessionId: string | undefined;
  skillName: string | undefined;
}): void {
  if (!hasSafewordProjectMarker(input.projectDirectory)) return;
  const sessionId = input.sessionId?.trim();
  const skillName = input.skillName?.trim();
  if (!sessionId || !skillName) return;

  try {
    const cachePath = nodePath.join(resolveNamespaceRoot(input.projectDirectory), input.cacheFile);
    mkdirSync(nodePath.dirname(cachePath), { recursive: true });
    writeFileSync(
      cachePath,
      JSON.stringify({ id: sessionId, skillName, recordedAt: new Date().toISOString() }),
      'utf8',
    );
  } catch {
    // This bridge only enables proof helpers. It must never block a tool call.
  }
}

function rememberCodexRunIdentity(input: {
  projectDirectory: string;
  sessionId: string | undefined;
  skillName: string | undefined;
}): void {
  writeCodexIdentityCache({ ...input, cacheFile: CODEX_RUN_IDENTITY_CACHE });
}

function rememberCodexReviewStampIdentity(input: {
  projectDirectory: string;
  sessionId: string | undefined;
}): void {
  writeCodexIdentityCache({
    projectDirectory: input.projectDirectory,
    cacheFile: CODEX_REVIEW_STAMP_IDENTITY_CACHE,
    sessionId: input.sessionId,
    skillName: REVIEW_STAMP_CACHE_KEY,
  });
}

function extractPatchTargets(command: string): string[] {
  const targets: string[] = [];
  for (const line of command.split(/\r?\n/)) {
    const match = /^\*\*\* (?:Add|Update|Delete) File: (.+)$/.exec(line.trim());
    if (match?.[1]) targets.push(match[1].trim());
  }
  return targets;
}

function extractTargetPaths(input: CodexHookInput): string[] {
  if (input.tool_name === 'apply_patch') {
    return extractPatchTargets(input.tool_input?.command ?? '');
  }

  const filePath = input.tool_input?.file_path ?? input.tool_input?.notebook_path;
  return filePath ? [filePath] : [];
}

/**
 * The handbook this bundle ships. When it is missing, return where it should be
 * so the session hook reports the missing plugin file rather than falling back
 * to a project copy.
 */
function packagedSafewordHandbookPath(): string {
  return (
    findPackagedTemplate('SAFEWORD.md') ??
    nodePath.join(TEMPLATE_DIRECTORIES[0] ?? MODULE_DIRECTORY, 'SAFEWORD.md')
  );
}

/** The bundled handbook when it exists and has content; otherwise undefined. */
function usablePackagedHandbookPath(): string | undefined {
  const instructionsPath = findPackagedTemplate('SAFEWORD.md');
  if (!instructionsPath || !readFileSync(instructionsPath, 'utf8').trim()) return undefined;
  return instructionsPath;
}

function readPackagedSafewordInstructions(): string | undefined {
  const instructionsPath = usablePackagedHandbookPath();
  if (!instructionsPath) return undefined;
  const guidesPath = findPackagedTemplate('guides');
  const guidesAuthority = guidesPath
    ? `current workflow guides live under \`${nodePath.resolve(guidesPath)}\``
    : 'the applicable Safeword guides provide the current workflows';

  return [
    `Current Safeword authority: tickets and their user stories/test definitions live under \`.project/\` (or the configured namespace root), and ${guidesAuthority}.`,
    'These current paths supersede retired Safeword instructions that require `planning/` or `docs/` story/test-definition trees or `~/.agents/coding/guides/`.',
    '',
    // Same one-line instruction as templates/hooks/lib/safeword-context.ts.
    `First, Read \`${nodePath.resolve(instructionsPath)}\` in full, even for trivial requests or right after compaction; a summary or earlier read does not count.`,
  ].join('\n');
}

function findPackagedTemplate(relativePath: string): string | undefined {
  return TEMPLATE_DIRECTORIES.map(directory => nodePath.join(directory, relativePath)).find(
    candidate => existsSync(candidate),
  );
}

function resolvePackagedHook(relativePath: string): string | undefined {
  return findPackagedTemplate(nodePath.join('hooks', relativePath));
}

function hookRuntime(hookPath: string): { runtime: string; args: string[] } {
  const isBun = process.versions.bun !== undefined;
  const runtime =
    process.env.SAFEWORD_AGENT_RUNTIME === 'opencode' || isBun ? process.execPath : 'bun';
  const args = runtime === process.execPath && !isBun ? [hookPath] : ['--no-env-file', hookPath];
  return { runtime, args };
}

function runHookFile(
  hookPath: string,
  rawInput: string,
  projectDirectory: string,
  packagedContextPath = '',
): HookProcessResult {
  const { runtime, args } = hookRuntime(hookPath);
  const result = spawnSync(runtime, args, {
    cwd: nodePath.dirname(hookPath),
    input: rawInput,
    encoding: 'utf8',
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: projectDirectory,
      SAFEWORD_AGENT_RUNTIME: process.env.SAFEWORD_AGENT_RUNTIME ?? 'codex',
      SAFEWORD_PLUGIN_CLI:
        process.env.SAFEWORD_AGENT_RUNTIME === 'opencode'
          ? (process.env.SAFEWORD_PLUGIN_CLI ?? process.argv[1])
          : process.argv[1],
      SAFEWORD_PACKAGED_CONTEXT_PATH: packagedContextPath,
    },
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  return {
    error: result.error,
    status: result.status ?? undefined,
    stderr: result.stderr ?? '',
    stdout: result.stdout ?? '',
  };
}

export function normalizeNamespaceRootLabel(label: string): string | undefined {
  const normalizedLabel = label.replaceAll('\\', '/');
  return normalizedLabel === '.' ||
    normalizedLabel.startsWith('..') ||
    ['.project', '.safeword-project'].includes(normalizedLabel)
    ? undefined
    : normalizedLabel;
}

export function packagedNamespaceRootLabel(projectDirectory: string): string | undefined {
  return normalizeNamespaceRootLabel(
    nodePath.relative(projectDirectory, resolveNamespaceRoot(projectDirectory)) || '.',
  );
}

function runPackagedHook(
  relativePath: string,
  rawInput: string,
  projectDirectory: string,
): HookProcessResult {
  const hookPath = resolvePackagedHook(relativePath);
  if (!hookPath) {
    return {
      error: new Error(`Safeword packaged hook is missing: ${relativePath}`),
      stderr: '',
      stdout: '',
    };
  }

  let executableHookPath = hookPath;
  let temporaryHookDirectory: string | undefined;

  try {
    if (relativePath === 'session-codex-start.ts') {
      // The installed dispatcher imports a project-generated ownership list. Build
      // that one generated dependency in a temporary package copy for CLI delivery.
      temporaryHookDirectory = mkdtempSync(nodePath.join(tmpdir(), 'safeword-codex-hook-'));
      cpSync(nodePath.dirname(hookPath), temporaryHookDirectory, { recursive: true });
      writeFileSync(
        nodePath.join(temporaryHookDirectory, 'lib', 'owned-paths.ts'),
        generateOwnedPathsModule(SAFEWORD_SCHEMA, packagedNamespaceRootLabel(projectDirectory)),
        'utf8',
      );
      executableHookPath = nodePath.join(temporaryHookDirectory, nodePath.basename(hookPath));
    }

    // The copied dispatcher is observation-only and injects package-owned
    // instructions rather than project-local text.
    const packagedContextPath =
      relativePath === 'session-codex-start.ts' ? packagedSafewordHandbookPath() : '';
    return runHookFile(executableHookPath, rawInput, projectDirectory, packagedContextPath);
  } finally {
    if (temporaryHookDirectory) rmSync(temporaryHookDirectory, { recursive: true, force: true });
  }
}

interface PackagedHookSnapshot {
  directory?: string;
  error?: Error;
  hookPath?: string;
}

function embeddedOpenCodePreToolHooks(): { codexPreTool: string; preTool: string } | undefined {
  if (process.env.SAFEWORD_AGENT_RUNTIME !== 'opencode') return undefined;
  if (
    typeof __SAFEWORD_OPENCODE_CODEX_PRE_TOOL_SOURCE__ !== 'string' ||
    typeof __SAFEWORD_OPENCODE_PRE_TOOL_SOURCE__ !== 'string'
  ) {
    return undefined;
  }
  return {
    codexPreTool: __SAFEWORD_OPENCODE_CODEX_PRE_TOOL_SOURCE__,
    preTool: __SAFEWORD_OPENCODE_PRE_TOOL_SOURCE__,
  };
}

function snapshotEmbeddedOpenCodePreToolHook(
  relativePath: string,
): PackagedHookSnapshot | undefined {
  if (relativePath !== PRE_TOOL_QUALITY_HOOK_PATH) return undefined;
  const embedded = embeddedOpenCodePreToolHooks();
  if (!embedded) return undefined;

  const directory = mkdtempSync(
    nodePath.join(tmpdir(), `safeword-opencode-hook-snapshot-${process.pid}-`),
  );
  const hooksDirectory = nodePath.join(directory, 'hooks');
  const codexDirectory = nodePath.join(hooksDirectory, 'codex');
  mkdirSync(codexDirectory, { recursive: true });
  writeFileSync(nodePath.join(hooksDirectory, 'pre-tool-quality.ts'), embedded.preTool, 'utf8');
  const hookPath = nodePath.join(codexDirectory, 'pre-tool-quality.ts');
  writeFileSync(hookPath, embedded.codexPreTool, 'utf8');
  return { directory, hookPath };
}

function requiredSourceRewrite(
  source: string,
  expected: string,
  replacement: string,
  path: string,
): string {
  const index = source.indexOf(expected);
  if (index === -1) {
    throw new Error(
      `OpenCode hook rewrite contract drifted: ${path} no longer contains ${expected}`,
    );
  }
  return source.slice(0, index) + replacement + source.slice(index + expected.length);
}

function rewriteOpenCodeHookRuntime(
  relativePath: string,
  source: string,
  rewritten: string,
  path: string,
): string {
  // Contract tests and downstream packages may replace an adapter with a plain
  // Node-compatible hook. Require exact rewrites only when the corresponding
  // Bun runtime dependency is actually present.
  if (
    relativePath === nodePath.join('codex', 'pre-tool-quality.ts') &&
    source.includes('Bun.stdin')
  ) {
    return requiredSourceRewrite(
      rewritten,
      'return JSON.parse(await Bun.stdin.text()) as CodexHookInput;',
      "const raw = (await import('node:fs')).readFileSync(0, 'utf8');\n    return JSON.parse(raw) as CodexHookInput;",
      path,
    );
  }
  if (
    relativePath === nodePath.join('codex', 'pre-tool-quality-helpers.ts') &&
    source.includes("spawnSync('bun'")
  ) {
    const nodeSpawn = requiredSourceRewrite(
      rewritten,
      "return spawnSync('bun', [claudeHookPath], {",
      'return spawnSync(process.execPath, [claudeHookPath], {',
      path,
    );
    return requiredSourceRewrite(
      nodeSpawn,
      "SAFEWORD_AGENT_RUNTIME: 'codex',",
      "SAFEWORD_AGENT_RUNTIME: 'opencode',",
      path,
    );
  }
  if (relativePath === 'pre-tool-quality.ts' && source.includes('Bun.stdin')) {
    return requiredSourceRewrite(
      rewritten,
      'input = await Bun.stdin.json();',
      "const raw = (await import('node:fs')).readFileSync(0, 'utf8');\n  input = JSON.parse(raw) as HookInput;",
      path,
    );
  }
  return rewritten;
}

function rewriteSnapshotImportsForNode(directory: string, root = directory): void {
  const entries = readdirSync(directory, { withFileTypes: true });
  for (const entry of entries) {
    const path = nodePath.join(directory, entry.name);
    if (entry.isDirectory()) {
      rewriteSnapshotImportsForNode(path, root);
      continue;
    }
    if (!entry.isFile() || !entry.name.endsWith('.ts')) continue;
    const relativePath = nodePath.relative(root, path);
    const source = readFileSync(path, 'utf8');
    const importRewritten = source.replaceAll(
      /(from\s+['"]|import\s*\(\s*['"])(\.{1,2}\/[^'"]+)\.js(['"])/gu,
      '$1$2.ts$3',
    );
    const rewritten = rewriteOpenCodeHookRuntime(relativePath, source, importRewritten, path);
    if (rewritten !== source) writeFileSync(path, rewritten, 'utf8');
  }
}

function snapshotPackagedHook(relativePath: string): PackagedHookSnapshot {
  const packagedHooksDirectory = findPackagedTemplate('hooks');
  if (!packagedHooksDirectory) {
    return (
      snapshotEmbeddedOpenCodePreToolHook(relativePath) ?? {
        error: new Error(`Safeword packaged hook is missing: ${relativePath}`),
      }
    );
  }

  const directory = mkdtempSync(
    nodePath.join(tmpdir(), `safeword-codex-hook-snapshot-${process.pid}-`),
  );
  const stagingHooksDirectory = nodePath.join(directory, 'hooks-copying');
  const snapshotHooksDirectory = nodePath.join(directory, 'hooks');
  try {
    cpSync(packagedHooksDirectory, stagingHooksDirectory, { recursive: true });
    if (process.env.SAFEWORD_AGENT_RUNTIME === 'opencode') {
      rewriteSnapshotImportsForNode(stagingHooksDirectory);
    }
    renameSync(stagingHooksDirectory, snapshotHooksDirectory);
    const hookPath = nodePath.join(snapshotHooksDirectory, relativePath);
    return existsSync(hookPath)
      ? { directory, hookPath }
      : { directory, error: new Error(`Safeword packaged hook is missing: ${relativePath}`) };
  } catch (error) {
    return {
      directory,
      error: error instanceof Error ? error : new Error(String(error)),
    };
  }
}

function hookFailureDetail(result: HookProcessResult): string {
  return result.stderr.trim() || result.error?.message || 'exited without a failure message';
}

// Exit 2 is a generic packaged-hook denial; exit 3 is the deliberate,
// user-recoverable unfinished-feature close block consumed by OpenCode.
const INCOMPLETE_FEATURE_EVIDENCE_EXIT_CODE = 3;

function denyForPackagedHookFailure(result: HookProcessResult): never {
  const detail = hookFailureDetail(result);
  if (
    process.env.SAFEWORD_CODEX_DENY_MODE === EXIT_CODE_DENY_MODE &&
    (result.status === INCOMPLETE_FEATURE_EVIDENCE_EXIT_CODE ||
      result.status === FEATURE_EDIT_DENIED_EXIT_CODE)
  ) {
    process.stderr.write(
      result.status === FEATURE_EDIT_DENIED_EXIT_CODE
        ? 'Finish the Product Plan, obtain independent intake approval and run the returned review advance-intake command.\n'
        : `${detail}\n`,
    );
    process.exit(result.status);
  }
  process.stderr.write(`Safeword packaged PreToolUse hook failed: ${detail}\n`);
  process.exit(2);
}

function emitPackagedPreToolResult(result: HookProcessResult): boolean {
  if (result.error || result.status !== 0) denyForPackagedHookFailure(result);
  if (result.stdout.trim() === '') return false;
  if (process.env.SAFEWORD_CODEX_DENY_MODE === EXIT_CODE_DENY_MODE) {
    try {
      const output = JSON.parse(result.stdout) as Partial<DenialOutput>;
      const reason = output.hookSpecificOutput?.permissionDecisionReason;
      if (output.hookSpecificOutput?.permissionDecision === 'deny' && reason) {
        process.stderr.write(`${reason}\n`);
        process.exit(2);
      }
    } catch {
      // Fall through to the unsupported-output denial below.
    }
    process.stderr.write(
      'Safeword packaged PreToolUse hook returned unsupported output in exit-code mode.\n',
    );
    process.exit(2);
  }
  process.stdout.write(result.stdout);
  return true;
}

function readProjectTextFile(projectDirectory: string, relativePath: string): string | undefined {
  const filePath = nodePath.join(projectDirectory, relativePath);
  return existsSync(filePath) ? readFileSync(filePath, 'utf8') : undefined;
}

function emitAdditionalContext(output: AdditionalContextOutput): void {
  process.stdout.write(`${JSON.stringify(output)}\n`);
}

function packagedAdditionalContext(
  result: HookProcessResult,
  hookEventName: AdditionalContextHookEvent,
): string | undefined {
  if (result.error || result.status !== 0 || result.stdout.trim() === '') return undefined;

  try {
    const output = JSON.parse(result.stdout) as Partial<AdditionalContextOutput>;
    const hookOutput = output.hookSpecificOutput;
    return hookOutput?.hookEventName === hookEventName &&
      typeof hookOutput.additionalContext === 'string' &&
      hookOutput.additionalContext.trim() !== ''
      ? hookOutput.additionalContext.trim()
      : undefined;
  } catch {
    return undefined;
  }
}

function emitStopNoop(): void {
  process.stdout.write('{}\n');
}

function emitStopContinuation(output: StopContinuationOutput): void {
  process.stdout.write(`${JSON.stringify(output)}\n`);
}

function runEnrolledPreToolUse(
  rawInput: string,
  projectDirectory: string,
  qualityResult: HookProcessResult,
): void {
  if (emitPackagedPreToolResult(qualityResult)) return;

  const input = parseCodexHookInput(rawInput);
  if (!input) return;

  rememberCodexRunIdentity({
    projectDirectory,
    sessionId: input.session_id,
    skillName: parseRecordSkillInvocationCommand(input.tool_input?.command ?? ''),
  });

  if (commandInvokesWriteReviewStamp(input.tool_input?.command ?? '')) {
    rememberCodexReviewStampIdentity({
      projectDirectory,
      sessionId: input.session_id,
    });
  }
}

async function runPreToolUse(projectDirectory: string): Promise<void> {
  if (!hasSafewordProjectMarker(projectDirectory)) return;

  // bunx uses a shared cache and can replace a package directory while another
  // hook process is still alive. Snapshot the package-owned gate before waiting
  // on stdin so every transitive import stays stable for this tool call.
  const snapshot = snapshotPackagedHook(PRE_TOOL_QUALITY_HOOK_PATH);
  const rawInput = await readStdin();
  const qualityResult: HookProcessResult = snapshot.hookPath
    ? runHookFile(snapshot.hookPath, rawInput, projectDirectory)
    : { error: snapshot.error, stderr: '', stdout: '' };
  if (snapshot.directory) rmSync(snapshot.directory, { recursive: true, force: true });

  runEnrolledPreToolUse(rawInput, projectDirectory, qualityResult);
}

function containedWorkflowResource(root: string, relative: unknown): string {
  if (typeof relative !== 'string' || nodePath.isAbsolute(relative))
    throw new Error('invalid resource path');
  const resolved = realpathSync(nodePath.resolve(root, relative));
  const contained = nodePath.relative(root, resolved);
  if (
    !contained ||
    contained === '..' ||
    contained.startsWith(`..${nodePath.sep}`) ||
    nodePath.isAbsolute(contained)
  )
    throw new Error('resource escapes package');
  return resolved;
}

function workflowIndexEntries(index: unknown): unknown[] {
  if (
    !index ||
    typeof index !== 'object' ||
    !('version' in index) ||
    index.version !== 1 ||
    !('workflows' in index) ||
    !Array.isArray(index.workflows)
  )
    throw new Error('invalid workflow index');
  return index.workflows as unknown[];
}

function validateWorkflowFlags(value: Record<string, unknown>): void {
  if (
    typeof value.userInvocable !== 'boolean' ||
    typeof value.allowImplicitInvocation !== 'boolean' ||
    !Array.isArray(value.resources) ||
    value.resources.length === 0
  )
    throw new Error('invalid workflow metadata');
}

function workflowEntry(workflow: unknown, names: Set<string>): Record<string, unknown> {
  if (!workflow || typeof workflow !== 'object') throw new Error('invalid workflow entry');
  const value = workflow as Record<string, unknown>;
  if (
    typeof value.name !== 'string' ||
    !/^[a-z][\w-]*$/u.test(value.name) ||
    names.has(value.name) ||
    typeof value.description !== 'string' ||
    !value.description.trim()
  )
    throw new Error('invalid workflow identity');
  validateWorkflowFlags(value);
  names.add(value.name);
  return value;
}

function workflowDescription(root: string, value: Record<string, unknown>): string | undefined {
  const directory = value.userInvocable
    ? CODEX_WORKFLOW_LAYOUT.skills
    : CODEX_WORKFLOW_LAYOUT.internal;
  const expected = nodePath.posix.join(directory, value.name as string, 'SKILL.md');
  const resources = value.resources as unknown[];
  if (value.path !== expected || !resources.includes(expected))
    throw new Error('invalid workflow location');
  const location = containedWorkflowResource(root, value.path);
  for (const resource of resources) containedWorkflowResource(root, resource);
  return !value.userInvocable && value.allowImplicitInvocation
    ? `- ${String(value.name)}: ${String(value.description)}\n  Read: ${location}`
    : undefined;
}

function packagedWorkflowIndex(root: string): unknown {
  const file = nodePath.join(root, CODEX_WORKFLOW_LAYOUT.index);
  for (const path of [nodePath.dirname(file), file])
    if (lstatSync(path).isSymbolicLink()) throw new Error('Workflow index symlink');
  return JSON.parse(readFileSync(file, 'utf8')) as unknown;
}

function installedEssentialCore(root: string): string {
  for (const template of TESTING_CORE_LAYOUT.templates) {
    const relative = nodePath.posix.join(CODEX_WORKFLOW_LAYOUT.templates, template);
    const file = containedWorkflowResource(root, relative);
    assertTestingCore(readFileSync(file, 'utf8'), template);
  }
  return testingCoreBlock();
}

function packagedWorkflowContext(): string {
  if (process.env.SAFEWORD_AGENT_RUNTIME === 'opencode') return '';
  try {
    const root = realpathSync(nodePath.resolve(MODULE_DIRECTORY, '..'));
    // npm/source entrypoints also expose this command, but own no native index.
    if (!existsSync(nodePath.join(root, '.codex-plugin'))) return '';
    const index = packagedWorkflowIndex(root);
    const names = new Set<string>();
    const descriptions: string[] = [];
    const revision = validatedResourceRevision(root, index);
    const revisionContext = resourceRevisionContext(revision);
    let characters = revisionContext.length;
    for (const workflow of workflowIndexEntries(index)) {
      const value = workflowEntry(workflow, names);
      const description = workflowDescription(root, value);
      characters +=
        String(value.name).length + String(value.description).length + String(value.path).length;
      if (description) descriptions.push(description);
    }
    if (characters > CODEX_SKILL_METADATA_LIMIT)
      throw new Error('Workflow metadata budget exceeded');
    return [
      'Safeword internal workflows are available automatically by description. Read the matching resource when the task needs it; these resources are not explicit selector entries.',
      revisionContext,
      ...descriptions,
      'Resource reads grant no coding, review, planning, continuation or outbound authority. Existing guards remain authoritative.',
      'Essential guidance does not invoke a workflow or grant authority.',
      installedEssentialCore(root),
    ].join('\n');
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return `Safeword workflow discovery unavailable: ${detail}. Regenerate or repair this installed package before relying on internal discovery.`;
  }
}

function augmentSessionStart(stdout: string, context: string): string {
  try {
    const output = JSON.parse(stdout) as AdditionalContextOutput;
    const previous = output.hookSpecificOutput?.additionalContext;
    if (typeof previous !== 'string' || output.hookSpecificOutput.hookEventName !== 'SessionStart')
      throw new Error('invalid startup context');
    const combined = `${previous}\n\n${context}`;
    if (Buffer.byteLength(combined) > CODEX_STARTUP_CONTEXT_LIMIT)
      throw new Error('startup context byte budget exceeded');
    output.hookSpecificOutput.additionalContext = combined;
    return `${JSON.stringify(output)}\n`;
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    process.stderr.write(
      `Safeword workflow discovery unavailable: ${detail}; repair the installed package.\n`,
    );
    return stdout;
  }
}

async function runSessionStart(projectDirectory: string): Promise<void> {
  const rawInput = await readStdin();
  const packagedResult = runPackagedHook('session-codex-start.ts', rawInput, projectDirectory);
  if (packagedResult.stderr) process.stderr.write(packagedResult.stderr);
  if (packagedResult.stdout.trim() !== '') {
    const context =
      packagedResult.status === 0
        ? packagedWorkflowContext()
        : 'Safeword workflow discovery unavailable: startup failed; repair the installed package.';
    process.stdout.write(
      context ? augmentSessionStart(packagedResult.stdout, context) : packagedResult.stdout,
    );
    return;
  }
  if (!usablePackagedHandbookPath()) {
    // Surface the hook's missing-handbook error instead of starting silently.
    process.stderr.write(
      packagedResult.stderr ||
        `Safeword's plugin is missing its packaged handbook at ${packagedSafewordHandbookPath()}. Reinstall or update the Safeword plugin; Safeword does not fall back to a project copy.\n`,
    );
    process.exitCode = 1;
    return;
  }

  const input = parseCodexHookInput(rawInput);
  if (!input) return;

  const additionalContext = readPackagedSafewordInstructions();
  if (!additionalContext) return;

  const stdout = JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'SessionStart',
      additionalContext,
    },
  });
  const context = packagedWorkflowContext();
  process.stdout.write(context ? augmentSessionStart(stdout, context) : `${stdout}\n`);
}

function postToolLintInputs(
  input: CodexHookInput | undefined,
  rawInput: string,
  projectDirectory: string,
): string[] {
  if (input?.tool_name !== 'apply_patch') return [rawInput];

  return extractTargetPaths(input).map(filePath =>
    JSON.stringify({
      tool_input: { file_path: nodePath.resolve(projectDirectory, filePath) },
    }),
  );
}

function boundedLintWarning(output: string): string {
  const bytes = Buffer.from(output);
  const limit = 16 * 1024;
  if (bytes.length <= limit) return output;
  const notice = '\n[Additional lint output truncated; these are not all findings.]';
  return `${bytes.subarray(0, limit - Buffer.byteLength(notice) - 3).toString('utf8')}${notice}`;
}

function collectPostToolLintContexts(lintInputs: string[], projectDirectory: string): string[] {
  const contexts: string[] = [];
  for (const lintInput of lintInputs) {
    const lintResult = runPackagedHook('post-tool-lint.ts', lintInput, projectDirectory);
    const context = packagedAdditionalContext(lintResult, 'PostToolUse');
    const output = lintResult.stdout.trim();
    if (context) contexts.push(context);
    else if (output) contexts.push(boundedLintWarning(output));
  }
  return contexts;
}

/**
 * Packaged PostToolUse hooks contributing plain additional context, applied
 * in order. The lint hooks are not listed here: they carry a stdout fallback
 * that {@link collectPostToolLintContexts} handles separately.
 */
const POST_TOOL_CONTEXT_HOOKS = [
  'codex/post-tool-quality.ts',
  'codex/post-tool-skill-nudge.ts',
] as const;

async function codexScenarioEvent(projectDirectory: string, event: ScenarioEvent) {
  if (!scenarioAction(projectDirectory, event)) return {};
  const { nativeScenarioEvent } = await import('../review/scenario-handoff.js');
  return nativeScenarioEvent(projectDirectory, event, 'codex');
}

async function runPostToolUse(projectDirectory: string): Promise<void> {
  const rawInput = await readStdin();
  if (!hasSafewordProjectMarker(projectDirectory)) return;
  const input = parseCodexHookInput(rawInput);
  const lintInputs = postToolLintInputs(input, rawInput, projectDirectory);
  const contexts = collectPostToolLintContexts(lintInputs, projectDirectory);
  const handoff = await codexScenarioEvent(projectDirectory, {
    ...input,
    hook_event_name: 'PostToolUse',
  });
  if (handoff.context) contexts.push(handoff.context);

  for (const hook of POST_TOOL_CONTEXT_HOOKS) {
    const context = packagedAdditionalContext(
      runPackagedHook(hook, rawInput, projectDirectory),
      'PostToolUse',
    );
    if (context) contexts.push(context);
  }

  const additionalContext = readProjectTextFile(projectDirectory, POST_TOOL_GUIDANCE_PATH)?.trim();
  if (additionalContext) contexts.push(additionalContext);
  if (handoff.status === 'withheld') {
    // Replace the individual review verdict with the outcome of the final handoff check.
    process.stdout.write(JSON.stringify({ continue: false, stopReason: handoff.context }));
    return;
  }
  if (contexts.length === 0) return;

  emitAdditionalContext({
    hookSpecificOutput: {
      hookEventName: 'PostToolUse',
      additionalContext: contexts.join('\n\n'),
    },
  });
}

async function runUserPromptSubmit(projectDirectory: string): Promise<void> {
  const rawInput = await readStdin();
  const timestamp = runPackagedHook(
    'prompt-timestamp.ts',
    rawInput,
    projectDirectory,
  ).stdout.trim();
  const contexts = timestamp ? [timestamp] : [];
  if (hasSafewordProjectMarker(projectDirectory)) {
    const input = parseCodexHookInput(rawInput);
    const handoff = await codexScenarioEvent(projectDirectory, {
      ...input,
      hook_event_name: 'UserPromptSubmit',
    });
    if (handoff.status === 'unbound') {
      process.stderr.write(
        'This reply has no matching current scenario request in this session.\n',
      );
      process.exitCode = 2;
      return;
    }
    if (handoff.context) contexts.push(handoff.context);
    const retroNudge = packagedAdditionalContext(
      runPackagedHook('prompt-retro-nudge.ts', rawInput, projectDirectory),
      'UserPromptSubmit',
    );
    if (retroNudge) contexts.push(retroNudge);
  }

  const queuedContext = readProjectTextFile(projectDirectory, PROMPT_CONTEXT_PATH)?.trim();
  if (queuedContext) contexts.push(queuedContext);

  emitAdditionalContext({
    hookSpecificOutput: {
      hookEventName: 'UserPromptSubmit',
      additionalContext: contexts.join('\n\n'),
    },
  });
}

/**
 * The packaged stop hook's stdout carries three distinct meanings:
 * `block` (a real continuation to pass through), `noop` (a literal `{}`,
 * meaning "nothing to say" — project-owned continuations still apply), and
 * `absent` (no output at all).
 */
function classifyPackagedStopOutput(stdout: string): 'absent' | 'block' | 'noop' {
  const trimmed = stdout.trim();
  if (trimmed === '') return 'absent';
  return trimmed === '{}' ? 'noop' : 'block';
}

async function runStop(projectDirectory: string): Promise<void> {
  const rawInput = await readStdin();
  if (!hasSafewordProjectMarker(projectDirectory)) {
    emitStopNoop();
    return;
  }
  const input = parseCodexHookInput(rawInput);
  const handoff = await codexScenarioEvent(projectDirectory, { ...input, hook_event_name: 'Stop' });
  const stopInput =
    handoff.status === 'presented'
      ? JSON.stringify({ ...JSON.parse(rawInput), scenario_request_presented: true })
      : rawInput;
  const packagedResult = runPackagedHook('codex/stop.ts', stopInput, projectDirectory);
  const packaged = classifyPackagedStopOutput(packagedResult.stdout);
  if (packaged === 'block') {
    process.stdout.write(packagedResult.stdout);
    return;
  }

  // A packaged no-op does not suppress project-owned continuations.
  const reason = readProjectTextFile(projectDirectory, STOP_CONTINUATION_PATH)?.trim();
  if (reason) {
    emitStopContinuation({ decision: 'block', reason });
    return;
  }

  // Pass the packaged no-op through verbatim rather than re-emitting `{}\n`.
  if (packaged === 'noop') {
    process.stdout.write(packagedResult.stdout);
    return;
  }

  emitStopNoop();
}

const CODEX_HOOK_RUNNERS: Record<SupportedCodexHookEvent, (project: string) => Promise<void>> = {
  'post-tool-use': runPostToolUse,
  'pre-tool-use': runPreToolUse,
  'session-start': runSessionStart,
  stop: runStop,
  'user-prompt-submit': runUserPromptSubmit,
};

function requireNativeProject(
  input: CodexHookInput | undefined,
  event: SupportedCodexHookEvent,
): void {
  if (
    input?.cwd?.trim() ||
    process.env.CLAUDE_PROJECT_DIR?.trim() ||
    hasSafewordProjectMarker(process.cwd())
  )
    return;
  process.stderr.write('Safeword: Native hook input is missing its project directory.\n');
  process.exit(event === 'pre-tool-use' ? 2 : 0);
}

export async function codexHook(
  event: string,
  options: { pluginHook?: boolean } = {},
): Promise<void> {
  const normalized = normalizeEvent(event);
  if (normalized === undefined) {
    process.stderr.write(`Safeword ignored unknown Codex hook event: ${event}\n`);
    return;
  }
  // Native commands start outside project configuration; the host supplies cwd.
  const input = options.pluginHook === true ? parseCodexHookInput(await readStdin()) : undefined;
  const projectDirectory = resolveCodexProjectDirectory(input?.cwd ?? process.cwd());
  if (options.pluginHook === true) {
    requireNativeProject(input, normalized);
    try {
      recordCodexHookProof(normalized, process.env, new Date(), {
        projectDirectory,
        sessionId: input?.session_id,
      });
    } catch {
      // Proof is advisory state. A read-only or malformed CODEX_HOME must never
      // prevent the packaged hook itself from protecting the project.
    }
    if (legacyCodexEventIsViable(projectDirectory, normalized)) return;
  }
  await CODEX_HOOK_RUNNERS[normalized](projectDirectory);
}
