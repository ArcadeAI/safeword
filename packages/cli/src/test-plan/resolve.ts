/**
 * test-plan resolver (ticket BKTTZA).
 *
 * Given a repo root, emit the test/build command for EVERY language present —
 * polyglot, no first-match. Pure except for an injectable `isToolAvailable`
 * probe, so runner selection is unit-testable without real toolchains. Plan-only:
 * each entry carries the command it WOULD run; callers execute.
 *
 * Reaches the consumers (verify/audit/test-runner) via the `safeword project test-plan`
 * CLI — shipped hooks cannot import safeword code, so the CLI is the seam.
 *
 * Each entry is rooted at the manifest that owns it, so monorepos can emit
 * multiple same-language lanes without borrowing a sibling's config or lockfile.
 */

import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync } from 'node:fs';
import nodePath from 'node:path';
import process from 'node:process';

import { parse } from 'smol-toml';

import { commandWords, parseShellCommandList } from '../../templates/hooks/lib/shell-segments.js';
import { pythonWorkspaceOwns } from '../packs/python/setup.js';
import { findAllInTree, findFileMatchingInTree, indexFilesInTree } from '../utils/fs.js';
import { detectPackageManager } from '../utils/install.js';
import { matchesWorkspacePattern } from '../utils/workspace-pattern.js';
import { getWorkspacePatterns, WORKSPACE_ROOTS } from '../utils/workspaces.js';

export type PlanKind = 'test' | 'build' | 'verify' | 'typecheck' | 'deps' | 'bdd';
export type Language = 'javascript' | 'python' | 'go' | 'rust' | 'sql';

export interface PlanEntry {
  language: Language;
  /** Directory the command runs in (the discovered manifest's directory). */
  cwd: string;
  /** The command string to run. Plan-only — never executed here. */
  command: string;
  /** The detected runner (e.g. pytest, tox, unittest, nextest, cargo, go, pnpm). */
  runner: string;
  /** Whether the runner's toolchain is installed. Unavailable entries are kept (visible), never dropped. */
  available: boolean;
}

export interface ResolveOptions {
  kind?: PlanKind;
  /** Injected for tests; defaults to a real `command -v` probe. */
  isToolAvailable?: (tool: string) => boolean;
}

type ToolProbe = (tool: string) => boolean;
/** filename → directory of its shallowest occurrence (from one tree walk). */
type ManifestIndex = ReadonlyMap<string, string>;

const PYTHON_MANIFESTS = ['pyproject.toml', 'requirements.txt', 'setup.py', 'setup.cfg', 'tox.ini'];
const SQL_PROJECT_MARKERS = ['dbt_project.yml', 'sqlc.yaml', 'sqlc.yml', 'sqlc.json', '.sqlfluff'];
// Per-tool config-marker files — the opt-in signals that gate the python
// `typecheck` (mypy/pyright) and `bdd` (behave) lanes. Single-sourced here so a
// new marker lands in the detector, the cwd resolution, AND the tree index with
// one edit (each name is also read by the matching *Configured detector below).
const MYPY_MARKER_FILES = ['mypy.ini', '.mypy.ini'] as const;
const PYRIGHT_MARKER_FILES = ['pyrightconfig.json'] as const;
const BEHAVE_MARKER_FILES = ['behave.ini', '.behaverc'] as const;
/** Every manifest probed via the tree (root-only files like package.json/go.work are checked directly). */
const TREE_MANIFESTS = new Set<string>([
  ...PYTHON_MANIFESTS,
  'pytest.ini',
  '.pytest.ini',
  'uv.lock',
  'poetry.lock',
  ...MYPY_MARKER_FILES,
  ...PYRIGHT_MARKER_FILES,
  ...BEHAVE_MARKER_FILES,
  'go.mod',
  'Cargo.toml',
  ...SQL_PROJECT_MARKERS,
]);

/** Index only files owned by one detected project root. */
function directManifestIndex(directory: string): ManifestIndex {
  return new Map(
    [...TREE_MANIFESTS]
      .filter(name => {
        try {
          return lstatSync(nodePath.join(directory, name)).isFile();
        } catch {
          return false;
        }
      })
      .map(name => [name, directory]),
  );
}

function directoriesWithAnyManifest(root: string, manifests: readonly string[]): string[] {
  return [...new Set(manifests.flatMap(manifest => findAllInTree(root, manifest)))].toSorted(
    (left, right) => left.localeCompare(right),
  );
}

