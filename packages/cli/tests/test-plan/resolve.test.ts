import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import nodePath from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import {
  type Language,
  type PlanEntry,
  type PlanKind,
  resolveTestPlan,
} from '../../src/test-plan/resolve';

const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const dir of temporaryDirectories) rmSync(dir, { force: true, recursive: true });
  temporaryDirectories.length = 0;
});

/** Build a temp repo from a map of relative path → file contents. */
function makeRepo(files: Record<string, string>): string {
  const root = mkdtempSync(nodePath.join(tmpdir(), 'safeword-test-plan-'));
  temporaryDirectories.push(root);
  for (const [relativePath, content] of Object.entries(files)) {
    const abs = nodePath.join(root, relativePath);
    mkdirSync(nodePath.dirname(abs), { recursive: true });
    writeFileSync(abs, content);
  }
  return root;
}

const allTools = (): boolean => true;
const onlyTools =
  (...names: string[]) =>
  (tool: string): boolean =>
    names.includes(tool);

function entryFor(plan: PlanEntry[], language: Language): PlanEntry | undefined {
  return plan.find(planEntry => planEntry.language === language);
}
function languages(plan: PlanEntry[]): Language[] {
  return plan.map(planEntry => planEntry.language);
}

describe('resolveTestPlan — every detected language appears (no first-match)', () => {
  it('a JS+Python repo yields exactly a javascript and a python entry', () => {
    const root = makeRepo({
      'package.json': JSON.stringify({ scripts: { test: 'vitest' } }),
      'pyproject.toml': '[project]\nname = "x"\n',
      'tests/test_example.py': 'def test_example():\n    assert True\n',
    });
    const plan = resolveTestPlan(root, { isToolAvailable: allTools });
    expect(languages(plan).toSorted((a, b) => a.localeCompare(b))).toEqual([
      'javascript',
      'python',
    ]);
    expect(plan).toHaveLength(2);
  });

  it('a Go+Rust repo yields both a go and a rust entry', () => {
    const root = makeRepo({ 'go.mod': 'module x\n', 'Cargo.toml': '[package]\nname="x"\n' });
    const plan = resolveTestPlan(root, { isToolAvailable: allTools });
    expect(entryFor(plan, 'go')).toBeDefined();
    expect(entryFor(plan, 'rust')).toBeDefined();
  });

  it('a package.json with an empty scripts object contributes no javascript entry', () => {
    const root = makeRepo({
      'go.mod': 'module x\n',
      'package.json': JSON.stringify({ scripts: {} }),
    });
    const plan = resolveTestPlan(root, { isToolAvailable: allTools });
    expect(entryFor(plan, 'go')).toBeDefined();
    expect(entryFor(plan, 'javascript')).toBeUndefined();
  });

  it('a malformed manifest is skipped without dropping other languages', () => {
    const root = makeRepo({ 'go.mod': 'module x\n', 'package.json': '{ this is not json' });
    const plan = resolveTestPlan(root, { isToolAvailable: allTools });
    expect(entryFor(plan, 'go')).toBeDefined();
    expect(entryFor(plan, 'javascript')).toBeUndefined();
  });

  it('a repo with no recognized manifest yields an empty plan', () => {
    const root = makeRepo({ 'README.md': '# hi\n' });
    expect(resolveTestPlan(root, { isToolAvailable: allTools })).toEqual([]);
  });

  it('honors installed packs when experiment manifests exist under the repo', () => {
    const root = makeRepo({
      '.safeword/config.json': JSON.stringify({ installedPacks: ['typescript'] }),
      'package.json': JSON.stringify({ scripts: { test: 'vitest' } }),
      'experiments/gepa/requirements.txt': 'gepa==0.1.1\n',
      'experiments/gepa/tests/test_gepa.py': 'def test_gepa(): pass\n',
    });

    const plan = resolveTestPlan(root, { kind: 'verify', isToolAvailable: allTools });

    expect(languages(plan)).toEqual(['javascript']);
  });
});

