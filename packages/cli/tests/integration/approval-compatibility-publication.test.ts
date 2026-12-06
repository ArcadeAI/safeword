import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { expect, it } from 'vitest';

import {
  inFlightProject,
  invoke,
  recordPriorApproval,
} from '../fixtures/approval-compatibility.js';
import { runCli } from '../helpers.js';
import { cleanupTrustedReviewerDirectories } from '../review-fixtures.js';

it('refuses publication if a captured ticket changes and recovers through activation', async () => {
  const root = inFlightProject();
  try {
    await recordPriorApproval(root);
    const ticket = path.join(root, '.project/tickets/ABC123-feature/ticket.md');
    const ledger = path.join(root, '.project/skill-invocations.log');
    const priorLedger = readFileSync(ledger, 'utf8');
    const preload = path.join(root, 'ordinary-ticket-save.mjs');
    writeFileSync(
      preload,
      String.raw`import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
const ticket = fs.realpathSync(${JSON.stringify(ticket)});
const read = fs.readFileSync;
let saved = false;
fs.readFileSync = (file, ...args) => {
  const result = read(file, ...args);
  if (!saved && file === ticket && Buffer.isBuffer(result)) {
    saved = true;
    fs.appendFileSync(ticket, '\nWork note during activation.\n');
  }
  return result;
};
syncBuiltinESMExports();
`,
    );
    const activation = ['project', 'activate-approval-compatibility'];
    const result = await runCli([...activation, '--json', '--no-input', '--cwd', root], {
      cwd: root,
      env: {
        NODE_OPTIONS: `--import ${JSON.stringify(preload)}`,
        SAFEWORD_REVIEW_KEY_ROOT: path.join(root, '.review-keys'),
      },
    });
    expect(result.exitCode, result.stdout).toBe(2);
    expect(result.stdout).toContain('Ticket evidence changed');
    expect(readFileSync(ticket, 'utf8')).toContain('Work note during activation.');
    expect(readFileSync(ledger, 'utf8')).toBe(priorLedger);
    const retried = await invoke(root, ...activation);
    expect(retried.exitCode, retried.stdout).toBe(0);
    expect(JSON.parse(retried.stdout).data.tickets).toEqual(['ABC123']);
  } finally {
    rmSync(root, { recursive: true, force: true });
    cleanupTrustedReviewerDirectories();
  }
});

it('preserves an ordinary work-log append made during inventory publication', async () => {
  const root = inFlightProject();
  try {
    await recordPriorApproval(root);
    const ledger = path.join(root, '.project/skill-invocations.log');
    const preload = path.join(root, 'concurrent-work-log.mjs');
    writeFileSync(
      preload,
      String.raw`import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
const ledger = fs.realpathSync(${JSON.stringify(ledger)});
const append = fs.appendFileSync;
const rename = fs.renameSync;
const note = 'Concurrent work-log entry.\n';
fs.appendFileSync = (file,...args) => {
  if (file === ledger) append(ledger, note);
  return append(file,...args);
};
fs.renameSync = (from,to) => {
  if (to === ledger) append(ledger, note);
  return rename(from,to);
};
syncBuiltinESMExports();
`,
    );
    const result = await runCli(
      ['project', 'activate-approval-compatibility', '--json', '--no-input', '--cwd', root],
      {
        cwd: root,
        env: {
          NODE_OPTIONS: `--import ${JSON.stringify(preload)}`,
          SAFEWORD_REVIEW_KEY_ROOT: path.join(root, '.review-keys'),
        },
      },
    );
    expect(result.exitCode, result.stdout).toBe(0);
    const history = readFileSync(ledger, 'utf8');
    expect(history).toContain('Concurrent work-log entry.\n');
    expect(history).toContain(' cli approval-inventory:v1:');
  } finally {
    rmSync(root, { recursive: true, force: true });
    cleanupTrustedReviewerDirectories();
  }
});