function pythonProjectIndex(directory: string, root: string): ManifestIndex {
  const index = new Map(directManifestIndex(directory));
  if (directory === root) return index;
  if (existsSync(nodePath.join(root, 'uv.lock')) && pythonWorkspaceOwns(root, directory)) {
    index.set('uv.lock', root);
  }
  return index;
}

function cargoWorkspaceOwns(workspaceDirectory: string, candidate: string): boolean {
  try {
    const document = parse(
      readFileSync(nodePath.join(workspaceDirectory, 'Cargo.toml'), 'utf8'),
    ) as {
      workspace?: { members?: unknown; exclude?: unknown };
    };
    if (!document.workspace) return false;
    const relative = nodePath.relative(workspaceDirectory, candidate);
    const members = Array.isArray(document.workspace.members)
      ? document.workspace.members.filter((member): member is string => typeof member === 'string')
      : [];
    const excluded = Array.isArray(document.workspace.exclude)
      ? document.workspace.exclude.filter((member): member is string => typeof member === 'string')
      : [];
    if (excluded.some(pattern => matchesWorkspacePattern(relative, pattern))) return false;
    return (
      members.some(pattern => matchesWorkspacePattern(relative, pattern)) ||
      cargoImplicitMember(workspaceDirectory, candidate, members)
    );
  } catch {
    return false;
  }
}

function cargoImplicitMember(
  workspaceDirectory: string,
  candidate: string,
  members: readonly string[],
): boolean {
  // Cargo also makes path dependencies beneath the workspace root implicit
  // members. Walk the path-dependency graph from the root package and every
  // explicit member so those crates do not receive duplicate standalone lanes.
  const queue = findAllInTree(workspaceDirectory, 'Cargo.toml').filter(directory => {
    if (directory === workspaceDirectory) return true;
    const relative = nodePath.relative(workspaceDirectory, directory);
    return members.some(pattern => matchesWorkspacePattern(relative, pattern));
  });
  const visited = new Set<string>();
  while (queue.length > 0) {
    const directory = queue.shift();
    if (directory === undefined) break;
    if (visited.has(directory)) continue;
    visited.add(directory);
    const manifest = parse(readFileSync(nodePath.join(directory, 'Cargo.toml'), 'utf8')) as Record<
      string,
      unknown
    >;
    const nested = cargoPathDependencyDirectories(manifest, directory).filter(path =>
      path.startsWith(`${workspaceDirectory}${nodePath.sep}`),
    );
    if (nested.includes(candidate)) return true;
    queue.push(...nested.filter(path => !visited.has(path)));
  }
  return false;
}

function cargoPathDependencyDirectories(
  manifest: Readonly<Record<string, unknown>>,
  manifestDirectory: string,
): string[] {
  const baseTables: unknown[] = [
    manifest.dependencies,
    manifest['dev-dependencies'],
    manifest['build-dependencies'],
  ];
  const workspace = manifest.workspace;
  const targets = manifest.target;
  const workspaceTables = objectRecord(workspace) ? [workspace.dependencies] : [];
  const targetTables = objectRecord(targets)
    ? Object.values(targets).flatMap(target => {
        if (!objectRecord(target)) return [];
        return [target.dependencies, target['dev-dependencies'], target['build-dependencies']];
      })
    : [];
  return [...baseTables, ...workspaceTables, ...targetTables].flatMap(table =>
    cargoDependencyTablePaths(table, manifestDirectory),
  );
}

function objectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function cargoDependencyTablePaths(table: unknown, manifestDirectory: string): string[] {
  if (!objectRecord(table)) return [];
  return Object.values(table).flatMap(dependency => {
    if (!objectRecord(dependency)) return [];
    const path = dependency.path;
    return typeof path === 'string' ? [nodePath.resolve(manifestDirectory, path)] : [];
  });
}

function javascriptProjectDirectories(root: string): string[] {
  const declaredPatterns = getWorkspacePatterns(root);
  const patterns =
    declaredPatterns.length > 0 ? declaredPatterns : WORKSPACE_ROOTS.map(name => `${name}/*`);
  return findAllInTree(root, 'package.json').filter(directory => {
    if (directory === root) return true;
    const relative = nodePath.relative(root, directory);
    const included = patterns.filter(pattern => !pattern.startsWith('!'));
    const excluded = patterns
      .filter(pattern => pattern.startsWith('!'))
      .map(pattern => pattern.slice(1));
    return (
      included.some(pattern => matchesWorkspacePattern(relative, pattern)) &&
      excluded.every(pattern => !matchesWorkspacePattern(relative, pattern))
    );
  });
}