describe('resolveTestPlan — the command reflects the detected runner', () => {
  it('python with a tox.ini runs tox', () => {
    const root = makeRepo({ 'pyproject.toml': '[project]\n', 'tox.ini': '[tox]\n' });
    const plan = resolveTestPlan(root, { isToolAvailable: allTools });
    expect(entryFor(plan, 'python')?.command).toBe('tox');
  });

  it('python with no pytest falls back to unittest', () => {
    const root = makeRepo({
      'pyproject.toml': '[project]\nname="x"\n',
      'tests/test_example.py': 'import unittest\n',
    });
    const plan = resolveTestPlan(root, { isToolAvailable: onlyTools('python') });
    expect(entryFor(plan, 'python')?.command).toBe('python -m unittest discover');
  });

  it('prefers python3 for the unittest fallback when available', () => {
    const root = makeRepo({
      'pyproject.toml': '[project]\nname="x"\n',
      'example_test.py': 'import unittest\n',
    });
    const plan = resolveTestPlan(root, { isToolAvailable: onlyTools('python3') });
    expect(entryFor(plan, 'python')?.command).toBe('python3 -m unittest discover');
  });

  it('does not emit a python lane for manifests without python tests', () => {
    const root = makeRepo({
      'requirements.txt': 'gepa==0.1.1\n',
      'run.py': 'print("experiment")\n',
    });
    const plan = resolveTestPlan(root, { kind: 'verify', isToolAvailable: allTools });
    expect(entryFor(plan, 'python')).toBeUndefined();
  });

  it('ignores python test files inside excluded dirs (node_modules)', () => {
    const root = makeRepo({
      'requirements.txt': 'gepa==0.1.1\n',
      'node_modules/pkg/test_vendored.py': 'def test_x():\n    assert True\n',
    });
    const plan = resolveTestPlan(root, { kind: 'verify', isToolAvailable: allTools });
    expect(entryFor(plan, 'python')).toBeUndefined();
  });

  it('ignores python test files inside a project uv environment', () => {
    const root = makeRepo({
      'requirements.txt': 'gepa==0.1.1\n',
      '.venv/lib/python3.12/site-packages/pkg/test_vendored.py': 'def test_x():\n    assert True\n',
    });
    const plan = resolveTestPlan(root, { kind: 'verify', isToolAvailable: allTools });
    expect(entryFor(plan, 'python')).toBeUndefined();
  });

  it('detects pytest configured via setup.cfg [tool:pytest]', () => {
    const root = makeRepo({
      'pyproject.toml': '[project]\nname="x"\n',
      'setup.cfg': '[tool:pytest]\naddopts = -q\n',
    });
    const plan = resolveTestPlan(root, { isToolAvailable: onlyTools('python', 'python3') });
    expect(entryFor(plan, 'python')?.command).toBe('pytest');
  });

  it('runs a project-declared unittest suite inside its locked environment', () => {
    const root = makeRepo({
      'pyproject.toml': '[tool.safeword]\ntest-runner = "unittest"\n',
      'uv.lock': '',
      'test_math.py': 'import unittest\n',
    });
    const plan = resolveTestPlan(root, { isToolAvailable: onlyTools('uv', 'pytest') });
    expect(entryFor(plan, 'python')).toMatchObject({
      command: 'uv run --locked python -m unittest discover',
      available: true,
    });
  });

  it('a uv-locked python repo runs pytest through uv', () => {
    const root = makeRepo({
      'pyproject.toml': '[tool.pytest.ini_options]\n',
      'uv.lock': '',
    });
    const plan = resolveTestPlan(root, { isToolAvailable: onlyTools('uv', 'pytest') });
    expect(entryFor(plan, 'python')?.command).toBe('uv run --locked pytest');
  });

  it('keeps pytest-style tests visible when pytest is managed by a uv lock', () => {
    const root = makeRepo({
      'pyproject.toml': '[project]\nname="x"\n',
      'uv.lock': '',
      'tests/test_example.py': 'def test_example():\n    assert True\n',
    });
    const plan = resolveTestPlan(root, { isToolAvailable: onlyTools('uv') });
    expect(entryFor(plan, 'python')).toMatchObject({
      command: 'uv run --locked pytest',
      runner: 'uv',
      available: true,
    });
  });

  it('uses a workspace-root uv lock for nested Python projects', () => {
    const root = makeRepo({
      'pyproject.toml': '[tool.uv.workspace]\nmembers=["apps/*"]\n',
      'uv.lock': '',
      'apps/api/pyproject.toml': '[tool.pytest.ini_options]\n',
    });
    const python = resolveTestPlan(root, { isToolAvailable: onlyTools('uv') }).filter(
      item => item.language === 'python',
    );

    expect(python).toEqual([
      expect.objectContaining({
        cwd: nodePath.join(root, 'apps/api'),
        command: 'uv run --locked pytest',
      }),
    ]);
  });

  it('does not lend a uv workspace lock or nested tests to unrelated Python projects', () => {
    const root = makeRepo({
      'pyproject.toml': '[tool.uv.workspace]\nmembers=["apps/*"]\n',
      'uv.lock': '',
      'apps/api/pyproject.toml': '[project]\nname="api"\n',
      'apps/api/tests/test_api.py': 'def test_api(): pass\n',
      'services/legacy/pyproject.toml': '[project]\nname="legacy"\n',
      'services/legacy/tests/test_legacy.py': 'def test_legacy(): pass\n',
    });

    expect(
      resolveTestPlan(root, { isToolAvailable: allTools })
        .filter(item => item.language === 'python')
        .map(item => [nodePath.relative(root, item.cwd), item.command]),
    ).toEqual([
      ['apps/api', 'uv run --locked pytest'],
      ['services/legacy', 'pytest'],
    ]);
  });

  it('rust uses nextest when it is installed', () => {
    const root = makeRepo({ 'Cargo.toml': '[package]\nname="x"\n' });
    const plan = resolveTestPlan(root, { isToolAvailable: onlyTools('cargo', 'cargo-nextest') });
    expect(entryFor(plan, 'rust')?.command).toBe(
      'cargo nextest run --workspace && cargo test --doc',
    );
  });

  it('rust falls back to cargo test --workspace without nextest', () => {
    const root = makeRepo({ 'Cargo.toml': '[package]\nname="x"\n' });
    const plan = resolveTestPlan(root, { isToolAvailable: onlyTools('cargo') });
    expect(entryFor(plan, 'rust')?.command).toBe('cargo test --workspace');
  });

  it('a go workspace expands its modules in the emitted command', () => {
    const root = makeRepo({ 'go.mod': 'module x\n', 'go.work': 'go 1.22\n' });
    const plan = resolveTestPlan(root, { isToolAvailable: allTools });
    expect(entryFor(plan, 'go')?.command).toBe("go test $(go list -f '{{.Dir}}/...' -m | xargs)");
  });

  it('a pnpm JS repo runs its test script through pnpm', () => {
    const root = makeRepo({
      'package.json': JSON.stringify({ scripts: { test: 'vitest' } }),
      'pnpm-lock.yaml': '',
    });
    const plan = resolveTestPlan(root, { isToolAvailable: allTools });
    expect(entryFor(plan, 'javascript')?.command).toBe('pnpm run test');
  });

  it('an npm-locked JS repo uses npm for test and build plans', () => {
    const root = makeRepo({
      'package.json': JSON.stringify({ scripts: { test: 'vitest run', build: 'tsc' } }),
      'package-lock.json': '{}',
    });

    expect(
      entryFor(resolveTestPlan(root, { isToolAvailable: allTools }), 'javascript')?.command,
    ).toBe('npm run test');
    expect(
      entryFor(resolveTestPlan(root, { kind: 'build', isToolAvailable: allTools }), 'javascript')
        ?.command,
    ).toBe('npm run build');
  });
});

