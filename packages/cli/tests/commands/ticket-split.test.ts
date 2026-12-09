import { mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { prepareReviewPacket } from '../../src/review/packet.js';
import { approvedRules } from '../../src/ticket-split/rules.js';
import { parseTicketMetadata } from '../../src/utils/ticket-metadata.js';
import { createTemporaryDirectory, removeTemporaryDirectory, runCli } from '../helpers.js';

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
  function seed(kind: 'complete' | 'incomplete') {
    const fixture = new URL(`../fixtures/ticket-split/${kind}.json`, import.meta.url);
    const documents: Record<string, string> = JSON.parse(readFileSync(fixture, 'utf8'));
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
    const original = seed('complete');
    const failed = await interrupt('error');
    expect(failed.stdout).toContain('simulated write failure');
    for (const [file, content] of Object.entries(original)) expect(read(file)).toBe(content);
    expect(readdirSync(path.join(cwd, 'features'))).toEqual(['garden-service.feature']);
    expect(readdirSync(path.join(cwd, '.project/tickets'))).toEqual(['EVAL42-garden-service']);
    const retried = await split();
    expect(retried.exitCode, retried.stdout).toBe(0);
  });
  it('preserves a concurrent child edit on recovery', async () => {
    const original = seed('complete');
    const partial = await interrupt('exit');
    expect(partial.exitCode).toBe(73);
    writeFileSync(path.join(cwd, 'features/plot-waitlist.feature'), 'another session');
    const retry = await split();
    expect(retry.exitCode).toBe(1);
    expect(JSON.parse(retry.stdout).errors[0].retryable).toBe(false);
    expect(readdirSync(path.join(cwd, '.project/tickets'))).toEqual(['EVAL42-garden-service']);
    expect(read('features/plot-waitlist.feature')).toBe('another session');
    expect(read(`${parent}/ticket.md`)).toBe(original[`${parent}/ticket.md`]);
    renameSync(path.join(cwd, 'features/plot-waitlist.feature'), path.join(cwd, 'saved-edit.txt'));
    const resolved = await split();
    expect(resolved.exitCode, resolved.stdout).toBe(0);
    expect(read('saved-edit.txt')).toBe('another session');
  });
  it('preserves an editor save between checking and removing the original feature', async () => {
    seed('complete');
    const preload = path.join(cwd, 'save-feature.cjs');
    writeFileSync(
      preload,
      [
        "const fs = require('node:fs'), path = require('node:path');",
        'const move = fs.renameSync;',
        'fs.renameSync = (from, to) => {',
        "  if (from === path.join(process.cwd(), 'features', 'garden-service.feature'))",
        "    fs.writeFileSync(from, 'new owner edit');",
        '  move(from, to);',
        '};',
        "require('node:module').syncBuiltinESMExports();",
      ].join('\n'),
    );
    const result = await split({ NODE_OPTIONS: `--require=${preload}` });
    expect(result.exitCode).toBe(1);
    expect(read('features/garden-service.feature')).toBe('new owner edit');
    expect(readdirSync(path.join(cwd, '.project/tickets'))).toEqual(['EVAL42-garden-service']);
  });
  it('resumes if interrupted while promoting the parent ticket', async () => {
    seed('complete');
    const preload = path.join(cwd, 'exit-after-move.cjs');
    writeFileSync(
      preload,
      [
        "const fs = require('node:fs'), path = require('node:path');",
        'const move = fs.renameSync;',
        'fs.renameSync = (from, to) => {',
        '  move(from, to);',
        `  if (from === path.join(process.cwd(), '${parent}', 'ticket.md')) process.exit(73);`,
        '};',
        "require('node:module').syncBuiltinESMExports();",
      ].join('\n'),
    );
    const stopped = await split({ NODE_OPTIONS: `--require=${preload}` });
    expect(stopped.exitCode).toBe(73);
    const retried = await split();
    expect(retried.exitCode, retried.stdout).toBe(0);
    expect(parseTicketMetadata(read(`${parent}/ticket.md`)).metadata.children).toHaveLength(2);
  });

  it('rejects a ledger that swaps two scenarios within a single child', () => {
    seed('complete');
    const ledger = read(`${parent}/test-definitions.md`);
    const shift = new Map([
      [
        'Three members are waiting and I have no waitlist entry',
        'I subscribe to frost messages by email',
      ],
      [
        'I subscribe to frost messages by email',
        'Three members are waiting and I have no waitlist entry',
      ],
    ]);
    const swapped = ledger.replaceAll(/^### Scenario: (.+)$/gmu, (heading, title: string) =>
      shift.has(title) ? `### Scenario: ${shift.get(title)}` : heading,
    );
    const child = {
      slug: 'garden',
      parentJob: 'garden-service.USR1',
      milestone: 'M1',
      rules: children.flatMap(c => c.rules),
    };
    const emit = approvedRules(
      read('features/garden-service.feature'),
      swapped,
      read(`${parent}/spec.md`),
      [child],
    );
    expect(() => emit(child, 'ABC123', 'garden.feature')).toThrow('under each Rule');
  });
  it('rejects an unassigned workflow before publishing either child', async () => {
    const original = seed('complete');
    writeFileSync(
      path.join(cwd, 'split.json'),
      JSON.stringify(children.map(c => ({ ...c, rules: ['garden-service.USR1.R1'] }))),
    );
    const rejected = await split();
    expect(rejected.stdout).toContain('exactly once');
    expect(read(`${parent}/ticket.md`)).toBe(original[`${parent}/ticket.md`]);
  });
  it('requires an approved milestone before splitting a complete plan', async () => {
    const original = seed('complete');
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
    const original = seed('complete');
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
    const original = seed('complete');
    const preload = path.join(cwd, 'remove-ledger.cjs');
    writeFileSync(
      preload,
      [
        "const fs=require('node:fs'), path=require('node:path');",
        "const link=fs.linkSync, tickets=path.join(process.cwd(),'.project','tickets');",
        'let removed=false;',
        'fs.linkSync=(from,to)=>{',
        '  link(from,to);',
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
    const original = seed('incomplete');
    const result = await split();
    expect(result.exitCode).toBe(1);
    expect(JSON.parse(result.stdout).errors[0].message).toMatch(/parent Product Plan/i);
    for (const [file, content] of Object.entries(original)) expect(read(file)).toBe(content);
    expect(readdirSync(path.join(cwd, '.project/tickets'))).toEqual(['EVAL42-garden-service']);
  });
  it.each([false, true])(
    'delivers each approved outcome exactly once, including on retry (interrupted=%s)',
    async interrupted => {
      seed('complete');
      if (interrupted) {
        const partial = await interrupt('exit');
        expect(partial.exitCode).toBe(73);
      }
      const result = await split();
      expect(result.exitCode, result.stdout + result.stderr).toBe(0);
      const ids = parseTicketMetadata(read(`${parent}/ticket.md`)).metadata.children;
      expect(ids).toHaveLength(2);
      if (!Array.isArray(ids)) throw new Error('Missing child IDs');
      expect(JSON.parse(result.stdout)).toMatchObject({ data: { children: ids } });
      const duplicate = await split();
      expect(duplicate.exitCode).toBe(0);
      expect(JSON.parse(duplicate.stdout)).toMatchObject({
        data: { children: ids },
        findings: [{ code: 'SPLIT_ALREADY_APPLIED' }],
      });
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