function pythonProjectMarkers(kind: PlanKind): readonly string[] {
  if (kind === 'typecheck') {
    return [...MYPY_MARKER_FILES, ...PYRIGHT_MARKER_FILES, 'pyproject.toml', 'setup.cfg'];
  }
  if (kind === 'bdd') return [...BEHAVE_MARKER_FILES, 'pyproject.toml', 'setup.cfg'];
  return PYTHON_MANIFESTS;
}

/**
 * Kinds each non-Rust resolver opts out of, so a new PlanKind fails safe (the
 * language emits nothing) instead of falling through to a wrong command. `deps`
 * emits an ecosystem-native vulnerability scan where this resolver has a
 * supported scanner; SQL intentionally has no dependency-audit lane.
 * `typecheck` emits for JS/TS (`typecheck`
 * script), Python (mypy/pyright when configured), and Rust (clippy, in
 * resolveRust); Go's compiler covers it. `bdd` (Gherkin acceptance) emits for JS
 * (cucumber-js) and Python (behave); Go's godog and Rust's cucumber-rs fold into
 * the native test lane, so those skip it. Frozen sets mirror the manifest-set
 * idiom above and keep the guards uniform.
 */
const PYTHON_PLAN_KINDS: ReadonlySet<PlanKind> = new Set([
  'test',
  'verify',
  'typecheck',
  'deps',
  'bdd',
]);
const GO_PLAN_KINDS: ReadonlySet<PlanKind> = new Set(['test', 'verify', 'build', 'deps']);
const RUST_PLAN_KINDS: ReadonlySet<PlanKind> = new Set([
  'test',
  'verify',
  'build',
  'typecheck',
  'deps',
]);
const SQL_PLAN_KINDS: ReadonlySet<PlanKind> = new Set(['test', 'verify', 'build']);

/**
 * Parse the `SAFEWORD_FAKE_TOOLS` test seam (same spirit as `SAFEWORD_SKIP_INSTALL`):
 * `all` → everything installed; `only:a,b` → allowlist; `none:a,b` → denylist.
 * Lets the BDD acceptance lane drive the real CLI deterministically without
 * depending on the host's actual toolchains.
 */
function fakeToolProbe(spec: string): (tool: string) => boolean {
  if (spec.startsWith('only:')) {
    const set = parseToolList(spec, 'only:');
    return tool => set.has(tool);
  }
  if (spec.startsWith('none:')) {
    const set = parseToolList(spec, 'none:');
    return tool => !set.has(tool);
  }
  if (spec === 'all') return allToolsAvailable;
  throw new Error(`Invalid SAFEWORD_FAKE_TOOLS value: ${spec}`);
}

/** Parse the comma-separated tool list after a `only:` / `none:` prefix. */
function parseToolList(spec: string, prefix: string): Set<string> {
  return new Set(spec.slice(prefix.length).split(',').filter(Boolean));
}

function allToolsAvailable(): boolean {
  return true;
}

function defaultIsToolAvailable(tool: string): boolean {
  const fake = process.env.NODE_ENV === 'test' ? process.env.SAFEWORD_FAKE_TOOLS : undefined;
  if (fake !== undefined) return fakeToolProbe(fake)(tool);
  if (process.platform === 'win32') {
    return spawnSync('where.exe', [tool], { stdio: 'ignore' }).status === 0;
  }
  return (
    spawnSync('/bin/sh', ['-c', 'command -v "$1"', 'safeword-tool-probe', tool], {
      stdio: 'ignore',
    }).status === 0
  );
}

function entry(
  language: Language,
  cwd: string,
  command: string,
  runner: string,
  available: boolean,
): PlanEntry {
  return { language, cwd, command, runner, available };
}

function readInstalledPacks(root: string): Set<string> | undefined {
  const configPath = nodePath.join(root, '.safeword', 'config.json');
  if (!existsSync(configPath)) return undefined;

  try {
    const parsed = JSON.parse(readFileSync(configPath, 'utf8')) as { installedPacks?: unknown };
    if (!Array.isArray(parsed.installedPacks)) return undefined;
    return new Set(
      parsed.installedPacks.filter((pack): pack is string => typeof pack === 'string'),
    );
  } catch {
    return undefined;
  }
}

function isLanguageEnabled(language: Language, installedPacks: Set<string> | undefined): boolean {
  if (installedPacks === undefined) return true;

  if (language === 'javascript') {
    return installedPacks.has('typescript') || installedPacks.has('javascript');
  }
  if (language === 'go') {
    return installedPacks.has('golang') || installedPacks.has('go');
  }
  return installedPacks.has(language);
}