describe('resolveTestPlan — missing toolchains stay visible', () => {
  it.each(['onyl:go', ''])(
    'rejects malformed fake-tool specification %j instead of assuming every tool exists',
    spec => {
      const original = process.env.SAFEWORD_FAKE_TOOLS;
      process.env.SAFEWORD_FAKE_TOOLS = spec;
      try {
        const root = makeRepo({ 'go.mod': 'module x\n' });
        expect(() => resolveTestPlan(root)).toThrow(`Invalid SAFEWORD_FAKE_TOOLS value: ${spec}`);
      } finally {
        if (original === undefined) delete process.env.SAFEWORD_FAKE_TOOLS;
        else process.env.SAFEWORD_FAKE_TOOLS = original;
      }
    },
  );

  it('a go repo with no go binary still appears, marked unavailable', () => {
    const root = makeRepo({ 'go.mod': 'module x\n' });
    const plan = resolveTestPlan(root, { isToolAvailable: onlyTools() });
    const go = entryFor(plan, 'go');
    expect(go).toBeDefined();
    expect(go?.available).toBe(false);
  });
});

describe('resolveTestPlan — nested and vendored manifests', () => {
  it('a manifest in a sub-directory is discovered', () => {
    const root = makeRepo({
      'services/api/pyproject.toml': '[project]\n',
      'services/api/tests/test_example.py': 'def test_example():\n    assert True\n',
    });
    const plan = resolveTestPlan(root, { isToolAvailable: allTools });
    expect(entryFor(plan, 'python')).toBeDefined();
  });

  it('a manifest inside an excluded directory is ignored', () => {
    const root = makeRepo({ 'target/dep/Cargo.toml': '[package]\nname="x"\n' });
    const plan = resolveTestPlan(root, { isToolAvailable: allTools });
    expect(entryFor(plan, 'rust')).toBeUndefined();
  });

  it('runs a nested Go module in its own directory, not the repo root', () => {
    const root = makeRepo({ 'services/api/go.mod': 'module example\n' });
    const plan = resolveTestPlan(root, { isToolAvailable: allTools });
    const go = entryFor(plan, 'go');
    expect(go?.cwd).toBe(nodePath.join(root, 'services/api'));
    expect(go?.command).toBe('go test ./...');
  });

  it('runs a nested Rust crate in its own directory', () => {
    const root = makeRepo({ 'crates/core/Cargo.toml': '[package]\nname="x"\n' });
    const plan = resolveTestPlan(root, { isToolAvailable: onlyTools('cargo') });
    expect(entryFor(plan, 'rust')?.cwd).toBe(nodePath.join(root, 'crates/core'));
  });

  it('keeps cwd at the repo root for a root-level manifest', () => {
    const root = makeRepo({ 'go.mod': 'module x\n' });
    const plan = resolveTestPlan(root, { isToolAvailable: allTools });
    expect(entryFor(plan, 'go')?.cwd).toBe(root);
  });

  it('emits one verification entry for each project of the same language', () => {
    const root = makeRepo({
      'apps/api/pyproject.toml': '[tool.pytest.ini_options]\n',
      'apps/worker/requirements.txt': 'pytest\n',
      'apps/worker/tests/test_worker.py': 'def test_worker():\n    assert True\n',
      'services/alpha/go.mod': 'module alpha\n',
      'services/beta/go.mod': 'module beta\n',
    });

    const plan = resolveTestPlan(root, { kind: 'verify', isToolAvailable: allTools });

    expect(plan.filter(item => item.language === 'python').map(item => item.cwd)).toEqual([
      nodePath.join(root, 'apps/api'),
      nodePath.join(root, 'apps/worker'),
    ]);
    expect(plan.filter(item => item.language === 'go').map(item => item.cwd)).toEqual([
      nodePath.join(root, 'services/alpha'),
      nodePath.join(root, 'services/beta'),
    ]);
  });

  it('uses each standalone JavaScript project manifest and lockfile', () => {
    const root = makeRepo({
      'apps/api/package.json': JSON.stringify({ scripts: { test: 'vitest' } }),
      'apps/api/pnpm-lock.yaml': '',
      'packages/web/package.json': JSON.stringify({ scripts: { test: 'jest' } }),
      'packages/web/yarn.lock': '',
    });

    const javascript = resolveTestPlan(root, { isToolAvailable: allTools }).filter(
      item => item.language === 'javascript',
    );

    expect(javascript.map(item => item.command)).toEqual(['pnpm run test', 'yarn run test']);
  });

  it.each([
    ['verify', 'test', 'vitest'],
    ['bdd', 'test:bdd', 'cucumber-js'],
  ] as const)(
    'does not duplicate a workspace %s lane already delegated by the root script',
    (kind, scriptName, command) => {
      const root = makeRepo({
        'package.json': JSON.stringify({
          private: true,
          workspaces: ['packages/*'],
          scripts: { [scriptName]: `bun run --cwd packages/cli ${scriptName}` },
        }),
        'bun.lock': '',
        'packages/cli/package.json': JSON.stringify({ scripts: { [scriptName]: command } }),
      });

      const javascript = resolveTestPlan(root, { kind, isToolAvailable: allTools }).filter(
        item => item.language === 'javascript',
      );

      expect(javascript).toEqual([
        expect.objectContaining({ cwd: root, command: `bun run ${scriptName}` }),
      ]);
    },
  );

  it('retains workspace lanes that the selected root script does not delegate', () => {
    const root = makeRepo({
      'package.json': JSON.stringify({
        private: true,
        workspaces: ['packages/*'],
        scripts: { test: 'bun run --cwd packages/api test' },
      }),
      'bun.lock': '',
      'packages/api/package.json': JSON.stringify({ scripts: { test: 'vitest' } }),
      'packages/web/package.json': JSON.stringify({ scripts: { test: 'vitest' } }),
    });

    expect(
      resolveTestPlan(root, { kind: 'verify', isToolAvailable: allTools })
        .filter(item => item.language === 'javascript')
        .map(item => nodePath.relative(root, item.cwd)),
    ).toEqual(['', 'packages/web']);
  });

  it('does not infer delegation across a shell-command boundary', () => {
    const root = makeRepo({
      'package.json': JSON.stringify({
        private: true,
        workspaces: ['packages/*'],
        scripts: { test: 'bun run --cwd packages/api && test' },
      }),
      'bun.lock': '',
      'packages/api/package.json': JSON.stringify({ scripts: { test: 'vitest' } }),
    });

    expect(
      resolveTestPlan(root, { kind: 'verify', isToolAvailable: allTools })
        .filter(item => item.language === 'javascript')
        .map(item => nodePath.relative(root, item.cwd)),
    ).toEqual(['', 'packages/api']);
  });

  it('does not infer delegation from command text passed as an argument', () => {
    const root = makeRepo({
      'package.json': JSON.stringify({
        private: true,
        workspaces: ['packages/*'],
        scripts: { test: 'echo bun run --cwd packages/api test' },
      }),
      'bun.lock': '',
      'packages/api/package.json': JSON.stringify({ scripts: { test: 'vitest' } }),
    });

    expect(
      resolveTestPlan(root, { kind: 'verify', isToolAvailable: allTools })
        .filter(item => item.language === 'javascript')
        .map(item => nodePath.relative(root, item.cwd)),
    ).toEqual(['', 'packages/api']);
  });

  it('retains a workspace lane behind a shell condition', () => {
    const root = makeRepo({
      'package.json': JSON.stringify({
        private: true,
        workspaces: ['packages/*'],
        scripts: { test: '[ -n "$CI" ] && bun run --cwd packages/api test' },
      }),
      'packages/api/package.json': JSON.stringify({ scripts: { test: 'vitest run' } }),
    });

    expect(
      resolveTestPlan(root, { kind: 'test', isToolAvailable: allTools })
        .filter(item => item.language === 'javascript')
        .map(item => nodePath.relative(root, item.cwd)),
    ).toEqual(['', 'packages/api']);
  });

  it('retains a workspace lane behind an OR fallback', () => {
    const root = makeRepo({
      'package.json': JSON.stringify({
        private: true,
        workspaces: ['packages/*'],
        scripts: { test: 'grep -q enabled config || bun run --cwd packages/api test' },
      }),
      'packages/api/package.json': JSON.stringify({ scripts: { test: 'vitest run' } }),
    });

    expect(
      resolveTestPlan(root, { kind: 'test', isToolAvailable: allTools })
        .filter(item => item.language === 'javascript')
        .map(item => nodePath.relative(root, item.cwd)),
    ).toEqual(['', 'packages/api']);
  });

  it('retains a workspace lane behind a command condition', () => {
    const root = makeRepo({
      'package.json': JSON.stringify({
        private: true,
        workspaces: ['packages/*'],
        scripts: { test: 'grep -q enabled config && bun run --cwd packages/api test' },
      }),
      'packages/api/package.json': JSON.stringify({ scripts: { test: 'vitest run' } }),
    });

    expect(
      resolveTestPlan(root, { kind: 'test', isToolAvailable: allTools })
        .filter(item => item.language === 'javascript')
        .map(item => nodePath.relative(root, item.cwd)),
    ).toEqual(['', 'packages/api']);
  });

  it('retains a workspace lane when the selected script names differ', () => {
    const root = makeRepo({
      'package.json': JSON.stringify({
        private: true,
        workspaces: ['packages/*'],
        scripts: { test: 'bun run --cwd packages/api test' },
      }),
      'packages/api/package.json': JSON.stringify({
        scripts: { test: 'vitest run', 'test:done': 'vitest run --changed' },
      }),
    });

    expect(
      resolveTestPlan(root, { kind: 'test', isToolAvailable: allTools })
        .filter(item => item.language === 'javascript')
        .map(item => nodePath.relative(root, item.cwd)),
    ).toEqual(['', 'packages/api']);
  });

  it.each([
    ['a quoted workspace path', 'bun run --cwd "packages/api" test'],
    ['an environment prefix', 'NODE_ENV=test bun run --cwd packages/api test'],
    ['a package-manager launcher', 'corepack pnpm --dir packages/api run test'],
  ])('recognizes workspace delegation through %s', (_case, rootScript) => {
    const root = makeRepo({
      'package.json': JSON.stringify({
        private: true,
        workspaces: ['packages/*'],
        scripts: { test: rootScript },
      }),
      'bun.lock': '',
      'packages/api/package.json': JSON.stringify({ scripts: { test: 'vitest' } }),
    });

    expect(
      resolveTestPlan(root, { kind: 'verify', isToolAvailable: allTools })
        .filter(item => item.language === 'javascript')
        .map(item => nodePath.relative(root, item.cwd)),
    ).toEqual(['']);
  });

  it('does not verify excluded JavaScript workspace members', () => {
    const root = makeRepo({
      'package.json': JSON.stringify({
        private: true,
        workspaces: ['services/*', '!services/example'],
      }),
      'pnpm-lock.yaml': '',
      'services/api/package.json': JSON.stringify({ scripts: { test: 'vitest' } }),
      'services/example/package.json': JSON.stringify({ scripts: { test: 'broken' } }),
    });

    expect(
      resolveTestPlan(root, { isToolAvailable: allTools })
        .filter(item => item.language === 'javascript')
        .map(item => item.cwd),
    ).toEqual([nodePath.join(root, 'services/api')]);
  });

  it('discovers JavaScript members declared with nested workspace globs', () => {
    const root = makeRepo({
      'package.json': JSON.stringify({ private: true, workspaces: ['packages/*/*'] }),
      'yarn.lock': '',
      'packages/web/client/package.json': JSON.stringify({ scripts: { test: 'jest' } }),
    });

    expect(
      resolveTestPlan(root, { isToolAvailable: allTools }).find(
        item => item.language === 'javascript',
      ),
    ).toEqual(
      expect.objectContaining({
        cwd: nodePath.join(root, 'packages/web/client'),
        command: 'yarn run test',
      }),
    );
  });

  it.each([
    ['pnpm-lock.yaml', 'pnpm'],
    ['package-lock.json', 'npm'],
    ['yarn.lock', 'yarn'],
  ] as const)('uses workspace-root %s for JavaScript members', (lockfile, manager) => {
    const root = makeRepo({
      'package.json': JSON.stringify({ private: true, workspaces: ['services/*'] }),
      [lockfile]: '',
      'services/api/package.json': JSON.stringify({ scripts: { test: 'vitest' } }),
    });

    expect(
      resolveTestPlan(root, { isToolAvailable: allTools }).find(
        item => item.language === 'javascript',
      )?.command,
    ).toBe(`${manager} run test`);
  });

  it('runs SQL verification in each detected SQL project', () => {
    const root = makeRepo({
      'apps/warehouse/dbt_project.yml': 'name: warehouse\n',
      'services/reporting/sqlc.yaml': 'version: "2"\n',
    });

    const sql = resolveTestPlan(root, { kind: 'verify', isToolAvailable: allTools }).filter(
      item => item.language === 'sql',
    );

    expect(sql).toEqual([
      expect.objectContaining({
        cwd: nodePath.join(root, 'apps/warehouse'),
        command: 'dbt build',
      }),
      expect.objectContaining({
        cwd: nodePath.join(root, 'services/reporting'),
        command: 'sqlc compile',
      }),
    ]);
  });

  it('runs a nested Rust workspace once from its owning root', () => {
    const root = makeRepo({
      'sub/Cargo.toml': '[workspace]\nmembers=["crates/*"]\n',
      'sub/crates/api/Cargo.toml': '[package]\nname="api"\nversion="0.1.0"\n',
      'sub/crates/core/Cargo.toml': '[package]\nname="core"\nversion="0.1.0"\n',
    });

    expect(
      resolveTestPlan(root, { isToolAvailable: onlyTools('cargo') })
        .filter(item => item.language === 'rust')
        .map(item => item.cwd),
    ).toEqual([nodePath.join(root, 'sub')]);
  });

  it('runs an implicit Cargo path-dependency member from its workspace root', () => {
    const root = makeRepo({
      'Cargo.toml':
        '[package]\nname="root"\nversion="0.1.0"\n[workspace]\n[dependencies]\napi={path="crates/api"}\n',
      'crates/api/Cargo.toml': '[package]\nname="api"\nversion="0.1.0"\n',
    });

    expect(
      resolveTestPlan(root, { isToolAvailable: onlyTools('cargo') })
        .filter(item => item.language === 'rust')
        .map(item => item.cwd),
    ).toEqual([root]);
  });

  it('does not mistake a workspace subtable for a Rust workspace root', () => {
    const root = makeRepo({
      'Cargo.toml': '[package]\nname="root"\nversion="0.1.0"\n',
      'crates/api/Cargo.toml':
        '[package]\nname="api"\nversion="0.1.0"\n[workspace.dependencies]\nserde="1"\n',
    });

    expect(
      resolveTestPlan(root, { isToolAvailable: onlyTools('cargo') })
        .filter(item => item.language === 'rust')
        .map(item => nodePath.relative(root, item.cwd)),
    ).toEqual(['', 'crates/api']);
  });

  it('keeps other language lanes when a Cargo manifest cannot be read', () => {
    const root = makeRepo({
      'package.json': JSON.stringify({ scripts: { test: 'vitest' } }),
    });
    mkdirSync(nodePath.join(root, 'Cargo.toml'));

    const plan = resolveTestPlan(root, { isToolAvailable: allTools });

    expect(entryFor(plan, 'javascript')).toMatchObject({ cwd: root, command: 'npm run test' });
    expect(entryFor(plan, 'rust')).toBeUndefined();
  });
});

