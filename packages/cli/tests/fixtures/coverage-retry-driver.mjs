// Only the authenticator and the reviewer executable are simulated. This driver is never bundled.
import { spawn } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath, URL } from 'node:url';

// eslint-disable-next-line import-x/no-unresolved -- Bun provides this isolated subprocess test API.
import { mock } from 'bun:test';

const [mode, original = ''] = process.argv.slice(2);
const root = process.env.SAFEWORD_REVIEW_KEY_ROOT;
if (
  !root ||
  !path.basename(process.cwd()).startsWith('safeword-coverage-') ||
  process.env.NODE_ENV !== 'test' ||
  (process.env.PATH ?? '').split(path.delimiter)[0] !== path.join(root, 'bin') ||
  !readFileSync(path.join(root, 'bin', 'claude'), 'utf8').includes('PROVIDER_SUBMISSION')
) {
  throw new Error('Disposable coverage fixture with counting transport required');
}
const sent = path.join(root, 'bin', 'claude.submitted');
const clicks = path.join(root, 'bin', 'confirmations');
process.env.SAFEWORD_CLI_ENTRYPOINT = fileURLToPath(new URL('../../dist/cli.js', import.meta.url));
process.env.SAFEWORD_REVIEW_FOREGROUND_MS = '75000';

async function click() {
  mock.module('../../src/review/coverage-confirmation.js', () => ({
    hasSeparateConfirmation: () => true,
    confirmPaidReplacement: warning => {
      if (!warning.includes(original) || !warning.includes('both be charged'))
        throw new Error('Missing scoped warning');
      appendFileSync(clicks, `${mode}\n`);
      return mode !== 'close';
    },
  }));
  const { retryCoverage } = await import('../../src/review/coverage-retry.js');
  const result = await retryCoverage(
    {
      cwd: realpathSync(process.cwd()),
      json: false,
      noInput: false,
      offline: false,
      operands: ['retry'],
      options: { original },
    },
    'ABC123',
  );
  process.stdout.write(JSON.stringify(result));
}

const child = () =>
  spawn(process.execPath, [import.meta.filename, 'click', original], { stdio: 'ignore' });
async function doubleClickAndCrash() {
  const first = child();
  const deadline = Date.now() + 12_000;
  try {
    while (
      (!existsSync(sent) || readFileSync(sent, 'utf8').trim().split('\n').length < 2) &&
      Date.now() < deadline
    )
      await delay(25);
    if (readFileSync(sent, 'utf8').trim().split('\n').length !== 2)
      throw new Error('Replacement never reached the counting transport');
    const second = child();
    first.kill('SIGKILL');
    const status = await new Promise(resolve => second.once('exit', resolve));
    if (status !== 0) throw new Error('Second selection did not collect the reserved job');
  } finally {
    first.kill('SIGKILL');
  }
}

if (mode === 'race') await doubleClickAndCrash();
else await click();
