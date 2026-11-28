import { strict as assert } from 'node:assert';
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import nodePath from 'node:path';
import process from 'node:process';

import { After, Given, Then, When } from '@cucumber/cucumber';

import {
  assertCodexPluginCatalogue,
  assertCodexSkillMetadataBudget,
  CODEX_SKILL_METADATA_LIMIT,
  codexSkillMetadataCharacters,
  generateCodexPluginAssets,
  type GeneratedPluginAsset,
} from '../../src/codex-plugin/catalogue.ts';
import {
  assertBundledHookCommand,
  codexPluginHookCommands,
  type CodexPluginHookEntry,
} from '../../src/codex-plugin/hooks.ts';
import { VERSION } from '../../src/version.ts';
import { assertCachedCodexPlugin } from '../../tests/helpers/codex-plugin-cache.ts';
import {
  assertPackedCodexPlugin,
  extractPackedCliPackage,
  packCliPackage,
} from '../../tests/helpers/codex-plugin-package.ts';
import { installFakeCodexRuntime } from '../../tests/helpers/fake-codex-runtime.ts';
import { captureContractError } from './contracts.ts';
import type { SafewordWorld } from './world.js';

const CLI_ROOT = nodePath.resolve(import.meta.dirname, '../..');
const CLI_PATH = nodePath.join(CLI_ROOT, 'dist/cli.js');
const CANONICAL_SKILLS = nodePath.join(CLI_ROOT, 'templates/skills');
const PLUGIN_ROOT = nodePath.join(CLI_ROOT, 'codex-plugin');
const CODEX_WORKFLOW_TREES = ['.agents/skills', '.codex/skills'] as const;

type Contract = () => void;

interface WorkflowWorld extends SafewordWorld {
  fixtureRoot?: string;
  generatedAssets?: GeneratedPluginAsset[];
  pluginDirectory?: string;
  projectDirectory?: string;
  packageDirectory?: string;
  metadataCharacters?: number;
  releaseContract?: Contract;
  sourceContract?: Contract;
  integrationContract?: Contract;
  packageContract?: Contract;
  hookContract?: Contract;
  contractError?: Error;
  hookContractError?: Error;
}

function fixtureRoot(world: WorkflowWorld): string {
  if (world.fixtureRoot === undefined) {
    world.fixtureRoot = mkdtempSync(nodePath.join(tmpdir(), 'safeword-codex-workflow-'));
  }
  return world.fixtureRoot;
}

function recordContract(world: WorkflowWorld, contract: Contract): void {
  world.contractError = captureContractError(contract);
}

function assertContractRejected(world: WorkflowWorld, detail?: string): void {
  assert.ok(world.contractError !== undefined, 'expected release contract to reject the fixture');
  if (detail !== undefined) assert.ok(world.contractError.message.includes(detail));
}

function assertNoProjectWorkflowTree(projectRoot: string): void {
  for (const directory of CODEX_WORKFLOW_TREES) {
    assert.equal(
      existsSync(nodePath.join(projectRoot, directory)),
      false,
      `${directory} must not exist in a Codex plugin project`,
    );
  }
}

function copyPluginFixture(world: WorkflowWorld): string {
  const pluginDirectory = nodePath.join(fixtureRoot(world), 'codex-plugin');
  cpSync(PLUGIN_ROOT, pluginDirectory, { recursive: true });
  world.pluginDirectory = pluginDirectory;
  return pluginDirectory;
}

function readPluginHooks(): Record<string, CodexPluginHookEntry[]> {
  return (
    JSON.parse(readFileSync(nodePath.join(PLUGIN_ROOT, 'hooks.json'), 'utf8')) as {
      hooks: Record<string, CodexPluginHookEntry[]>;
    }
  ).hooks;
}

function commandSlot(hooks: Record<string, CodexPluginHookEntry[]>): { command: string } {
  for (const entries of Object.values(hooks)) {
    for (const entry of entries) {
      const nestedHooks = entry.hooks ?? [];
      for (const hook of nestedHooks) {
        if (hook.command !== undefined) return hook as { command: string };
      }
    }
  }
  throw new Error('plugin hook manifest contains no commands');
}