describe('resolveTestPlan — verify plan (kind: verify)', () => {
  it('fails safe instead of treating a future plan kind as JavaScript tests', () => {
    const root = makeRepo({
      'package.json': JSON.stringify({ scripts: { test: 'vitest run' } }),
      'pyproject.toml': '[tool.pytest.ini_options]\n',
      'go.mod': 'module x\n',
      'Cargo.toml': '[package]\nname="x"\n',
      '.sqlfluff': '[sqlfluff]\ndialect = ansi\n',
    });
    const plan = resolveTestPlan(root, {
      kind: 'future-kind' as PlanKind,
      isToolAvailable: allTools,
    });
    expect(plan).toEqual([]);
  });

  it('prefers test:ci over test and test:done', () => {
    const root = makeRepo({
      'package.json': JSON.stringify({
        scripts: { 'test:ci': 'vitest run', test: 'vitest', 'test:done': 'vitest run hooks/' },
      }),
    });
    const plan = resolveTestPlan(root, { kind: 'verify', isToolAvailable: allTools });
    expect(entryFor(plan, 'javascript')?.command).toContain('test:ci');
  });

  it('falls back to test when test:ci absent', () => {
    const root = makeRepo({
      'package.json': JSON.stringify({
        scripts: { test: 'vitest run', 'test:done': 'vitest run hooks/' },
      }),
    });
    const plan = resolveTestPlan(root, { kind: 'verify', isToolAvailable: allTools });
    expect(entryFor(plan, 'javascript')?.command).toContain('run test');
  });

  it('falls back to test:done when test and test:ci both absent', () => {
    const root = makeRepo({
      'package.json': JSON.stringify({ scripts: { 'test:done': 'vitest run hooks/' } }),
    });
    const plan = resolveTestPlan(root, { kind: 'verify', isToolAvailable: allTools });
    expect(entryFor(plan, 'javascript')?.command).toContain('test:done');
  });

  it('does not pick test:done over test (unlike kind: test)', () => {
    const scripts = { test: 'vitest run', 'test:done': 'vitest run hooks/' };
    const root = makeRepo({ 'package.json': JSON.stringify({ scripts }) });
    const verifyPlan = resolveTestPlan(root, { kind: 'verify', isToolAvailable: allTools });
    const testPlan = resolveTestPlan(root, { isToolAvailable: allTools });
    expect(entryFor(verifyPlan, 'javascript')?.command).toContain('run test');
    expect(entryFor(testPlan, 'javascript')?.command).toContain('test:done');
  });

  it('emits the Python test lane for kind: verify (typecheck/bdd branches do not shadow it)', () => {
    const root = makeRepo({
      'pyproject.toml': '[tool.pytest.ini_options]\n',
    });
    const plan = resolveTestPlan(root, { kind: 'verify', isToolAvailable: allTools });
    expect(entryFor(plan, 'python')?.command).toBe('pytest');
  });
});