/** Directory of the first listed manifest present in the index, or root if none. */
function firstDirectory(root: string, index: ManifestIndex, names: readonly string[]): string {
  for (const name of names) {
    const dir = index.get(name);
    if (dir !== undefined) return dir;
  }
  return root;
}

/** Root package.json scripts, or undefined when absent/unparseable (so a malformed manifest never aborts the plan). */
function readRootScripts(root: string): Record<string, string> | undefined {
  try {
    const pkg = JSON.parse(readFileSync(nodePath.join(root, 'package.json'), 'utf8')) as {
      scripts?: Record<string, string>;
    };
    return pkg.scripts ?? {};
  } catch {
    return undefined;
  }
}

/**
 * Kinds that map 1:1 to a project's own package.json script: `bdd` → the separate
 * cucumber-js `test:bdd` lane (`npm test` doesn't run it); `typecheck` → the
 * `tsc --noEmit` CI-lint signal a green test run can hide (#436); `build` → the
 * build script. Each emits only when the script exists.
 */
const JS_DIRECT_SCRIPT: Partial<Record<PlanKind, string>> = {
  bdd: 'test:bdd',
  typecheck: 'typecheck',
  build: 'build',
};

function resolveJs(
  projectDirectory: string,
  kind: PlanKind,
  isAvailable: ToolProbe,
  packageManagerDirectory: string = projectDirectory,
): PlanEntry | undefined {
  const scripts = readRootScripts(projectDirectory);
  if (!scripts) return undefined;
  const pm = detectPackageManager(packageManagerDirectory);
  if (kind === 'deps') {
    const command = pm === 'yarn' ? yarnAuditCommand(packageManagerDirectory) : `${pm} audit`;
    return entry('javascript', projectDirectory, command, pm, isAvailable(pm));
  }
  const script = selectedJsScript(scripts, kind);
  return script
    ? entry('javascript', projectDirectory, `${pm} run ${script}`, pm, isAvailable(pm))
    : undefined;
}

function yarnAuditCommand(packageManagerDirectory: string): string {
  if (existsSync(nodePath.join(packageManagerDirectory, '.yarnrc.yml'))) return 'yarn npm audit';
  try {
    const lockfile = readFileSync(nodePath.join(packageManagerDirectory, 'yarn.lock'), 'utf8');
    return /^__metadata:\s*$/mu.test(lockfile) ? 'yarn npm audit' : 'yarn audit';
  } catch {
    return 'yarn audit';
  }
}

/** Returns the first script name in `priority` that exists in `scripts`, or undefined. */
function firstScript(
  scripts: Record<string, string>,
  priority: readonly string[],
): string | undefined {
  return priority.find(name => Object.hasOwn(scripts, name));
}

/** Prefer a gate-tuned `test:done` subset, else `test`; undefined when neither exists. */
function pickTestScript(scripts: Record<string, string>): string | undefined {
  return firstScript(scripts, ['test:done', 'test']);
}

/** For done-gate verification: prefer the authoritative full suite over fast subsets. */
function pickVerifyScript(scripts: Record<string, string>): string | undefined {
  return firstScript(scripts, ['test:ci', 'test', 'test:done']);
}

/** Return the package script selected for a JavaScript plan kind, when one exists. */
function selectedJsScript(scripts: Record<string, string>, kind: PlanKind): string | undefined {
  if (kind === 'deps') return undefined;
  const directScript = JS_DIRECT_SCRIPT[kind];
  if (directScript !== undefined) {
    return Object.hasOwn(scripts, directScript) ? directScript : undefined;
  }
  if (kind === 'verify') return pickVerifyScript(scripts);
  if (kind === 'test') return pickTestScript(scripts);
  return undefined;
}

/**
 * True only for an explicit package-manager delegation to this workspace lane.
 * This deliberately avoids guessing whether arbitrary shell commands happen to
 * cover a child package; only an exact cwd + script invocation is deduplicated.
 */
function scriptDelegatesToWorkspace(
  body: string,
  relativeDirectory: string,
  script: string,
): boolean {
  const patterns = [relativeDirectory, `./${relativeDirectory}`].flatMap(target => [
    ['bun', 'run', '--cwd', target, script],
    ['bun', '--cwd', target, 'run', script],
    ['npm', '--prefix', target, 'run', script],
    ['pnpm', '--dir', target, 'run', script],
    ['pnpm', '-C', target, 'run', script],
    ['yarn', '--cwd', target, script],
    ['yarn', '--cwd', target, 'run', script],
  ]);

  const segments = parseShellCommandList(body);
  return segments.some((segment, index) => {
    const previousSegment = index === 0 ? undefined : segments[index - 1];
    if (previousSegment?.operatorAfter === '||' || previousSegment?.operatorAfter === '&&') {
      return false;
    }

    const words = commandWords(segment.command);
    return patterns.some(pattern =>
      pattern.every((token, tokenIndex) => words[tokenIndex] === token),
    );
  });
}