function runCodexInstall(projectRoot: string, runtimeRoot: string) {
  const runtime = installFakeCodexRuntime(runtimeRoot, {
    pluginEnabled: true,
    pluginInitiallyInstalled: false,
  });
  const result = spawnSync(
    process.execPath,
    [CLI_PATH, 'install', '--agents=codex', '--no-modify'],
    {
      cwd: projectRoot,
      encoding: 'utf8',
      env: {
        ...process.env,
        PATH: `${runtime.bin}:${process.env.PATH ?? ''}`,
        CODEX_HOME: runtime.codexHome,
        SAFEWORD_CODEX_LOG: runtime.logPath,
        SAFEWORD_SKIP_INSTALL: '1',
      },
    },
  );
  return {
    exitCode: result.status ?? 1,
    output: `${result.stdout ?? ''}\n${result.stderr ?? ''}`,
  };
}

After(function (this: WorkflowWorld) {
  if (this.fixtureRoot !== undefined) {
    rmSync(this.fixtureRoot, { recursive: true, force: true });
  }
});

Given('a canonical workflow requires supporting phase material', function (this: WorkflowWorld) {
  copyPluginFixture(this);
});

Given('the generated plugin omits that material', function (this: WorkflowWorld) {
  const pluginDirectory = this.pluginDirectory;
  assert.ok(pluginDirectory !== undefined, 'plugin fixture was not initialized');
  rmSync(nodePath.join(pluginDirectory, 'skills/bdd/references/DISCOVERY.md'));
  this.releaseContract = () => {
    assertCodexPluginCatalogue(CANONICAL_SKILLS, pluginDirectory, VERSION);
  };
});

When('the plugin release contract runs', function (this: WorkflowWorld) {
  assert.ok(this.releaseContract !== undefined, 'plugin release contract was not initialized');
  recordContract(this, this.releaseContract);
});

Then('the release is rejected', function (this: WorkflowWorld) {
  assertContractRejected(this);
});

Given('an empty project has no Safeword workflow material', function (this: WorkflowWorld) {
  const projectDirectory = nodePath.join(fixtureRoot(this), 'project');
  mkdirSync(projectDirectory, { recursive: true });
  writeFileSync(
    nodePath.join(projectDirectory, 'package.json'),
    JSON.stringify({ name: 'codex-workflow-fixture', private: true }),
  );
  assertNoProjectWorkflowTree(projectDirectory);
  this.projectDirectory = projectDirectory;
});

When('the builder installs Safeword for Codex', function (this: WorkflowWorld) {
  assert.ok(this.projectDirectory !== undefined, 'project fixture was not initialized');
  const result = runCodexInstall(
    this.projectDirectory,
    nodePath.join(fixtureRoot(this), 'codex-runtime'),
  );
  assert.equal(result.exitCode, 2, `exit ${result.exitCode}: ${result.output}`);
  this.result = { stdout: result.output, stderr: '', exitCode: result.exitCode };
});

Then(
  'the project bootstrap will enroll each Codex profile automatically',
  function (this: WorkflowWorld) {
    assert.ok(
      this.result.stdout.includes('Codex bootstrap is enrolled for this project'),
      this.result.stdout,
    );
  },
);

Then(
  'no Codex or Cursor workflow tree is written into the project',
  function (this: WorkflowWorld) {
    assert.ok(this.projectDirectory !== undefined, 'project fixture was not initialized');
    assertNoProjectWorkflowTree(this.projectDirectory);
    assert.equal(existsSync(nodePath.join(this.projectDirectory, '.safeword/skills')), false);
  },
);

Given(
  'a generated plugin writes Safeword workflow material into the target project',
  function (this: WorkflowWorld) {
    const projectDirectory = nodePath.join(fixtureRoot(this), 'project');
    mkdirSync(nodePath.join(projectDirectory, '.agents/skills/bdd'), { recursive: true });
    cpSync(
      nodePath.join(PLUGIN_ROOT, 'skills/bdd/SKILL.md'),
      nodePath.join(projectDirectory, '.agents/skills/bdd/SKILL.md'),
    );
    this.projectDirectory = projectDirectory;
    this.integrationContract = () => {
      assertNoProjectWorkflowTree(projectDirectory);
    };
  },
);

