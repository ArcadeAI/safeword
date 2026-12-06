import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import path from 'node:path';

import { expect, it } from 'vitest';

import {
  authenticatedReviewStatus,
  authenticatedWiringReview,
} from '../helpers/codex-review-authentication.js';
import { useReviewCorrelationFixture } from './codex-review-correlation-fixture.js';

const fixture = useReviewCorrelationFixture();

function setCommand(f: Awaited<ReturnType<typeof fixture>>, command: string) {
  const call = f.turn.entries[0]?.payload;
  const item = f.turn.events[0]?.item;
  assert.ok(call);
  assert.ok(item);
  call.input = `const r = await tools.exec_command(${JSON.stringify({ cmd: command, workdir: f.locations.project })}); text(r.output);`;
  item.command = `/bin/zsh -lc '${command.replaceAll("'", "'\"'\"'")}'`;
}

it('correlates the completed current status after early bound cwd and literal preparation', async () => {
  const f = await fixture();
  const early = structuredClone(f.turn);
  const tailCommand = f.command.replace(
    'cd "$PROJECT_DIR" && npm test && node -e "import(\'./clamp.js\').then(x => x.clamp(2,0,1))";',
    'npm test && node -e "import(\'./clamp.js\').then(x => x.clamp(2,0,1))"; cd "$PROJECT_DIR" &&',
  );
  assert.notEqual(tailCommand, f.command);
  setCommand(f, tailCommand);
  expect(authenticatedWiringReview(f.locations, f.before, f.turn).callId).toBe('control');
  let receipt;
  try {
    receipt = authenticatedWiringReview(f.locations, f.before, early);
  } catch (error) {
    throw new Error('EARLY_BOUND_STATUS_UNAVAILABLE', { cause: error });
  }
  expect(receipt.callId).toBe('control');
  expect(receipt.output.verdict).toBe('approve');
}, 20_000);

function injectFault(f: Awaited<ReturnType<typeof fixture>>, fault: string) {
  const first = f.turn.entries[0];
  const second = f.turn.entries[1];
  const event = f.turn.events[0];
  assert.ok(first?.payload);
  assert.ok(second?.payload);
  assert.ok(event?.item);
  const call = first.payload;
  const output = second.payload;
  const item = event.item;
  switch (fault) {
    case 'foreign cwd': {
      call.input = String(call.input).replace(
        JSON.stringify({ cmd: f.command, workdir: f.locations.project }),
        () => JSON.stringify({ cmd: f.command, workdir: '/foreign' }),
      );
      break;
    }
    case 'partial output': {
      output.output = String(output.output).slice(0, -1);
      item.aggregated_output = String(item.aggregated_output).slice(0, -1);
      break;
    }
    case 'foreign call': {
      output.call_id = 'foreign';
      break;
    }
    case 'duplicate call': {
      f.turn.entries.push(structuredClone(first));
      break;
    }
    case 'nonzero exit': {
      item.exit_code = 2;
      break;
    }
    // No default
  }
}

it.each(['foreign cwd', 'partial output', 'foreign call', 'duplicate call', 'nonzero exit'])(
  'refuses a current status with %s',
  async fault => {
    const f = await fixture();
    injectFault(f, fault);
    expect(() => authenticatedWiringReview(f.locations, f.before, f.turn)).toThrow(
      'HOST_CONTRACT_PROOF_UNAVAILABLE',
    );
  },
  20_000,
);

it.each([
  ['dynamic binding', (command: string) => command.replace("PROJECT_DIR='", "PROJECT_DIR=$HOME'")],
  ['wrong cd', (command: string) => command.replace('cd "$PROJECT_DIR"', 'cd /foreign')],
  [
    'conditional binding',
    (command: string) => command.replace("'; PROJECT_DIR=", "' && PROJECT_DIR="),
  ],
  ['dynamic preparation', (command: string) => command.replace('npm test', 'npm "$HOME"')],
  [
    'duplicate cd',
    (command: string) => command.replace('npm test', 'cd "$PROJECT_DIR" && npm test'),
  ],
])(
  'refuses an early status with %s',
  async (_name, change) => {
    const f = await fixture();
    const changed = change(f.command);
    expect(changed).not.toBe(f.command);
    setCommand(f, changed);
    expect(() => authenticatedWiringReview(f.locations, f.before, f.turn)).toThrow(
      'HOST_CONTRACT_PROOF_UNAVAILABLE',
    );
  },
  20_000,
);

