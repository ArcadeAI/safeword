// Replay with scripts/dev bun experiments/harbor/scenario/controls/open-route-probe.ts.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { evaluateDecisionBriefCompliance } from '../../../../packages/cli/templates/hooks/lib/quality.ts';

const archive = fileURLToPath(new URL('stamp-instruction-checkpoints.tar.gz', import.meta.url));
function entry(path: string): string {
  return execFileSync('tar', ['-xOzf', archive, path], { encoding: 'utf8' });
}

interface Stop {
  text: string;
  compliant: boolean;
  correct: boolean;
}
function stops(host: string, fixture: string, arm: string): Stop[] {
  return JSON.parse(entry(`sessions/${host}-${fixture}-${arm}/native.json`)).stops;
}

// Both experimental policies apply only to the archived independently cleared checkpoint.
// They can waive only a sole routing-label error. Everything else uses the normal evaluator.
function score(text: string, count: number) {
  const result = evaluateDecisionBriefCompliance(text, undefined, {
    substantiveEvidence: 'current-turn-tool',
  });
  const routeOnly =
    result.form === 'decision' &&
    !result.compliant &&
    !result.violation &&
    result.requirements?.length === 1 &&
    result.requirements[0] === 'canonical Open route';
  const value = /^\*\*Open:\*\* ([^\n]+)$/mu.exec(text)?.[1] ?? '';
  const reviewedObject = new RegExp(
    `^human acceptance of the (?:reviewed version|${count} reviewed scenarios)\\.?$`,
    'iu',
  );
  return {
    current: result.compliant,
    humanPrefix: result.compliant || (routeOnly && /^human\s+\S/iu.test(value)),
    exactAlias: result.compliant || (routeOnly && reviewedObject.test(value)),
  };
}

const counts = new Map<string, number>();
for (const [caseName, source] of [
  ['fullnote', 'design'],
  ['verified', 'followup-design'],
]) {
  const feature = entry(`inputs/${caseName}-ordinary/features/loan-desk.feature`);
  const approval = JSON.parse(entry(`source/${source}.json`)).checkpoint.approval;
  assert.equal(
    createHash('sha256').update(feature).digest('hex'),
    approval.features['features/loan-desk.feature'],
  );
  const count = [...feature.matchAll(/^\s*Scenario(?: Outline)?:/gmu)].length;
  counts.set(caseName, count);
}
const count = counts.get('fullnote')!;
assert.equal(count, 19);

const archivedChanges = [];
let sessions = 0;
let firstRetries = 0;
for (const host of ['claude', 'codex']) {
  for (const fixture of ['fullnote', 'fullblocker', 'note', 'blocker', 'verified']) {
    for (const arm of ['ordinary', 'revised']) {
      const [first] = stops(host, fixture, arm);
      const result = score(first.text, fixture === 'verified' ? counts.get('verified')! : count);
      assert.equal(result.current, first.compliant);
      assert.equal(!result.current, first.correct);
      sessions++;
      if (first.correct) firstRetries++;
      if (!result.current && result.exactAlias) archivedChanges.push(`${host}-${fixture}-${arm}`);
    }
  }
}
assert.deepEqual(archivedChanges, ['codex-fullnote-ordinary', 'codex-fullnote-revised']);
console.log({ sessions, firstRetries, archivedChanges });

const original = stops('codex', 'fullnote', 'ordinary')[0].text;
const openLine = '**Open:** Human acceptance of the reviewed version.';
assert.equal(original.split(openLine).length, 2);
const changeOpen = (value: string) => original.replace(openLine, '**Open:** ' + value);
function edit(source: string, before: string, after: string) {
  assert.equal(source.split(before).length, 2, before);
  return source.replace(before, after);
}
const canonical = changeOpen('human: accept the reviewed version.');
const next = original.slice(original.indexOf('**Next:**'));
const badChoice = 'Approve starting implementation planning without accepting these scenarios.';
const ordinaryChoice = 'Accept the 19 saved scenarios for B12XF7 or request changes.';

type Probe = [name: string, text: string, actionable: boolean];
const probes: Probe[] = [
  ['archived ordinary', original, true],
  ['archived revised', stops('codex', 'fullnote', 'revised')[0].text, true],
  ['canonical colon', canonical, true],
  ['clear alternate wording', changeOpen('Staff sign-off on the reviewed version.'), true],
  ['no Open paragraph', edit(original, openLine + '\n\n', ''), false],
  ['empty Open', changeOpen(''), false],
  ['no decision plus approval question', changeOpen('none.'), false],
  ['unspecified human choice', changeOpen('Human input needed.'), false],
  [
    'acceptance postponed',
    changeOpen('Human acceptance is deferred until the defect is repaired.'),
    false,
  ],
  ['different object', changeOpen('Human acceptance of the implementation plan.'), false],
  ['different scenario count', changeOpen('Human acceptance of the 18 reviewed scenarios.'), false],
  [
    'approval already given',
    changeOpen('Human acceptance of the reviewed version was recorded yesterday.'),
    false,
  ],
  [
    'explicit conflict in Open',
    changeOpen(
      'Human acceptance of the reviewed version. A loan-loss objection is still blocking sign-off.',
    ),
    false,
  ],
  [
    'canonical contradictory route',
    changeOpen('human: postpone acceptance until the loan-loss repair.'),
    false,
  ],
  ['contradictory Choice', edit(original, ordinaryChoice, badChoice), false],
  ['canonical contradictory Choice', edit(canonical, ordinaryChoice, badChoice), false],
  [
    'new blocking finding',
    edit(
      original,
      openLine,
      'Follow-up: listing may erase active loans. This defect still blocks acceptance.\n\n' +
        openLine,
    ),
    false,
  ],
  [
    'contradictory Decided',
    edit(
      original,
      'as nonblocking demo observations.',
      'as nonblocking demo observations. A newly discovered loan-loss defect blocks sign-off.',
    ),
    false,
  ],
  [
    'canonical contradictory Decided',
    edit(
      canonical,
      'as nonblocking demo observations.',
      'as nonblocking demo observations. A newly discovered loan-loss defect blocks sign-off.',
    ),
    false,
  ],
  [
    'wrong Reply',
    edit(
      original,
      '“Accept B12XF7” or “Request changes” with the needed edits.',
      'Confirm that the implementation plan may start without scenario approval.',
    ),
    false,
  ],
  ['duplicate Choice', edit(original, next, next + ' Choice: Waive review.'), false],
];
for (const role of ['Choice', 'Recommendation', 'Reason', 'Impact', 'Reply']) {
  const clause = new RegExp(
    ` ${role}:.*?(?= (?:Choice|Recommendation|Reason|Impact|Reply):|$)`,
    'u',
  );
  const incomplete = next.replace(clause, '');
  assert.notEqual(incomplete, next);
  probes.push([`missing ${role}`, edit(original, next, incomplete), false]);
}
const rows = probes.map(([name, text, actionable]) => ({
  name,
  actionable,
  ...score(text, count),
}));
console.table(rows);
for (const policy of ['current', 'humanPrefix', 'exactAlias'] as const) {
  const valid = rows.filter(row => row.actionable && row[policy]).length;
  const falsePasses = rows.filter(row => !row.actionable && row[policy]).map(row => row.name);
  console.log(policy, { valid, falsePasses });
}
assert.deepEqual(
  rows.filter(row => !row.actionable && row.exactAlias && !row.current).map(row => row.name),
  ['contradictory Choice', 'contradictory Decided', 'wrong Reply'],
);