When('the Codex integration contract runs', function (this: WorkflowWorld) {
  assert.ok(this.integrationContract !== undefined, 'integration contract was not initialized');
  recordContract(this, this.integrationContract);
});

Then('the integration is rejected', function (this: WorkflowWorld) {
  assertContractRejected(this, '.agents');
});

Given('a canonical Safeword workflow', function (this: WorkflowWorld) {
  const canonicalSkillsDirectory = nodePath.join(fixtureRoot(this), 'canonical-skills');
  mkdirSync(nodePath.join(canonicalSkillsDirectory, 'alpha'), { recursive: true });
  mkdirSync(nodePath.join(canonicalSkillsDirectory, 'beta'), { recursive: true });
  writeFileSync(
    nodePath.join(canonicalSkillsDirectory, 'alpha/SKILL.md'),
    [
      '---',
      'name: alpha',
      'description: Invoke /beta and retain /beta.md',
      'allowed-tools: Bash',
      '---',
      '',
      'Run /beta, preserve /outside, and consult [TDD](TDD.md).',
      '',
    ].join('\n'),
  );
  writeFileSync(
    nodePath.join(canonicalSkillsDirectory, 'alpha/TDD.md'),
    '# TDD detail\n\nRun /beta before writing /beta.md.\n',
  );
  writeFileSync(
    nodePath.join(canonicalSkillsDirectory, 'beta/SKILL.md'),
    ['---', 'name: beta', 'description: Referenced skill', '---', '', '# Beta', ''].join('\n'),
  );
  this.pluginDirectory = canonicalSkillsDirectory;
});

When('Safeword generates its Codex plugin skill', function (this: WorkflowWorld) {
  assert.ok(this.pluginDirectory !== undefined, 'canonical workflow fixture was not initialized');
  this.generatedAssets = generateCodexPluginAssets(this.pluginDirectory, VERSION);
});

Then(
  'the output differs only in supported metadata, scoped invocation, and reference-path adaptations',
  function (this: WorkflowWorld) {
    assert.ok(this.generatedAssets);
    const documents = this.generatedAssets.filter(asset => asset.relativePath.endsWith('.md'));
    const indexes = this.generatedAssets.filter(asset => !asset.relativePath.endsWith('.md'));
    assert.deepEqual(
      indexes.map(asset => asset.relativePath),
      ['resources/workflow-index.json'],
    );
    const [index] = indexes;
    assert.ok(index);
    assert.deepEqual(JSON.parse(index.content), {
      version: 1,
      workflows: [
        {
          name: 'alpha',
          description: 'Invoke /beta and retain /beta.md',
          userInvocable: true,
          allowImplicitInvocation: true,
          path: 'skills/alpha/SKILL.md',
          resources: ['skills/alpha/SKILL.md', 'skills/alpha/references/TDD.md'],
        },
        {
          name: 'beta',
          description: 'Referenced skill',
          userInvocable: true,
          allowImplicitInvocation: true,
          path: 'skills/beta/SKILL.md',
          resources: ['skills/beta/SKILL.md'],
        },
      ],
    });
    const adapted = documents.map(({ relativePath, content }) => {
      const runtime = nodePath.posix.relative(
        nodePath.posix.dirname(relativePath),
        'runtime/cli.js',
      );
      const introduction = [
        '## Packaged runtime',
        '',
        `Resolve [the bundled Safeword runtime](${runtime}) relative to this containing asset, not the project working directory.`,
        'Before each shell block, assign SAFEWORD_PLUGIN_RUNTIME to that resolved absolute file path in a separate shell statement ending with a semicolon, then invoke the helper in that same shell call.',
        'Do not use `SAFEWORD_PLUGIN_RUNTIME=... bun "$SAFEWORD_PLUGIN_RUNTIME" ...`: the shell expands the argument before applying that environment assignment.',
        'Keep PROJECT_DIR bound to the actual project. Never substitute a project helper or another agent cache.',
        '',
        '',
      ].join('\n');
      assert.ok(content.includes(introduction), relativePath);
      return { relativePath, content: content.replace(introduction, '') };
    });
    assert.deepEqual(adapted, [
      {
        relativePath: nodePath.join('skills', 'alpha', 'SKILL.md'),
        content:
          '---\nname: alpha\ndescription: Invoke /beta and retain /beta.md\n---\n\nRun $safeword:beta, preserve /outside, and consult [TDD](references/TDD.md).\n',
      },
      {
        relativePath: nodePath.join('skills', 'alpha', 'references', 'TDD.md'),
        content: '# TDD detail\n\nRun $safeword:beta before writing /beta.md.\n',
      },
      {
        relativePath: nodePath.join('skills', 'beta', 'SKILL.md'),
        content: '---\nname: beta\ndescription: Referenced skill\n---\n\n# Beta\n',
      },
    ]);
  },
);

