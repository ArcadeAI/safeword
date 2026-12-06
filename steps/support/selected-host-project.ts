import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  readlinkSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { shellQuote } from '../../packages/cli/src/cli-protocol/replay-command.js';

export class SelectedProject {
  readonly root = mkdtempSync(path.join(tmpdir(), 'safeword-selected-host-'));
  readonly project = path.join(this.root, 'project');
  readonly profile = path.join(this.root, 'opencode');
  readonly config = path.join(this.profile, 'opencode.jsonc');
  readonly unselectedConfig = path.join(this.root, '.codex', 'config.toml');
  readonly probe = path.join(this.root, 'unexpected-probe');
  readonly customerConfig = 'model = "customer-choice"\n';

  private readonly cli: string;

  constructor(readonly candidate: string) {
    this.cli = path.join(path.dirname(candidate), 'cli.js');
  }

  prepare(binary: string) {
    assert.ok(
      existsSync(this.cli),
      'The fixture must include the built CLI alongside its OpenCode package',
    );
    for (const dir of [
      this.project,
      this.profile,
      path.dirname(this.unselectedConfig),
      path.join(this.root, 'bin'),
    ]) {
      mkdirSync(dir);
    }
    writeFileSync(this.unselectedConfig, this.customerConfig);
    writeFileSync(this.config, JSON.stringify({ theme: 'custom', plugins: ['unrelated'] }));
    writeFileSync(
      path.join(this.project, 'package.json'),
      '{"name":"host-selection","private":true}',
    );
    execFileSync('git', ['init', '-q', this.project]);
    symlinkSync(binary, path.join(this.root, 'bin/opencode'));
    for (const name of ['codex', 'claude', 'cursor', 'cursor-agent', 'agent']) {
      writeFileSync(
        path.join(this.root, 'bin', name),
        `#!/bin/sh\nprintf "%s\\n" "$0" >> ${shellQuote(this.probe)}\nexit 99\n`,
        { mode: 0o700 },
      );
    }
  }

  unselectedAssets() {
    const assets: Record<string, string> = {};
    const visit = (relative: string) => {
      const absolute = path.join(this.root, relative);
      const stat = lstatSync(absolute, { throwIfNoEntry: false });
      if (!stat) return;
      if (stat.isDirectory()) {
        assets[relative] = 'directory';
        for (const name of readdirSync(absolute)) visit(path.join(relative, name));
      } else {
        assets[relative] = stat.isSymbolicLink()
          ? 'link:' + readlinkSync(absolute)
          : 'file:' + readFileSync(absolute).toString('base64');
      }
    };
    for (const host of ['.codex', '.claude', '.cursor']) {
      visit(host);
      visit(path.join('project', host));
    }
    return assets;
  }

  environment() {
    return {
      PATH: path.join(this.root, 'bin') + path.delimiter + process.env.PATH,
      HOME: this.root,
      PWD: this.project,
      OPENCODE_CONFIG_DIR: this.profile,
      CODEX_HOME: path.dirname(this.unselectedConfig),
      CLAUDE_CONFIG_DIR: path.join(this.root, '.claude'),
      XDG_CONFIG_HOME: path.join(this.root, 'config'),
      XDG_DATA_HOME: path.join(this.root, 'data'),
      XDG_STATE_HOME: path.join(this.root, 'state'),
      XDG_CACHE_HOME: path.join(this.root, 'cache'),
    };
  }

  run(command: string, flags: string[] = [], expectedExit = 0, agent: string | null = 'opencode') {
    const networkFlags = agent === 'codex' && command === 'install' ? [] : ['--offline'];
    const result = spawnSync(
      process.execPath,
      [
        this.cli,
        command,
        ...(agent === null ? [] : ['--agents=' + agent]),
        ...networkFlags,
        '--no-input',
        '--json',
        ...flags,
      ],
      {
        cwd: this.project,
        encoding: 'utf8',
        timeout: 120_000,
        env:
          agent === 'codex'
            ? { ...this.environment(), SAFEWORD_SKIP_INSTALL: '1' }
            : this.environment(),
      },
    );
    assert.equal(
      result.status,
      expectedExit,
      result.error?.message ?? result.stderr + result.stdout,
    );
    const output = JSON.parse(result.stdout);
    assert.deepEqual(output.errors, []);
    return output;
  }

  verifyActive() {
    const result = this.run('conformance');
    assert.equal(result.data.agent, 'opencode');
    assert.equal(result.data.conformant, true);
    assert.equal(result.state, 'healthy');
  }
}

export function prepareSelectedProject(descriptor: unknown) {
  assert.ok(typeof descriptor === 'string', 'An OpenCode native fixture is required');
  const { v2CandidatePackage, v2Binary } = JSON.parse(readFileSync(descriptor, 'utf8'));
  assert.ok(typeof v2CandidatePackage === 'string' && path.isAbsolute(v2CandidatePackage));
  assert.ok(typeof v2Binary === 'string' && path.isAbsolute(v2Binary));
  const project = new SelectedProject(v2CandidatePackage);
  project.prepare(v2Binary);
  return project;
}