function rootScriptDelegatesToWorkspace(root: string, directory: string, kind: PlanKind): boolean {
  const rootScripts = readRootScripts(root);
  const workspaceScripts = readRootScripts(directory);
  if (!rootScripts || !workspaceScripts) return false;
  const rootScript = selectedJsScript(rootScripts, kind);
  const workspaceScript = selectedJsScript(workspaceScripts, kind);
  if (!rootScript || !workspaceScript) return false;
  return scriptDelegatesToWorkspace(
    rootScripts[rootScript] ?? '',
    nodePath.relative(root, directory),
    workspaceScript,
  );
}

/** True when an indexed `file` contains `marker`. */
function configContains(index: ManifestIndex, file: string, marker: string): boolean {
  const dir = index.get(file);
  if (dir === undefined) return false;
  try {
    return readFileSync(nodePath.join(dir, file), 'utf8').includes(marker);
  } catch {
    return false;
  }
}

function pytestConfigured(index: ManifestIndex): boolean {
  if (index.has('pytest.ini') || index.has('.pytest.ini')) return true;
  if (configContains(index, 'pyproject.toml', '[tool.pytest.ini_options]')) return true;
  return configContains(index, 'setup.cfg', '[tool:pytest]');
}

/**
 * behave is the one Python Gherkin runner that does NOT fold into pytest — it has
 * its own `behave` command. pytest-bdd (the other option) is collected by pytest
 * and already runs in the test lane, so the `bdd` kind gates strictly on behave
 * config to avoid double-running its scenarios.
 *
 * `tox.ini [behave]` is deliberately NOT a signal: when a tox.ini exists, the
 * test/verify lane already runs `tox` (the umbrella runner, which typically drives
 * behave), so keying the bdd lane on it too would double-run the same scenarios.
 */
function behaveConfigured(index: ManifestIndex): boolean {
  if (BEHAVE_MARKER_FILES.some(file => index.has(file))) return true;
  if (configContains(index, 'pyproject.toml', '[tool.behave]')) return true;
  return configContains(index, 'setup.cfg', '[behave]');
}

/** mypy config markers — the opt-in signal for the python `typecheck` lane. */
function mypyConfigured(index: ManifestIndex): boolean {
  if (MYPY_MARKER_FILES.some(file => index.has(file))) return true;
  if (configContains(index, 'pyproject.toml', '[tool.mypy]')) return true;
  return configContains(index, 'setup.cfg', '[mypy]');
}

/** pyright config markers — the fallback opt-in signal for the python `typecheck` lane. */
function pyrightConfigured(index: ManifestIndex): boolean {
  if (PYRIGHT_MARKER_FILES.some(file => index.has(file))) return true;
  return configContains(index, 'pyproject.toml', '[tool.pyright]');
}

function isPythonTestFile(filename: string): boolean {
  return (
    filename.endsWith('.py') &&
    (filename.startsWith('test_') ||
      filename.endsWith('_test.py') ||
      filename.endsWith('_tests.py'))
  );
}

/**
 * Package-manager-aware invocation for a Python tool (pytest, behave, mypy, …).
 * Returns the command plus the binary whose presence gates `available`: the package
 * manager when the project is uv/poetry-locked, else the tool itself.
 */
function pythonInvocation(
  index: ManifestIndex,
  binary: string,
  args = '',
): { command: string; runner: string } {
  const suffix = args ? ` ${args}` : '';
  if (index.has('uv.lock')) return { command: `uv run --locked ${binary}${suffix}`, runner: 'uv' };
  if (index.has('poetry.lock'))
    return { command: `poetry run ${binary}${suffix}`, runner: 'poetry' };
  return { command: `${binary}${suffix}`, runner: binary };
}

/**
 * Python static type-check lane. Opt-in only: Python is dynamically typed and tests
 * never check types, so this emits a command ONLY when the project configures mypy
 * or pyright — the same shape as the JS `typecheck` script gate (#436).
 */
function resolvePythonTypecheck(
  index: ManifestIndex,
  cwd: string,
  isAvailable: ToolProbe,
): PlanEntry | undefined {
  if (mypyConfigured(index)) {
    const { command, runner } = pythonInvocation(index, 'mypy', '.');
    return entry('python', cwd, command, runner, isAvailable(runner));
  }
  if (pyrightConfigured(index)) {
    const { command, runner } = pythonInvocation(index, 'pyright');
    return entry('python', cwd, command, runner, isAvailable(runner));
  }
  return undefined;
}