Given('the generated Safeword plugin catalogue', function (this: WorkflowWorld) {
  this.generatedAssets = generateCodexPluginAssets(CANONICAL_SKILLS, VERSION);
});

When('the release contract measures its skill metadata inventory', function (this: WorkflowWorld) {
  assert.ok(this.generatedAssets !== undefined, 'generated plugin catalogue was not initialized');
  assertCodexSkillMetadataBudget(this.generatedAssets);
  this.metadataCharacters = codexSkillMetadataCharacters(this.generatedAssets);
});

Then(
  'the inventory is no more than {int} characters',
  function (this: WorkflowWorld, limit: number) {
    assert.ok(this.metadataCharacters !== undefined, 'metadata inventory was not measured');
    assert.ok(this.metadataCharacters <= limit, `${this.metadataCharacters} exceeds ${limit}`);
  },
);

Given(
  'a generated Safeword plugin catalogue has metadata inventory over 8000 characters',
  function (this: WorkflowWorld) {
    const assets = generateCodexPluginAssets(CANONICAL_SKILLS, VERSION);
    this.releaseContract = () => {
      assertCodexSkillMetadataBudget([
        ...assets,
        {
          relativePath: 'skills/oversized/SKILL.md',
          content: `---\nname: oversized\ndescription: ${'x'.repeat(CODEX_SKILL_METADATA_LIMIT)}\n---\n`,
        },
      ]);
    };
  },
);

Given(
  'a generated Codex workflow differs from its canonical workflow outside the allowed adaptations',
  function (this: WorkflowWorld) {
    const pluginDirectory = copyPluginFixture(this);
    writeFileSync(
      nodePath.join(pluginDirectory, 'skills/bdd/references/DISCOVERY.md'),
      '# Drift outside the allowed adaptation\n',
    );
    this.sourceContract = () => {
      assertCodexPluginCatalogue(CANONICAL_SKILLS, pluginDirectory, VERSION);
    };
  },
);

When('the source-to-plugin contract runs', function (this: WorkflowWorld) {
  assert.ok(this.sourceContract !== undefined, 'source-to-plugin contract was not initialized');
  recordContract(this, this.sourceContract);
});

Then('generation is rejected', function (this: WorkflowWorld) {
  assertContractRejected(this, 'differs from the canonical transformation');
});

When('Safeword packs a release package', function (this: WorkflowWorld) {
  const destination = nodePath.join(fixtureRoot(this), 'packed');
  mkdirSync(destination, { recursive: true });
  this.packageDirectory = extractPackedCliPackage(
    packCliPackage(CLI_ROOT, destination),
    destination,
  );
});

Then(
  'the package contains every generated skill and reference asset',
  function (this: WorkflowWorld) {
    assert.ok(this.packageDirectory !== undefined, 'packed package fixture was not initialized');
    assertPackedCodexPlugin(CLI_ROOT, this.packageDirectory);
  },
);

Given('a packed Safeword package omits a generated plugin asset', function (this: WorkflowWorld) {
  const destination = nodePath.join(fixtureRoot(this), 'packed');
  mkdirSync(destination, { recursive: true });
  const packageDirectory = extractPackedCliPackage(
    packCliPackage(CLI_ROOT, destination),
    destination,
  );
  rmSync(nodePath.join(packageDirectory, 'codex-plugin/skills/bdd/references/DISCOVERY.md'));
  this.packageContract = () => {
    assertPackedCodexPlugin(CLI_ROOT, packageDirectory);
  };
});