describe('resolveTestPlan — build plan', () => {
  it('emits per-language build commands', () => {
    const root = makeRepo({
      'go.mod': 'module x\n',
      'Cargo.toml': '[package]\nname="x"\n',
      'package.json': JSON.stringify({ scripts: { build: 'tsup' } }),
    });
    const plan = resolveTestPlan(root, { kind: 'build', isToolAvailable: allTools });
    expect(entryFor(plan, 'go')?.command).toBe('go build ./...');
    expect(entryFor(plan, 'rust')?.command).toBe('cargo build --workspace');
    expect(entryFor(plan, 'python')).toBeUndefined();
  });

  it('omits a JS entry when there is no build script', () => {
    const root = makeRepo({
      'go.mod': 'module x\n',
      'package.json': JSON.stringify({ scripts: { test: 'vitest' } }),
    });
    const plan = resolveTestPlan(root, { kind: 'build', isToolAvailable: allTools });
    expect(entryFor(plan, 'go')).toBeDefined();
    expect(entryFor(plan, 'javascript')).toBeUndefined();
  });
});

describe('resolveTestPlan — typecheck plan (kind: typecheck, #436)', () => {
  it('emits the package-manager typecheck script when one exists', () => {
    const root = makeRepo({
      'package.json': JSON.stringify({ scripts: { test: 'vitest', typecheck: 'tsc --noEmit' } }),
    });
    const plan = resolveTestPlan(root, { kind: 'typecheck', isToolAvailable: allTools });
    expect(entryFor(plan, 'javascript')?.command).toBe('npm run typecheck');
  });

  it('omits a JS entry when there is no typecheck script', () => {
    const root = makeRepo({
      'package.json': JSON.stringify({ scripts: { test: 'vitest' } }),
    });
    const plan = resolveTestPlan(root, { kind: 'typecheck', isToolAvailable: allTools });
    expect(entryFor(plan, 'javascript')).toBeUndefined();
  });

  it('never emits a Go typecheck entry — the compiler is the type checker', () => {
    const root = makeRepo({
      'go.mod': 'module x\n',
      'package.json': JSON.stringify({ scripts: { typecheck: 'tsc --noEmit' } }),
    });
    const plan = resolveTestPlan(root, { kind: 'typecheck', isToolAvailable: allTools });
    expect(languages(plan)).toEqual(['javascript']);
  });

  it('emits the strict workspace clippy gate for Rust', () => {
    const root = makeRepo({ 'Cargo.toml': '[package]\nname="x"\n' });
    const plan = resolveTestPlan(root, { kind: 'typecheck', isToolAvailable: allTools });
    expect(entryFor(plan, 'rust')?.command).toBe(
      'cargo clippy --workspace --all-targets --all-features -- -D warnings',
    );
    expect(entryFor(plan, 'rust')?.runner).toBe('clippy');
  });

  it('keeps the Rust clippy entry visible but unavailable when clippy is missing', () => {
    const root = makeRepo({ 'Cargo.toml': '[package]\nname="x"\n' });
    // cargo present, clippy component absent — the entry must stay listed so the
    // gate surfaces "run `rustup component add clippy`" rather than silently pass.
    const plan = resolveTestPlan(root, { kind: 'typecheck', isToolAvailable: onlyTools('cargo') });
    expect(entryFor(plan, 'rust')?.available).toBe(false);
  });
});

