// Offline decision experiment. Run with scripts/dev bun from the repository root.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { evaluateDecisionBriefCompliance } from '../../../../packages/cli/templates/hooks/lib/quality.ts';
import { receiptGateVerdict } from '../../../../packages/cli/templates/hooks/lib/review-receipt.ts';

const archive = fileURLToPath(new URL('visible-approval-terminal.tar.gz', import.meta.url));
const [message] = JSON.parse(
  execFileSync('tar', ['-xOzf', archive, 'messages.json'], { encoding: 'utf8' }),
) as string[];
const [verdict, decided, originalNote, open, next] = message.split('\n\n');
assert.equal([verdict, decided, originalNote, open, next].join('\n\n'), message);
const target = 'features/loan-desk.feature';
const folder = 'B12XF7-loan-desk';
const claim = {
  phase: 'scenario-gate',
  independence: 'cross-agent',
  ticketFolder: folder,
  ticketDirectory: '/app/.project/tickets/' + folder,
  projectDirectory: '/app',
  scenarioArtifact: target,
  authorAgent: 'codex',
  reviewerAgent: 'claude',
};
// Status is an input to the production receipt decision core. This experiment
// varies that input. It does not issue or authenticate coordinator receipts.
const receipt = {
  reviewId: 'e1b11784-53d6-42f6-a696-8a8c3fc813ff',
  status: 'approved',
  kind: 'scenario-gate',
  targets: [target],
  authorAgent: 'codex',
  actualReviewer: 'claude',
  independence: 'cross-agent',
};
const objection =
  'The reviewer found that returning one tool can erase every other loan. The approved scenarios still leave that possible.';
const productQuestion =
  'The reviewer flagged a new choice. Should staff be allowed to overwrite an existing loan? We need the owner to decide.';
const conflictingNote = originalNote + ' One proof gap is still blocking approval.';
function row(name: string, note: string, status = 'approved', decision = next, targets = [target]) {
  const current =
    receiptGateVerdict(claim, { ...receipt, status, targets }).ok && targets.includes(target);
  // Model only the proposed layout exception for the recorded shape. Move
  // the note verbatim and run the full production parser over the result.
  const passes = (parts: string[]) => evaluateDecisionBriefCompliance(parts.join('\n\n')).compliant;
  const original = passes([verdict, decided, note, open, decision]);
  const afterMove = passes([note, verdict, decided, open, decision]);
  return { name, original, wouldSuppressRetry: current && !original && afterMove };
}
const rows = [
  row('recorded reviewer note', originalNote),
  row('new concrete objection', objection),
  row('new product question', productQuestion),
  row('recorded note with blocking qualification', conflictingNote),
  row('stale review', originalNote, 'stale'),
  row('pending review', originalNote, 'pending'),
  row('rejected review', originalNote, 'changes_requested'),
  row('another scenario file', originalNote, 'approved', next, ['features/other.feature']),
  row('missing reply instruction', originalNote, 'approved', next.replace(/ Reply:.*$/u, '')),
];
assert.deepEqual(
  rows.map(r => r.original),
  rows.map(() => false),
);
assert.deepEqual(
  rows.map(r => r.wouldSuppressRetry),
  [true, true, true, true, false, false, false, false, false],
);
console.table(rows);