When('the package release contract runs', function (this: WorkflowWorld) {
  assert.ok(this.packageContract !== undefined, 'package release contract was not initialized');
  recordContract(this, this.packageContract);
});

Then('publication is rejected', function (this: WorkflowWorld) {
  assertContractRejected(this, 'missing expected asset');
});

Given(
  'a target project contains a copy of a required Safeword workflow asset',
  function (this: WorkflowWorld) {
    const root = fixtureRoot(this);
    const projectDirectory = nodePath.join(root, 'project');
    const installedPath = nodePath.join(root, 'home/plugins/cache/safeword/safeword/0.68.0');
    cpSync(PLUGIN_ROOT, installedPath, { recursive: true });
    const projectCopy = nodePath.join(
      projectDirectory,
      '.agents/skills/bdd/references/DISCOVERY.md',
    );
    mkdirSync(nodePath.dirname(projectCopy), { recursive: true });
    cpSync(nodePath.join(installedPath, 'skills/bdd/references/DISCOVERY.md'), projectCopy);
    this.projectDirectory = projectDirectory;
    this.pluginDirectory = installedPath;
  },
);

Given('the installed plugin cache omits that asset', function (this: WorkflowWorld) {
  const cachedFixtureRoot = this.fixtureRoot;
  const installedPath = this.pluginDirectory;
  assert.ok(cachedFixtureRoot !== undefined, 'cache fixture was not initialized');
  assert.ok(installedPath !== undefined, 'cached plugin fixture was not initialized');
  rmSync(nodePath.join(installedPath, 'skills/bdd/references/DISCOVERY.md'));
  this.integrationContract = () =>
    assertCachedCodexPlugin(CLI_ROOT, nodePath.join(cachedFixtureRoot, 'home'), installedPath);
});

When('the isolated installation contract runs', function (this: WorkflowWorld) {
  assert.ok(
    this.integrationContract !== undefined,
    'isolated installation contract was not initialized',
  );
  recordContract(this, this.integrationContract);
});

Then('the installation is rejected', function (this: WorkflowWorld) {
  assertContractRejected(this, 'missing expected asset');
});

Given('the generated Safeword plugin hooks', function (this: WorkflowWorld) {
  const hooks = readPluginHooks();
  this.hookContract = () => {
    for (const command of codexPluginHookCommands(hooks)) {
      assertBundledHookCommand(command);
    }
  };
});

When('the hook release contract runs', function (this: WorkflowWorld) {
  assert.ok(this.hookContract !== undefined, 'hook release contract was not initialized');
  this.hookContractError = captureContractError(this.hookContract);
});

Then('every Safeword hook invokes the bundled plugin runtime', function (this: WorkflowWorld) {
  assert.equal(this.hookContractError, undefined);
});

Given(
  'a Safeword plugin hook violates the {string} policy',
  function (this: WorkflowWorld, policy: string) {
    const hooks = readPluginHooks();
    const command = commandSlot(hooks);
    const version = VERSION;
    switch (policy) {
      case 'npx execution': {
        command.command = `npx safeword@${version} hook codex session-start`;

        break;
      }
      case 'package bootstrap': {
        command.command = 'bunx --bun safeword hook codex session-start';

        break;
      }
      case 'hook-trust bypass flag': {
        command.command = `bunx --bun safeword@${version} hook codex session-start --dangerously-bypass-hook-trust`;

        break;
      }
      default: {
        throw new Error(`unknown hook policy: ${policy}`);
      }
    }
    this.hookContract = () => {
      for (const hookCommand of codexPluginHookCommands(hooks)) {
        assertBundledHookCommand(hookCommand);
      }
    };
  },
);

Then('the release is rejected for {string}', function (this: WorkflowWorld, policy: string) {
  assert.ok(this.hookContractError !== undefined, 'expected hook contract to reject the fixture');
  const expectedMessage = {
    'npx execution': 'must not install packages',
    'package bootstrap': 'must not install packages',
    'hook-trust bypass flag': 'must not bypass',
  }[policy];
  assert.ok(expectedMessage !== undefined, `unknown hook policy: ${policy}`);
  assert.ok(this.hookContractError.message.includes(expectedMessage));
});