/** Python standalone-BDD lane — behave only (pytest-bdd already runs in the test lane). */
function resolvePythonBdd(
  index: ManifestIndex,
  cwd: string,
  isAvailable: ToolProbe,
): PlanEntry | undefined {
  if (!behaveConfigured(index)) return undefined;
  const { command, runner } = pythonInvocation(index, 'behave');
  return entry('python', cwd, command, runner, isAvailable(runner));
}

function declaresUnittest(index: ManifestIndex): boolean {
  const directory = index.get('pyproject.toml');
  if (!directory) return false;
  try {
    const config = parse(readFileSync(nodePath.join(directory, 'pyproject.toml'), 'utf8')) as {
      tool?: { safeword?: { 'test-runner'?: unknown } };
    };
    return config.tool?.safeword?.['test-runner'] === 'unittest';
  } catch {
    return false;
  }
}

function unittestEntry(index: ManifestIndex, cwd: string, isAvailable: ToolProbe): PlanEntry {
  const managed = index.has('uv.lock') || index.has('poetry.lock');
  const python = managed || !isAvailable('python3') ? 'python' : 'python3';
  const { command, runner } = pythonInvocation(index, python, '-m unittest discover');
  return entry('python', cwd, command, 'unittest', isAvailable(runner));
}

/** Use the declared Python suite before inferring a runner from the environment. */
function resolvePythonTest(
  index: ManifestIndex,
  cwd: string,
  isAvailable: ToolProbe,
  nestedProjects: ReadonlySet<string>,
): PlanEntry | undefined {
  if (index.has('tox.ini')) return entry('python', cwd, 'tox', 'tox', isAvailable('tox'));
  if (declaresUnittest(index)) return unittestEntry(index, cwd, isAvailable);
  const hasPythonTests =
    findFileMatchingInTree(cwd, isPythonTestFile, 10, nestedProjects) !== undefined;
  const projectManagedPytest = index.has('uv.lock') || index.has('poetry.lock');
  if (
    pytestConfigured(index) ||
    (hasPythonTests && (projectManagedPytest || isAvailable('pytest')))
  ) {
    const { command, runner } = pythonInvocation(index, 'pytest');
    return entry('python', cwd, command, runner, isAvailable(runner));
  }
  return hasPythonTests ? unittestEntry(index, cwd, isAvailable) : undefined;
}

function resolvePython(
  root: string,
  index: ManifestIndex,
  kind: PlanKind,
  isAvailable: ToolProbe,
  nestedProjects: ReadonlySet<string> = new Set(),
): PlanEntry | undefined {
  if (!PYTHON_PLAN_KINDS.has(kind)) return undefined;
  // typecheck/bdd detect Python via their OWN config markers (mypy/pyright/behave
  // configs are Python-only), so they don't require a packaging manifest — a repo
  // carrying just `mypy.ini` or `behave.ini` still gets its lane, run in the dir the
  // config lives in. The test lane keeps the manifest gate so a non-Python directory
  // never yields a phantom pytest lane.
  if (kind === 'typecheck') {
    const cwd = firstDirectory(root, index, [
      ...MYPY_MARKER_FILES,
      ...PYRIGHT_MARKER_FILES,
      'pyproject.toml',
      'setup.cfg',
    ]);
    return resolvePythonTypecheck(index, cwd, isAvailable);
  }
  if (kind === 'bdd') {
    const cwd = firstDirectory(root, index, [
      ...BEHAVE_MARKER_FILES,
      'pyproject.toml',
      'setup.cfg',
    ]);
    return resolvePythonBdd(index, cwd, isAvailable);
  }
  if (PYTHON_MANIFESTS.every(manifest => !index.has(manifest))) return undefined;
  if (kind === 'deps') {
    const cwd = firstDirectory(root, index, PYTHON_MANIFESTS);
    // `uv audit` is uv's native dependency audit. Other Python packaging
    // layouts use pip-audit, which is maintained by PyPA. Select from project
    // evidence rather than tool availability so a missing scanner stays a
    // visible skip in the rendered plan instead of a false-green no-op.
    if (index.has('uv.lock')) return entry('python', cwd, 'uv audit', 'uv', isAvailable('uv'));
    if (index.has('requirements.txt')) {
      const invocation = pythonInvocation(index, 'pip-audit', '-r requirements.txt');
      return entry(
        'python',
        cwd,
        invocation.command,
        invocation.runner,
        isAvailable(invocation.runner),
      );
    }
    if (index.has('pyproject.toml')) {
      const invocation = pythonInvocation(index, 'pip-audit', '.');
      return entry(
        'python',
        cwd,
        invocation.command,
        invocation.runner,
        isAvailable(invocation.runner),
      );
    }
    // Legacy setup.py/setup.cfg/tox projects have no project-file input that
    // pip-audit understands. Auditing the active environment is the supported
    // fallback and remains visible if the scanner is unavailable.
    return entry('python', cwd, 'pip-audit', 'pip-audit', isAvailable('pip-audit'));
  }
  return resolvePythonTest(
    index,
    firstDirectory(root, index, PYTHON_MANIFESTS),
    isAvailable,
    nestedProjects,
  );
}