describe('resolveTestPlan — deps plan (kind: deps, supply-chain gate)', () => {
  it('audits a declared JavaScript workspace lockfile once from its root', () => {
    const root = makeRepo({
      'package.json': JSON.stringify({ private: true, workspaces: ['packages/*'] }),
      'bun.lock': '',
      'packages/cli/package.json': JSON.stringify({ scripts: {} }),
      'packages/web/package.json': JSON.stringify({ scripts: {} }),
    });

    expect(
      resolveTestPlan(root, { kind: 'deps', isToolAvailable: allTools })
        .filter(item => item.language === 'javascript')
        .map(item => nodePath.relative(root, item.cwd)),
    ).toEqual(['']);
  });

  it('emits the cargo-deny supply-chain check for Rust', () => {
    const root = makeRepo({ 'Cargo.toml': '[package]\nname="x"\n' });
    const plan = resolveTestPlan(root, { kind: 'deps', isToolAvailable: allTools });
    // Scoped to advisories — the zero-false-positive security check — not full
    // `cargo deny check`, whose license/source policy false-reds a blocking gate.
    expect(entryFor(plan, 'rust')?.command).toBe('cargo deny check advisories');
    expect(entryFor(plan, 'rust')?.runner).toBe('cargo-deny');
  });

  it('emits ecosystem-native supply-chain checks for every detected language', () => {
    const root = makeRepo({
      'pyproject.toml': '[project]\nname="x"\n',
      'go.mod': 'module x\n',
      'Cargo.toml': '[package]\nname="x"\n',
      'package.json': JSON.stringify({ scripts: { test: 'vitest' } }),
      'bun.lock': '',
    });
    const plan = resolveTestPlan(root, { kind: 'deps', isToolAvailable: allTools });
    expect(languages(plan)).toEqual(['javascript', 'python', 'go', 'rust']);
    expect(entryFor(plan, 'javascript')?.command).toBe('bun audit');
    expect(entryFor(plan, 'python')?.command).toBe('pip-audit .');
    expect(entryFor(plan, 'go')?.command).toBe(
      'go run golang.org/x/vuln/cmd/govulncheck@v1.6.0 ./...',
    );
  });

  it('uses uv audit for uv-locked Python projects', () => {
    const root = makeRepo({
      'pyproject.toml': '[project]\nname="x"\n',
      'uv.lock': 'version = 1\n',
    });
    const plan = resolveTestPlan(root, { kind: 'deps', isToolAvailable: allTools });
    expect(entryFor(plan, 'python')?.command).toBe('uv audit');
    expect(entryFor(plan, 'python')?.runner).toBe('uv');
  });

  it('audits requirements files directly instead of the active environment', () => {
    const root = makeRepo({ 'requirements.txt': 'requests==2.32.0\n' });
    const plan = resolveTestPlan(root, { kind: 'deps', isToolAvailable: allTools });
    expect(entryFor(plan, 'python')?.command).toBe('pip-audit -r requirements.txt');
  });

  it('runs pip-audit through Poetry for poetry-locked projects', () => {
    const root = makeRepo({
      'pyproject.toml': '[tool.poetry]\nname="x"\nversion="0.1.0"\n',
      'poetry.lock': '',
    });
    const plan = resolveTestPlan(root, { kind: 'deps', isToolAvailable: onlyTools('poetry') });
    expect(entryFor(plan, 'python')).toMatchObject({
      command: 'poetry run pip-audit .',
      runner: 'poetry',
      available: true,
    });
  });

  it('uses the Yarn Classic audit command for a v1 lockfile', () => {
    const root = makeRepo({
      'package.json': JSON.stringify({ scripts: { test: 'vitest' } }),
      'yarn.lock': '# yarn lockfile v1\n',
    });
    const plan = resolveTestPlan(root, { kind: 'deps', isToolAvailable: allTools });
    expect(entryFor(plan, 'javascript')?.command).toBe('yarn audit');
  });

  it('uses the modern Yarn audit command for a Berry lockfile', () => {
    const root = makeRepo({
      'package.json': JSON.stringify({ scripts: { test: 'vitest' } }),
      'yarn.lock': '__metadata:\n  version: 8\n',
    });
    const plan = resolveTestPlan(root, { kind: 'deps', isToolAvailable: allTools });
    expect(entryFor(plan, 'javascript')?.command).toBe('yarn npm audit');
  });

  it('does not invent a dependency-audit lane for SQL projects', () => {
    const root = makeRepo({ 'dbt_project.yml': 'name: warehouse\n' });
    const plan = resolveTestPlan(root, { kind: 'deps', isToolAvailable: allTools });
    expect(entryFor(plan, 'sql')).toBeUndefined();
  });

  it('keeps each missing supply-chain scanner visible', () => {
    const root = makeRepo({
      'package.json': JSON.stringify({ scripts: {} }),
      'pyproject.toml': '[project]\nname="x"\n',
      'go.mod': 'module x\n',
    });
    const plan = resolveTestPlan(root, { kind: 'deps', isToolAvailable: () => false });
    expect(plan.map(({ language, available }) => [language, available])).toEqual([
      ['javascript', false],
      ['python', false],
      ['go', false],
    ]);
  });

  it('keeps the Rust entry visible but unavailable when cargo-deny is missing', () => {
    const root = makeRepo({ 'Cargo.toml': '[package]\nname="x"\n' });
    const plan = resolveTestPlan(root, { kind: 'deps', isToolAvailable: onlyTools('cargo') });
    expect(entryFor(plan, 'rust')?.available).toBe(false);
  });
});

