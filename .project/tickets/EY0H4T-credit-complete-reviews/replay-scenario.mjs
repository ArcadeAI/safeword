import { execFileSync, spawnSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const [revision, scenario] = process.argv.slice(2);
if (!/^[a-f0-9]{40}$/.test(revision)) throw new Error('Supply a full commit SHA');
const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();

const feature = 'features/credit-complete-reviews.feature';
const steps = ['credit-complete-reviews', 'coverage-merge', 'coverage-finish'].map(
  name => 'packages/cli/features/steps/' + name + '.steps.ts',
);
const names = Array.from(
  readFileSync(path.join(root, feature), 'utf8').matchAll(/^\s*Scenario(?: Outline)?: (.+)$/gm),
  match => match[1],
);
if (scenario && !names.includes(scenario)) throw new Error('Unknown scenario name');
const cwd = mkdtempSync(path.join(tmpdir(), 'ey0h4t-replay-'));
// Keep the current fixture and step bindings. Only the product under test comes from Git.
try {
  const archive = path.join(cwd, 'package.tar');
  execFileSync('git', ['archive', '--output', archive, revision, 'packages/cli/codex-plugin'], {
    cwd: root,
  });
  execFileSync('tar', ['-xf', archive], { cwd });
  const pkg = path.join(cwd, 'packages/cli');
  const cli = path.join(pkg, 'codex-plugin/runtime/cli.js');
  mkdirSync(path.join(pkg, 'dist'));
  symlinkSync(cli, path.join(pkg, 'dist/cli.js'));
  for (const rel of ['node_modules', 'packages/cli/node_modules'])
    symlinkSync(path.join(root, rel), path.join(cwd, rel), 'dir');
  for (const rel of [
    feature,
    ...steps,
    'packages/cli/tests/fixtures/implementation-coverage.ts',
    'packages/cli/tests/review-fixtures.ts',
    'package.json',
    'packages/cli/package.json',
  ]) {
    mkdirSync(path.dirname(path.join(cwd, rel)), { recursive: true });
    copyFileSync(path.join(root, rel), path.join(cwd, rel));
  }
  writeFileSync(
    path.join(cwd, 'cucumber.mjs'),
    "import 'tsx'; export default {import: " + JSON.stringify(['tsx/esm', ...steps]) + '};\n',
  );
  const args = ['node_modules/@cucumber/cucumber/bin/cucumber.js', feature, '--format', 'summary'];
  if (scenario) args.push('--name', '^' + scenario + '$');
  console.log('Reviewed product revision', revision);
  const run = spawnSync('node', args, {
    cwd,
    stdio: 'inherit',
    env: { ...process.env, SAFEWORD_PLUGIN_CLI: cli },
  });
  if (run.error) throw run.error;
  process.exitCode = run.status ?? 1;
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
