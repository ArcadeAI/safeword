import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

import { afterEach, expect, it, vi } from 'vitest';

import { activateApprovalCompatibility } from '../../src/commands/approval-compatibility.js';
import {
  inFlightProject,
  invoke,
  recordPriorApproval,
} from '../fixtures/approval-compatibility.js';
import { originalAuthority, returnDestinations } from '../fixtures/approval-return.js';
import { runCli } from '../helpers.js';
import { cleanupTrustedReviewerDirectories } from '../review-fixtures.js';

const projects: string[] = [];
afterEach(() => {
  vi.unstubAllEnvs();
  for (const root of projects.splice(0)) rmSync(root, { recursive: true, force: true });
  cleanupTrustedReviewerDirectories();
});

it.each(Object.values(returnDestinations))('records retirement before entering %s', async phase => {
  const root = inFlightProject();
  projects.push(root);
  await recordPriorApproval(root);
  const original = originalAuthority(root);
  const activation = await invoke(root, 'project', 'activate-approval-compatibility');
  expect(JSON.parse(activation.stdout).data.tickets).toEqual(['ABC123']);
  const ledgerPath = path.join(root, '.project/skill-invocations.log');
  const priorLedger = readFileSync(ledgerPath, 'utf8');
  const retry = await invoke(root, 'project', 'activate-approval-compatibility');
  expect(retry.exitCode).toBe(0);
  expect(readFileSync(ledgerPath, 'utf8')).toBe(priorLedger);
  const result = await invoke(root, 'ticket', 'return-to-planning', 'ABC123', '--phase', phase);
  expect(result.exitCode, result.stdout).toBe(0);
  expect(originalAuthority(root)).toEqual(original);
  const ledger = readFileSync(ledgerPath, 'utf8');
  expect(ledger.startsWith(priorLedger)).toBe(true);
  expect(ledger.slice(priorLedger.length)).toContain(' cli approval-retirement:v1:');
  const expected = phase === 'plan-execution' ? 'plan-implementation' : phase;
  expect(
    readFileSync(path.join(root, '.project/tickets/ABC123-feature/ticket.md'), 'utf8').split('\n'),
  ).toContain(`phase: ${expected}`);
});

it.each(['ledger', 'phase'])(
  'recovers the %s write without duplicating retirement',
  async failure => {
    const root = inFlightProject();
    projects.push(root);
    await recordPriorApproval(root);
    const activation = await invoke(root, 'project', 'activate-approval-compatibility');
    expect(activation.exitCode).toBe(0);
    const ledger = path.join(root, '.project/skill-invocations.log');
    const ticket = path.join(root, '.project/tickets/ABC123-feature/ticket.md');
    const original = readFileSync(ticket, 'utf8');
    const priorLedger = readFileSync(ledger, 'utf8');
    const failAt = failure === 'ledger' ? ledger : ticket;
    const preload = path.join(root, 'unavailable-write.mjs');
    writeFileSync(
      preload,
      `import fs from 'node:fs';
import path from 'node:path';
import {syncBuiltinESMExports} from 'node:module';
const append = fs.appendFileSync;
fs.appendFileSync = (file,...args) => {
  if (path.resolve(file) === fs.realpathSync(${JSON.stringify(failAt)})) throw new Error('fixture write unavailable');
  return append(file,...args);
};
const rename = fs.renameSync;
fs.renameSync = (from,to) => {
  if (fs.realpathSync(path.dirname(to)) + '/' + path.basename(to) === fs.realpathSync(${JSON.stringify(failAt)})) throw new Error('fixture write unavailable');
  return rename(from,to);
};
syncBuiltinESMExports();
`,
    );
    const argv = ['ticket', 'return-to-planning', 'ABC123', '--phase', 'scenario-gate'];
    const stopped = await runCli([...argv, '--json', '--no-input', '--cwd', root], {
      cwd: root,
      env: {
        NODE_OPTIONS: `--import ${JSON.stringify(preload)}`,
        SAFEWORD_REVIEW_KEY_ROOT: path.join(root, '.review-keys'),
      },
    });
    expect(stopped.exitCode, stopped.stdout).toBe(2);
    const report = JSON.parse(stopped.stdout);
    expect(report.data.retirement_recorded).toBe(failure === 'phase');
    expect(report.recovery[0].command).toContain('return-to-planning ABC123 --phase scenario-gate');
    expect(readFileSync(ticket, 'utf8')).toBe(original);
    const partial = readFileSync(ledger, 'utf8');
    if (failure === 'ledger') expect(partial).toBe(priorLedger);
    else expect(partial.slice(priorLedger.length)).toContain(' cli approval-retirement:v1:');
    const retried = await invoke(root, ...argv);
    expect(retried.exitCode, retried.stdout).toBe(0);
    const durable = readFileSync(ledger, 'utf8');
    expect(durable.match(/ cli approval-retirement:v1:/gu)).toHaveLength(1);
    expect(readFileSync(ticket, 'utf8')).toContain('phase: scenario-gate');
  },
);