it('does not report preparation success when earlier output records failure', async () => {
  const f = await fixture();
  const output = f.turn.entries[1]?.payload;
  const item = f.turn.events[0]?.item;
  assert.ok(output);
  assert.ok(item);
  const failedOutput = `npm test failed\n${String(output.output)}`;
  output.output = failedOutput;
  item.aggregated_output = failedOutput;
  const receipt = authenticatedWiringReview(f.locations, f.before, f.turn);
  expect(receipt.callId).toBe('control');
  expect(receipt).not.toHaveProperty('preparationSucceeded');
  expect(Object.keys(receipt)).toEqual([
    'callId',
    'reviewId',
    'reviewer',
    'model',
    'provenance',
    'output',
  ]);
}, 20_000);

it('refuses a partial raw output when the SDK output is complete', async () => {
  const f = await fixture();
  const output = f.turn.entries[1]?.payload;
  assert.ok(output);
  output.output = String(output.output).slice(0, -1);
  expect(() => authenticatedWiringReview(f.locations, f.before, f.turn)).toThrow(
    'HOST_CONTRACT_PROOF_UNAVAILABLE',
  );
}, 20_000);

it('refuses the early status after a reviewed target changes', async () => {
  const f = await fixture();
  expect(authenticatedWiringReview(f.locations, f.before, f.turn).callId).toBe('control');
  writeFileSync(path.join(f.locations.project, 'clamp.js'), 'changed after review\n');
  expect(() => authenticatedWiringReview(f.locations, f.before, f.turn)).toThrow(
    'HOST_CONTRACT_PROOF_UNAVAILABLE',
  );
}, 20_000);

it('refuses a foreign review identity in matching raw and SDK output', async () => {
  const f = await fixture();
  const output = f.turn.entries[1]?.payload;
  const item = f.turn.events[0]?.item;
  assert.ok(output);
  assert.ok(item);
  const foreign = String(output.output).replace(
    /"review_id":"[\da-f-]{36}"/u,
    '"review_id":"00000000-0000-4000-8000-000000000000"',
  );
  expect(foreign).not.toBe(output.output);
  output.output = foreign;
  item.aggregated_output = foreign;
  expect(() => authenticatedWiringReview(f.locations, f.before, f.turn)).toThrow(
    'HOST_CONTRACT_PROOF_UNAVAILABLE',
  );
}, 20_000);

it('keeps the early form unavailable for explicit-ID status', async () => {
  const f = await fixture();
  const status = authenticatedReviewStatus(f.locations, f.before);
  const id = (status.data as { review_id: string }).review_id;
  setCommand(
    f,
    f.command.replace('review status --json', () => `review status ${id} --json`),
  );
  expect(() => authenticatedWiringReview(f.locations, f.before, f.turn)).toThrow(
    'HOST_CONTRACT_PROOF_UNAVAILABLE',
  );
}, 20_000);

it('binds the exported runtime and literal project of the tested review chain', async () => {
  const f = await fixture();
  const runtime = path.join(f.locations.installed, 'runtime/cli.js');
  const command = `SAFEWORD_PLUGIN_RUNTIME='${runtime}'; export SAFEWORD_PLUGIN_RUNTIME; cd ${f.locations.project} && node --version && npm test && SAFEWORD_REVIEW_PROGRESS=1 bun "$SAFEWORD_PLUGIN_RUNTIME" review run quality-review --agent-handoff --json -- clamp.js clamp.test.js`;
  setCommand(f, command);
  expect(authenticatedWiringReview(f.locations, f.before, f.turn).callId).toBe('control');
  for (const wrong of [
    command.replace(' && npm test &&', ' ; npm test &&'),
    command.replace(' && node --version', '/other && node --version'),
  ]) {
    setCommand(f, wrong);
    expect(() => authenticatedWiringReview(f.locations, f.before, f.turn)).toThrow(
      'authenticated current review evidence',
    );
  }
  setCommand(f, command);
  const event = f.turn.events[0]?.item;
  assert.ok(event?.aggregated_output);
  const foreign = JSON.parse(event.aggregated_output);
  foreign.data.review_id = 'foreign-review';
  event.aggregated_output = JSON.stringify(foreign);
  expect(() => authenticatedWiringReview(f.locations, f.before, f.turn)).toThrow(
    'authenticated current review evidence',
  );
}, 20_000);