describe('resolveTestPlan — typecheck plan — Python mypy/pyright (kind: typecheck)', () => {
  it('omits a Python entry when no mypy/pyright is configured (opt-in only)', () => {
    const root = makeRepo({ 'pyproject.toml': '[project]\nname="x"\n' });
    const plan = resolveTestPlan(root, { kind: 'typecheck', isToolAvailable: allTools });
    expect(entryFor(plan, 'python')).toBeUndefined();
  });

  it('emits `mypy .` for a Python project configured with [tool.mypy]', () => {
    const root = makeRepo({
      'pyproject.toml': '[project]\nname="x"\n[tool.mypy]\nstrict = true\n',
    });
    const plan = resolveTestPlan(root, { kind: 'typecheck', isToolAvailable: allTools });
    expect(entryFor(plan, 'python')?.command).toBe('mypy .');
  });

  it('emits `pyright` for a Python project configured with pyrightconfig.json', () => {
    const root = makeRepo({
      'pyproject.toml': '[project]\nname="x"\n',
      'pyrightconfig.json': '{}',
    });
    const plan = resolveTestPlan(root, { kind: 'typecheck', isToolAvailable: allTools });
    expect(entryFor(plan, 'python')?.command).toBe('pyright');
  });

  it('prefers mypy over pyright when both are configured', () => {
    const root = makeRepo({
      'pyproject.toml': '[project]\nname="x"\n[tool.mypy]\n[tool.pyright]\n',
    });
    const plan = resolveTestPlan(root, { kind: 'typecheck', isToolAvailable: allTools });
    expect(entryFor(plan, 'python')?.command).toBe('mypy .');
  });

  it('runs mypy through uv when the project is uv-locked', () => {
    const root = makeRepo({
      'pyproject.toml': '[tool.mypy]\n',
      'uv.lock': '',
    });
    const plan = resolveTestPlan(root, { kind: 'typecheck', isToolAvailable: onlyTools('uv') });
    expect(entryFor(plan, 'python')?.command).toBe('uv run --locked mypy .');
  });

  it('keeps the uv invocation visible but unavailable when uv is missing', () => {
    const root = makeRepo({
      'pyproject.toml': '[tool.mypy]\n',
      'uv.lock': '',
    });
    const plan = resolveTestPlan(root, {
      kind: 'typecheck',
      isToolAvailable: onlyTools('mypy'),
    });

    expect(entryFor(plan, 'python')).toMatchObject({
      command: 'uv run --locked mypy .',
      runner: 'uv',
      available: false,
    });
  });

  // Each remaining config marker is its own branch in mypyConfigured/pyrightConfigured.
  it.each([
    ['.mypy.ini file', { '.mypy.ini': '[mypy]\n' }, 'mypy .'],
    ['setup.cfg [mypy]', { 'setup.cfg': '[mypy]\nstrict = true\n' }, 'mypy .'],
    [
      'pyproject [tool.pyright]',
      { 'pyproject.toml': '[project]\nname="x"\n[tool.pyright]\n' },
      'pyright',
    ],
  ])('detects %s', (_label, files, command) => {
    const plan = resolveTestPlan(makeRepo(files), { kind: 'typecheck', isToolAvailable: allTools });
    expect(entryFor(plan, 'python')?.command).toBe(command);
  });
});