function resolveGo(
  root: string,
  index: ManifestIndex,
  kind: PlanKind,
  isAvailable: ToolProbe,
): PlanEntry | undefined {
  // Go skips typecheck/bdd: the compiler is the type checker and
  // godog runs as `go test` subtests.
  if (!GO_PLAN_KINDS.has(kind)) return undefined;
  if (!index.has('go.mod')) return undefined;
  if (kind === 'deps') {
    const cwd = existsSync(nodePath.join(root, 'go.work')) ? root : (index.get('go.mod') ?? root);
    // Pin the scanner so this gate is reproducible and does not unexpectedly
    // inherit a new govulncheck release through `@latest`.
    return entry(
      'go',
      cwd,
      'go run golang.org/x/vuln/cmd/govulncheck@v1.6.0 ./...',
      'govulncheck',
      isAvailable('go'),
    );
  }
  const verb = kind === 'build' ? 'build' : 'test';
  // A root go.work tests every workspace module — run the expansion from root.
  // Otherwise run `./...` in the module's own directory (supports nested modules).
  if (existsSync(nodePath.join(root, 'go.work'))) {
    const command = `go ${verb} $(go list -f '{{.Dir}}/...' -m | xargs)`;
    return entry('go', root, command, 'go', isAvailable('go'));
  }
  const cwd = index.get('go.mod') ?? root;
  return entry('go', cwd, `go ${verb} ./...`, 'go', isAvailable('go'));
}

function resolveRust(
  root: string,
  index: ManifestIndex,
  kind: PlanKind,
  isAvailable: ToolProbe,
): PlanEntry | undefined {
  // bdd folds into the native Rust lane: cucumber-rs runs under `cargo test` (a
  // harness=false test target), so no separate lane. (typecheck IS handled below —
  // clippy is the strict CI-lint gate, #436 — and deps runs cargo-deny.)
  if (!RUST_PLAN_KINDS.has(kind)) return undefined;
  if (!index.has('Cargo.toml')) return undefined;
  const cwd = index.get('Cargo.toml') ?? root;
  if (kind === 'deps')
    // Supply-chain gate: `cargo deny check advisories` scans the RustSec DB (the
    // cargo-audit replacement) — the universal, ~zero-false-positive security
    // signal. Scoped to advisories on purpose: this runs at a BLOCKING done-gate
    // over the whole dep tree, so licenses/sources (policy checks that false-red
    // on missing license metadata or intentional git deps) stay configured in
    // deny.toml but opt-in, not a default that blocks unrelated changes.
    // Visible-but-unavailable when cargo-deny is absent (surfaces the install).
    return entry(
      'rust',
      cwd,
      'cargo deny check advisories',
      'cargo-deny',
      isAvailable('cargo-deny'),
    );
  if (kind === 'typecheck')
    // The typecheck kind is the strict CI-lint signal a green targeted-test run
    // can hide (#436). Clippy is a rustc driver — it wraps `cargo check`, so this
    // subsumes a plain compile check and adds lint enforcement. `--all-targets
    // --all-features` reaches test/bench targets and feature-gated code the
    // per-file `clippy -p <pkg> --fix` hook cannot see; `-D warnings` makes it a
    // gate. Reads the project's own Cargo.toml `[lints]` + clippy.toml.
    return entry(
      'rust',
      cwd,
      'cargo clippy --workspace --all-targets --all-features -- -D warnings',
      'clippy',
      isAvailable('cargo-clippy'),
    );
  if (kind === 'build')
    return entry('rust', cwd, 'cargo build --workspace', 'cargo', isAvailable('cargo'));
  if (isAvailable('cargo-nextest'))
    // nextest doesn't run doctests — append `cargo test --doc` so they aren't silently skipped.
    return entry(
      'rust',
      cwd,
      'cargo nextest run --workspace && cargo test --doc',
      'nextest',
      isAvailable('cargo'),
    );
  return entry('rust', cwd, 'cargo test --workspace', 'cargo', isAvailable('cargo'));
}

