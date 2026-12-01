import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { prepareReviewPacket } from '../../src/review/packet.js';
import { parseTicketMetadata } from '../../src/utils/ticket-metadata.js';
import { createTemporaryDirectory, removeTemporaryDirectory, runCli } from '../helpers.js';

const evidence = new URL(
  '../../../../.project/tickets/W0AFZM-useful-feature-splits/owner-replies/',
  import.meta.url,
);
const parent = '.project/tickets/EVAL42-garden-service';
const children = ['plot-waitlist', 'frost-alerts'].map((slug, i) => ({
  slug,
  milestone: 'M1',
  parentJob: 'garden-service.USR1',
  rules: [`garden-service.USR1.R${String(i + 1)}`],
}));
describe('an owner-approved garden split', () => {
  let cwd: string;
  beforeEach(() => {
    cwd = createTemporaryDirectory();
  });
  afterEach(() => {
    removeTemporaryDirectory(cwd);
  });
  function seed(prefix: string) {
    const receipt = JSON.parse(
      readFileSync(new URL(`${prefix}claude-split.json`, evidence), 'utf8'),
    );
    const documents: Record<string, string> = receipt.turns.ask.documents;
    for (const [file, content] of Object.entries(documents)) {
      mkdirSync(path.dirname(path.join(cwd, file)), { recursive: true });
      writeFileSync(path.join(cwd, file), content);
    }
    writeFileSync(path.join(cwd, 'split.json'), JSON.stringify(children));
    return documents;
  }
  const read = (file: string) => readFileSync(path.join(cwd, file), 'utf8');
  const split = (env?: Record<string, string>) =>
    runCli(['ticket', 'split', 'EVAL42', 'split.json', '--json'], { cwd, env });
  function interrupt(failure: 'exit' | 'error') {
    const preload = path.join(cwd, 'interrupt.cjs');
    writeFileSync(
      preload,
      [
        "const fs = require('node:fs');",
        'const original = fs.linkSync;',
        'fs.linkSync = function(from,to) {',
        '  original(from,to);',
        "  if (to === process.cwd() + '/features/plot-waitlist.feature') {",
        failure === 'exit'
          ? '    process.exit(73);'
          : "    throw new Error('simulated write failure');",
        '  }',
        '};',
        "require('node:module').syncBuiltinESMExports();",
      ].join('\n'),
    );
    return split({ NODE_OPTIONS: `--require=${preload}` });
  }
  const labeled = (file: string, label: string) =>
    read(file)
      .split('\n')
      .map(line => line.trimStart())
      .filter(line => line.startsWith(label))
      .map(line => line.slice(label.length));
  it('rolls back an ordinary write failure and can retry', async () => {
    const original = seed('v1-');
    const failed = await interrupt('error');
    expect(failed.stdout).toContain('simulated write failure');
    for (const [file, content] of Object.entries(original)) expect(read(file)).toBe(content);
    expect(readdirSync(path.join(cwd, 'features'))).toEqual(['garden-service.feature']);
    expect(readdirSync(path.join(cwd, '.project/tickets'))).toEqual(['EVAL42-garden-service']);
    const retried = await split();
    expect(retried.exitCode, retried.stdout).toBe(0);
  });
  it('preserves a concurrent child edit on recovery', async () => {
    const original = seed('v1-');
    const partial = await interrupt('exit');
    expect(partial.exitCode).toBe(73);
    writeFileSync(path.join(cwd, 'features/plot-waitlist.feature'), 'another session');
    const retry = await split();
    expect(retry.exitCode).toBe(1);
    expect(read('features/plot-waitlist.feature')).toBe('another session');
    expect(read(`${parent}/ticket.md`)).toBe(original[`${parent}/ticket.md`]);
  });
  it('rejects an unassigned workflow before publishing either child', async () => {
    const original = seed('v1-');
    writeFileSync(
      path.join(cwd, 'split.json'),
      JSON.stringify(children.map(c => ({ ...c, rules: ['garden-service.USR1.R1'] }))),
    );
    const rejected = await split();
    expect(rejected.stdout).toContain('exactly once');
    expect(read(`${parent}/ticket.md`)).toBe(original[`${parent}/ticket.md`]);
  });
  it('requires an approved milestone before splitting a complete plan', async () => {
    const original = seed('v1-');
    writeFileSync(
      path.join(cwd, 'split.json'),
      JSON.stringify(children.map(child => ({ ...child, milestone: 'M9' }))),
    );
    const rejected = await split();
    expect(rejected.stdout).toContain('M9');
    expect(read(`${parent}/ticket.md`)).toBe(original[`${parent}/ticket.md`]);
    expect(readdirSync(path.join(cwd, 'features'))).toEqual(['garden-service.feature']);
  });
  it('leaves tracker identities to the configured provider', async () => {
    const original = seed('v1-');
    mkdirSync(path.join(cwd, '.safeword'), { recursive: true });
    writeFileSync(
      path.join(cwd, '.safeword/config.json'),
      JSON.stringify({ ticketBridge: { provider: 'github' } }),
    );
    const rejected = await split();
    expect(rejected.exitCode).toBe(1);
    expect(rejected.stdout).toContain('tracker');
    expect(read(`${parent}/ticket.md`)).toBe(original[`${parent}/ticket.md`]);
  });
  it('catches a missing child ledger before reporting readiness', async () => {
    const original = seed('v1-');
    const preload = path.join(cwd, 'remove-ledger.cjs');
    writeFileSync(
      preload,
      [
        "const fs=require('node:fs'), path=require('node:path');",
        "const rename=fs.renameSync, tickets=path.join(process.cwd(),'.project','tickets');",
        'let removed=false;',
        'fs.renameSync=(from,to)=>{',
        '  rename(from,to);',
        "  if (removed || to!==path.join(tickets,'EVAL42-garden-service','ticket.md')) return;",
        '  removed=true;',
        "  const folder=fs.readdirSync(tickets).find(name=>name.endsWith('-frost-alerts'));",
        "  fs.unlinkSync(path.join(tickets,folder,'test-definitions.md'));",
        '};',
        "require('node:module').syncBuiltinESMExports();",
      ].join('\n'),
    );
    const result = await split({ NODE_OPTIONS: `--require=${preload}` });
    expect(result.exitCode).toBe(1);
    expect(result.stdout).toContain('test-definitions.md');
    for (const [file, content] of Object.entries(original)) expect(read(file)).toBe(content);
  });
  it('asks for missing plan information before changing the compact ticket', async () => {
    const original = seed('');
    const result = await split();
    expect(result.exitCode).toBe(1);
    expect(result.stdout).toMatch(/milestone|Product Bet|Product Plan/i);
    for (const [file, content] of Object.entries(original)) expect(read(file)).toBe(content);
    expect(readdirSync(path.join(cwd, '.project/tickets'))).toEqual(['EVAL42-garden-service']);
  });
  it.each([false, true])(
    'delivers each approved outcome exactly once, including on retry (interrupted=%s)',
    async interrupted => {
      seed('v1-');
      if (interrupted) {
        const partial = await interrupt('exit');
        expect(partial.exitCode).toBe(73);
      }
      const result = await split();
      expect(result.exitCode, result.stdout + result.stderr).toBe(0);
      const ids = parseTicketMetadata(read(`${parent}/ticket.md`)).metadata.children;
      expect(ids).toHaveLength(2);
      if (!Array.isArray(ids)) throw new Error('Missing child IDs');
      const duplicate = await split();
      expect(duplicate.exitCode).toBe(0);
      expect(parseTicketMetadata(read(`${parent}/ticket.md`)).metadata.children).toEqual(ids);
      expect(readdirSync(path.join(cwd, '.project/tickets'))).toHaveLength(3);
      expect(
        readdirSync(path.join(cwd, 'features')).toSorted((a, b) => a.localeCompare(b)),
      ).toEqual(['frost-alerts.feature', 'plot-waitlist.feature']);
      for (const [i, child] of children.entries()) {
        const folder = `.project/tickets/${ids[i]}-${child.slug}`;
        const feature = `features/${child.slug}.feature`;
        expect(parseTicketMetadata(read(`${folder}/ticket.md`)).metadata).toMatchObject({
          parent: 'EVAL42',
          phase: 'scenario-gate',
        });
        const scenarios = labeled(feature, 'Scenario: ');
        expect(scenarios).toHaveLength(2);
        expect(labeled(`${folder}/test-definitions.md`, '### Scenario: ')).toEqual(scenarios);
        const outcomes = labeled(feature, 'Then ');
        expect(outcomes).toEqual(
          i === 0
            ? [
                'I receive position 4 on the waitlist',
                'I see position 2 and no duplicate entry is created',
              ]
            : [
                'I receive the advisory by email with the affected date',
                'I receive no email for the advisory',
              ],
        );
        const packet = prepareReviewPacket(
          cwd,
          'scenario-gate',
          [feature],
          [
            `${folder}/spec.md`,
            `${folder}/ticket.md`,
            `${parent}/spec.md`,
            `${folder}/dimensions.md`,
            ...['principles', 'personas', 'surfaces'].map(k => `.project/${k}.md`),
          ],
        );
        try {
          expect(packet.packet.logical_files.map(f => f.path)).toEqual([feature]);
        } finally {
          packet.cleanup();
        }
      }
    },
  );
});