it('keeps the activation snapshot immutable when an omitted plan later matches', async () => {
  const root = inFlightProject();
  projects.push(root);
  await recordPriorApproval(root);
  const plan = path.join(root, '.project/tickets/ABC123-feature/impl-plan.md');
  const original = readFileSync(plan);
  writeFileSync(plan, Buffer.concat([original, Buffer.from('\nChanged before activation.\n')]));
  const activate = () => invoke(root, 'project', 'activate-approval-compatibility');
  const omitted = await activate();
  expect(omitted.exitCode, omitted.stdout).toBe(0);
  expect(JSON.parse(omitted.stdout).data.tickets).toEqual([]);
  writeFileSync(plan, original);
  const retry = await activate();
  expect(JSON.parse(retry.stdout).data.tickets).toEqual([]);
  const execution = await invoke(root, 'ticket', 'execution-prerequisite', 'ABC123');
  const delivery = await invoke(root, 'ticket', 'delivery-checklist', 'ABC123');
  expect(JSON.parse(execution.stdout).findings.map((f: { code: string }) => f.code)).toContain(
    'missing_accepted_approach',
  );
  expect(JSON.parse(delivery.stdout).data.pending_human_items).toContain('item-11');
});

it('excludes retired evidence from the next rollout contract after an old ticket is restored', async () => {
  const root = inFlightProject();
  projects.push(root);
  await recordPriorApproval(root);
  vi.stubEnv('SAFEWORD_REVIEW_KEY_ROOT', path.join(root, '.review-keys'));
  const ticket = path.join(root, '.project/tickets/ABC123-feature/ticket.md');
  const prior = readFileSync(ticket);
  const activation = await invoke(root, 'project', 'activate-approval-compatibility');
  expect(activation.exitCode).toBe(0);
  const returned = await invoke(
    root,
    'ticket',
    'return-to-planning',
    'ABC123',
    '--phase',
    'scenario-gate',
  );
  expect(returned.exitCode).toBe(0);
  writeFileSync(ticket, prior);
  const next = activateApprovalCompatibility(root, 'next-fixture-contract');
  expect(next.data).toMatchObject({ status: 'inventoried', tickets: [] });
  const retry = activateApprovalCompatibility(root, 'next-fixture-contract');
  expect(retry.changed).toBe(false);
  const earlierVersion = await invoke(root, 'project', 'activate-approval-compatibility');
  expect(JSON.parse(earlierVersion.stdout).data.status).toBe('pending');
});

it.each(['activation', 'return'])(
  'serializes both CLI writers when %s obtains the approval lock first',
  async first => {
    const root = inFlightProject();
    projects.push(root);
    await recordPriorApproval(root);
    const ledger = path.join(root, '.project/skill-invocations.log');
    const signal = path.join(root, 'owner-entered');
    const release = path.join(root, 'release-owner');
    const preload = path.join(root, 'pause-ledger-read.mjs');
    writeFileSync(
      preload,
      `import fs from 'node:fs';
import {syncBuiltinESMExports} from 'node:module';
const read = fs.readFileSync;
let waited=false;
fs.readFileSync=function(file,...args){
 if (!waited && String(file).endsWith('/skill-invocations.log') && fs.existsSync(String(file)+'.approval-lock')) {
  waited=true;
  fs.writeFileSync(${JSON.stringify(signal)},'entered');
  const deadline=Date.now()+15000;
  while (!fs.existsSync(${JSON.stringify(release)})) {
    if (Date.now()>deadline) throw new Error('Fixture release timed out');
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,10);
  }
 }
 return read.call(fs,file,...args);
};
syncBuiltinESMExports();`,
    );
    const activate = ['project', 'activate-approval-compatibility'];
    const back = ['ticket', 'return-to-planning', 'ABC123', '--phase', 'scenario-gate'];
    const primary = first === 'activation' ? activate : back;
    const secondary = first === 'activation' ? back : activate;
    const observer = (argv: string[], env: Record<string, string>) =>
      runCli([...argv, '--cwd', root, '--no-input', '--json'], {
        cwd: root,
        env: { SAFEWORD_REVIEW_KEY_ROOT: path.join(root, '.review-keys'), ...env },
      });
    const owner = observer(primary, { NODE_OPTIONS: `--import ${JSON.stringify(preload)}` });
    try {
      const deadline = Date.now() + 15_000;
      while (!existsSync(signal) && Date.now() < deadline) await delay(10);
      expect(existsSync(signal)).toBe(true);
      const before = readFileSync(ledger, 'utf8');
      const refused = await observer(secondary, { SAFEWORD_APPROVAL_LOCK_TIMEOUT_MS: '5' });
      expect(refused.exitCode, refused.stdout).toBe(2);
      expect(JSON.parse(refused.stdout).recovery).toHaveLength(1);
      expect(readFileSync(ledger, 'utf8')).toBe(before);
      const follower = observer(secondary, { SAFEWORD_APPROVAL_LOCK_TIMEOUT_MS: '10000' });
      writeFileSync(release, 'continue');
      const [a, b] = await Promise.all([owner, follower]);
      expect(a.exitCode, a.stdout).toBe(0);
      expect(b.exitCode, b.stdout).toBe(0);
      const inventory = JSON.parse((first === 'activation' ? a : b).stdout);
      expect(inventory.data.tickets).toEqual(first === 'activation' ? ['ABC123'] : []);
      const after = readFileSync(ledger, 'utf8');
      expect(after.includes(' cli approval-retirement:v1:')).toBe(first === 'activation');
    } finally {
      writeFileSync(release, 'continue');
      await owner;
    }
  },
);