function resolveSql(
  root: string,
  index: ManifestIndex,
  kind: PlanKind,
  isAvailable: ToolProbe,
): PlanEntry | undefined {
  if (!SQL_PLAN_KINDS.has(kind)) return undefined;
  if (SQL_PROJECT_MARKERS.every(marker => !index.has(marker))) return undefined;
  if (kind === 'build' && index.has('dbt_project.yml')) {
    return entry('sql', root, 'dbt build', 'dbt', isAvailable('dbt'));
  }
  if (kind === 'test' || kind === 'verify') {
    if (index.has('.sqlfluff')) {
      return entry('sql', root, 'sqlfluff lint .', 'sqlfluff', isAvailable('sqlfluff'));
    }
    if (index.has('dbt_project.yml')) {
      const command = kind === 'verify' ? 'dbt build' : 'dbt test';
      return entry('sql', root, command, 'dbt', isAvailable('dbt'));
    }
    return entry('sql', root, 'sqlc compile', 'sqlc', isAvailable('sqlc'));
  }
  return undefined;
}

/**
 * Resolve the test (or build) plan for every detected project in a repo.
 * Languages whose toolchain is missing are still listed (`available:false`).
 */
export function resolveTestPlan(root: string, options: ResolveOptions = {}): PlanEntry[] {
  const kind = options.kind ?? 'test';
  const isAvailable = options.isToolAvailable ?? defaultIsToolAvailable;
  const installedPacks = readInstalledPacks(root);
  const declaredJavascriptPatterns = getWorkspacePatterns(root);
  const isDeclaredJavascriptWorkspace = (directory: string): boolean =>
    directory !== root &&
    declaredJavascriptPatterns.some(
      pattern =>
        !pattern.startsWith('!') &&
        matchesWorkspacePattern(nodePath.relative(root, directory), pattern),
    );
  const javascript = javascriptProjectDirectories(root)
    .filter(
      directory =>
        directory === root ||
        (kind === 'deps'
          ? !isDeclaredJavascriptWorkspace(directory)
          : !rootScriptDelegatesToWorkspace(root, directory, kind)),
    )
    .map(directory =>
      resolveJs(
        directory,
        kind,
        isAvailable,
        isDeclaredJavascriptWorkspace(directory) ? root : directory,
      ),
    );
  const pythonDirectories = directoriesWithAnyManifest(root, pythonProjectMarkers(kind));
  const python = pythonDirectories.map(directory =>
    resolvePython(
      directory,
      pythonProjectIndex(directory, root),
      kind,
      isAvailable,
      new Set(
        pythonDirectories.filter(candidate => {
          const relative = nodePath.relative(directory, candidate);
          return candidate !== directory && !relative.startsWith(`..${nodePath.sep}`);
        }),
      ),
    ),
  );
  const hasGoWorkspace = existsSync(nodePath.join(root, 'go.work'));
  const go = hasGoWorkspace
    ? [resolveGo(root, indexFilesInTree(root, TREE_MANIFESTS), kind, isAvailable)]
    : findAllInTree(root, 'go.mod').map(directory =>
        resolveGo(directory, directManifestIndex(directory), kind, isAvailable),
      );
  const cargoDirectories = findAllInTree(root, 'Cargo.toml');
  const cargoWorkspaceDirectories = cargoDirectories.filter(directory => {
    try {
      return readFileSync(nodePath.join(directory, 'Cargo.toml'), 'utf8')
        .split(/\r?\n/u)
        .some(line => line.split('#', 1)[0]?.trim() === '[workspace]');
    } catch {
      return false;
    }
  });
  const rustDirectories = cargoDirectories.filter(directory =>
    cargoWorkspaceDirectories.every(
      workspace => workspace === directory || !cargoWorkspaceOwns(workspace, directory),
    ),
  );
  const rust = rustDirectories.map(directory =>
    resolveRust(directory, directManifestIndex(directory), kind, isAvailable),
  );
  const sql = directoriesWithAnyManifest(root, SQL_PROJECT_MARKERS).map(directory =>
    resolveSql(directory, directManifestIndex(directory), kind, isAvailable),
  );
  return [...javascript, ...python, ...go, ...rust, ...sql].filter(
    (planEntry): planEntry is PlanEntry =>
      planEntry !== undefined && isLanguageEnabled(planEntry.language, installedPacks),
  );
}