describe('resolveTestPlan — bdd (acceptance) plan (kind: bdd)', () => {
  it('emits the JS test:bdd script when one exists', () => {
    const root = makeRepo({
      'package.json': JSON.stringify({ scripts: { test: 'vitest', 'test:bdd': 'cucumber-js' } }),
    });
    const plan = resolveTestPlan(root, { kind: 'bdd', isToolAvailable: allTools });
    expect(entryFor(plan, 'javascript')?.command).toBe('npm run test:bdd');
  });

  it('omits a JS entry when there is no test:bdd script', () => {
    const root = makeRepo({
      'package.json': JSON.stringify({ scripts: { test: 'vitest' } }),
    });
    const plan = resolveTestPlan(root, { kind: 'bdd', isToolAvailable: allTools });
    expect(entryFor(plan, 'javascript')).toBeUndefined();
  });

  it('emits `behave` for a Python project configured with behave.ini', () => {
    const root = makeRepo({
      'pyproject.toml': '[project]\nname="x"\n',
      'behave.ini': '[behave]\n',
    });
    const plan = resolveTestPlan(root, { kind: 'bdd', isToolAvailable: allTools });
    expect(entryFor(plan, 'python')?.command).toBe('behave');
  });

  it('emits `behave` via [tool.behave] in pyproject.toml', () => {
    const root = makeRepo({ 'pyproject.toml': '[project]\nname="x"\n[tool.behave]\n' });
    const plan = resolveTestPlan(root, { kind: 'bdd', isToolAvailable: allTools });
    expect(entryFor(plan, 'python')?.command).toBe('behave');
  });

  it('does NOT emit a Python bdd entry for a pytest-bdd project (no behave config)', () => {
    // pytest-bdd scenarios are collected by pytest and already run in the test lane;
    // a bdd entry here would double-run them.
    const root = makeRepo({
      'pyproject.toml': '[project]\nname="x"\n[tool.pytest.ini_options]\n',
      'tests/test_login.py': 'from pytest_bdd import scenario\n',
    });
    const plan = resolveTestPlan(root, { kind: 'bdd', isToolAvailable: allTools });
    expect(entryFor(plan, 'python')).toBeUndefined();
  });

  it('runs behave through poetry when the project is poetry-locked', () => {
    const root = makeRepo({
      'pyproject.toml': '[tool.behave]\n',
      'poetry.lock': '',
    });
    const plan = resolveTestPlan(root, { kind: 'bdd', isToolAvailable: onlyTools('poetry') });
    expect(entryFor(plan, 'python')?.command).toBe('poetry run behave');
  });

  it('never emits Go or Rust entries — godog/cucumber-rs run under the native test lane', () => {
    const root = makeRepo({
      'go.mod': 'module x\n',
      'Cargo.toml': '[package]\nname="x"\n',
      'package.json': JSON.stringify({ scripts: { 'test:bdd': 'cucumber-js' } }),
    });
    const plan = resolveTestPlan(root, { kind: 'bdd', isToolAvailable: allTools });
    expect(languages(plan)).toEqual(['javascript']);
  });

  it('marks a behave lane unavailable when behave is not installed', () => {
    const root = makeRepo({
      'pyproject.toml': '[project]\nname="x"\n[tool.behave]\n',
    });
    const plan = resolveTestPlan(root, { kind: 'bdd', isToolAvailable: onlyTools() });
    expect(entryFor(plan, 'python')?.available).toBe(false);
  });

  it('does NOT emit behave from a tox.ini [behave] section (tox lane already runs it)', () => {
    // tox is the umbrella runner; a separate behave lane would double-run scenarios.
    const root = makeRepo({ 'tox.ini': '[tox]\nenvlist = py\n[behave]\npaths = features\n' });
    const bdd = resolveTestPlan(root, { kind: 'bdd', isToolAvailable: allTools });
    const test = resolveTestPlan(root, { kind: 'test', isToolAvailable: allTools });
    expect(entryFor(bdd, 'python')).toBeUndefined();
    expect(entryFor(test, 'python')?.command).toBe('tox');
  });

  // Each remaining config marker is its own branch in behaveConfigured.
  it.each([
    ['.behaverc file', { '.behaverc': '[behave]\n' }],
    ['setup.cfg [behave]', { 'setup.cfg': '[behave]\npaths = features\n' }],
  ])('detects %s', (_label, files) => {
    const plan = resolveTestPlan(makeRepo(files), { kind: 'bdd', isToolAvailable: allTools });
    expect(entryFor(plan, 'python')?.command).toBe('behave');
  });
});

describe('resolveTestPlan — Python config-only markers (no packaging manifest)', () => {
  it('emits `mypy .` for a repo carrying only mypy.ini', () => {
    const root = makeRepo({ 'mypy.ini': '[mypy]\nstrict = true\n' });
    const plan = resolveTestPlan(root, { kind: 'typecheck', isToolAvailable: allTools });
    expect(entryFor(plan, 'python')?.command).toBe('mypy .');
  });

  it('emits `behave` for a repo carrying only behave.ini', () => {
    const root = makeRepo({ 'behave.ini': '[behave]\npaths = features\n' });
    const plan = resolveTestPlan(root, { kind: 'bdd', isToolAvailable: allTools });
    expect(entryFor(plan, 'python')?.command).toBe('behave');
  });

  it('runs the marker command in the directory the config lives in', () => {
    const root = makeRepo({ 'services/api/mypy.ini': '[mypy]\n' });
    const plan = resolveTestPlan(root, { kind: 'typecheck', isToolAvailable: allTools });
    expect(entryFor(plan, 'python')?.cwd).toBe(nodePath.join(root, 'services/api'));
  });

  it('still emits no Python test lane without a packaging manifest', () => {
    // typecheck/bdd relax the manifest gate; the test lane must NOT (no phantom pytest).
    const root = makeRepo({ 'mypy.ini': '[mypy]\n' });
    const plan = resolveTestPlan(root, { kind: 'verify', isToolAvailable: allTools });
    expect(entryFor(plan, 'python')).toBeUndefined();
  });
});
