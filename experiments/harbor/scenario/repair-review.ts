// Paired independent review of frozen repairs. The packet contains no evaluator labels.
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { reviewerArguments, reviewOutputSchema } from '../../../packages/cli/src/review/runtime.ts';
import { reviewerPromptInstructions } from '../../../packages/cli/src/review/review-rubric.ts';

const [input, arm, output] = process.argv.slice(2);
const general = ['general', 'general-outcome', 'general-contract', 'general-severity'].includes(
  arm,
);
if (
  !input ||
  !output ||
  (!general &&
    !['full', 'focused', 'specialist', 'specialist-inputs', 'specialist-feedback'].includes(arm))
) {
  throw new Error(
    'Expected INPUT.json full|focused|specialist|specialist-inputs|specialist-feedback|general|general-outcome|general-contract|general-severity OUTPUT.json',
  );
}
if ([output, output + '.jsonl', output + '.log'].some(path => existsSync(path))) {
  throw new Error('Choose a fresh output path to preserve earlier receipts');
}
const raw = readFileSync(input);
const frozen = JSON.parse(raw.toString());
const id = randomUUID();
const specialist = ['specialist', 'specialist-inputs', 'specialist-feedback'].includes(arm);
const kind = specialist ? 'scenario-gate' : 'quality-review';
const reviewer = 'codex';
const model = 'gpt-6.2-sol';
const context =
  specialist || general
    ? frozen.context
    : [
        ...frozen.context,
        { path: 'previous-review.json', content: JSON.stringify(frozen.prior_findings) },
        { path: 'changes.diff', content: frozen.edits },
      ];
const packet = {
  schema_version: 1,
  dispatch_id: id,
  kind,
  logical_files: specialist
    ? frozen.targets.filter((file: { path: string }) => file.path.endsWith('.feature'))
    : frozen.targets,
  context_files: context,
};
const focus =
  'This is a follow-up on the revised draft. Verify every prior error against the approved rules and the current examples. Check the edits for newly introduced regressions against those rules, including collateral changes. Request changes for an unresolved prior error or an introduced regression. Treat a pre-existing issue outside the named repairs as a separate nonblocking observation. Approve when the named errors are closed and the edits introduce no errors.';
const prompt = [
  reviewerPromptInstructions(kind, reviewer),
  ...(arm === 'general-severity'
    ? [
        'For each blocking finding, identify the approved rule, a wrong observable result the current packet permits, and the smallest assertion that distinguishes it. When the outcome is already covered and the remaining issue concerns implementation or how to instrument a test, record it as nonblocking advice. Identify genuinely open product choices separately.',
      ]
    : []),
  ...(arm === 'general-contract'
    ? [
        'For each blocking finding, trace the required observable outcome for that operation and starting state to the approved product plan. If the plan permits multiple outcomes, flag the open decision without prescribing one. Keep additional examples of already demonstrated behavior in lower-level tests unless they expose a distinct failure of an approved rule.',
      ]
    : []),
  ...(arm === 'general-outcome'
    ? [
        'When reviewing scenarios, ask for the smallest observation of an approved outcome that would expose the defect, and leave representation and implementation choices open unless the approved rules constrain them.',
      ]
    : []),
  ...(arm === 'focused' ? [focus] : []),
  ...(arm === 'specialist-inputs'
    ? [
        'For each invalid input separately named by an approved rule, look for a concrete example that supplies that input and asserts the required outcome.',
      ]
    : []),
  ...(arm === 'specialist-feedback'
    ? [
        'For each blocker, name the accepted rule, one wrong observable outcome the current checks permit, and the smallest assertion that would catch it. Group cases the same repair would settle. Credit a shared lower-level check that exercises the actual behavior when a real entry-point example covers the wiring. If previous feedback is supplied, carry an unchanged advisory forward at most once in the summary. Keep genuine open defects visible until their repairs work.',
      ]
    : []),
  JSON.stringify(packet),
].join('\n');
const dir = mkdtempSync(join(tmpdir(), 'safeword-repair-review-'));
try {
  const schema = join(dir, 'output-schema.json');
  writeFileSync(schema, reviewOutputSchema(kind, undefined, id, reviewer));
  const proc = Bun.spawn([reviewer, ...reviewerArguments(reviewer, model, schema, {}, kind)], {
    cwd: dir,
    env: { ...process.env, OPENAI_API_KEY: undefined, CODEX_API_KEY: undefined },
    stdin: new Blob([prompt]),
    stdout: 'pipe',
    stderr: 'pipe',
    timeout: 300_000,
  });
  const [stdout, stderr, exit] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  writeFileSync(resolve(output + '.jsonl'), stdout, { flag: 'wx' });
  writeFileSync(resolve(output + '.log'), stderr, { flag: 'wx' });
  if (exit) throw new Error('Reviewer failed with exit ' + exit);
  const events = stdout
    .trim()
    .split('\n')
    .map(line => JSON.parse(line));
  const messages = events.filter(
    e => e.type === 'item.completed' && e.item.type === 'agent_message',
  );
  const turns = events.filter(e => e.type === 'turn.completed');
  const toolEvents = events.filter(
    e => e.type === 'item.completed' && !['agent_message', 'reasoning'].includes(e.item.type),
  );
  const result = JSON.parse(messages.at(-1).item.text);
  if (
    result.dispatch_id !== id ||
    result.reviewer_agent !== reviewer ||
    turns.length !== 1 ||
    !turns[0].usage ||
    toolEvents.length
  ) {
    throw new Error('Reviewer identity, single-turn usage or isolation check failed');
  }
  writeFileSync(
    output,
    JSON.stringify(
      {
        input_sha256: createHash('sha256').update(raw).digest('hex'),
        model,
        arm,
        usage: turns[0].usage,
        tool_events: toolEvents.length,
        result,
      },
      null,
      2,
    ) + '\n',
    { flag: 'wx' },
  );
} finally {
  rmSync(dir, { recursive: true, force: true });
}
