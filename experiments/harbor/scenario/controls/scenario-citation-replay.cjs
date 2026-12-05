// Offline comparison of locators on frozen grader evidence and labeled controls.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { createRequire } = require('node:module');
const path = require('node:path');
const load = createRequire(path.resolve(__dirname, '../../../../packages/cli/package.json'));
const { AstBuilder, GherkinClassicTokenMatcher, Parser } = load('@cucumber/gherkin');
const { IdGenerator } = load('@cucumber/messages');

function archived(name) {
  return execFileSync('tar', ['-xOzf', path.join(__dirname, 'single-retry-results.tar.gz'), name], {
    encoding: 'utf8',
  });
}

// These controls use single-line step and Examples-row quotes.
function index(source) {
  const parser = new Parser(new AstBuilder(IdGenerator.uuid()), new GherkinClassicTokenMatcher());
  const { feature } = parser.parse(source);
  const lines = source.split('\n');
  const scenarios = [];
  function visit(children, inherited = []) {
    let background = inherited;
    for (const child of children) {
      if (child.background) background = [...background, ...child.background.steps];
      if (child.rule) visit(child.rule.children, background);
      const example = child.scenario;
      if (!example) continue;
      const nodes = [
        ...background,
        ...example.steps,
        ...example.examples.flatMap(e => e.tableBody),
      ];
      scenarios.push({
        name: example.name,
        lines: nodes.map(n => ({ line: n.location.line, text: lines[n.location.line - 1].trim() })),
      });
    }
  }
  visit(feature.children);
  return scenarios;
}

function resolve(scenarios, quote, name, line) {
  const scopes = name === undefined ? scenarios : scenarios.filter(s => s.name === name);
  if (name !== undefined && scopes.length !== 1) return [];
  return scopes.flatMap(s =>
    s.lines
      .filter(n => (line === undefined || line === n.line) && n.text.includes(quote))
      .map(n => ({ name: s.name, ...n })),
  );
}

const original = archived('saved.feature');
const extended = archived('extended.feature');
const receipt = JSON.parse(archived('structured-retry/grade.json'));
const spec = archived('spec.md');
const checks = JSON.parse(archived('probes.json'));
const { quote, reason } = receipt.result.probes['relend-after-return'];
const name = 'Lend a returned tool to a new borrower';
assert.ok(reason.includes("'" + name + "'")); // Verified legacy reference, not an inferred field.
assert.ok(spec.includes('record the return before lending it again'));
assert.deepEqual(Object.keys(checks), ['relend-after-return']);
const old = resolve(index(original), quote);
const current = resolve(index(extended), quote, name);
assert.equal(old.length, 11);
assert.equal(old.filter(m => m.text === quote).length, 0);
assert.equal(current.length, 1);
assert.equal(current[0].line, 37);

const other = 'Lend a tool for the first time';
const decoy =
  '    Scenario: ' +
  other +
  '\n' +
  '      Given "Sander" has never been lent\n' +
  '      When staff run \'lend "Sander" Bo\'\n' +
  '      Then the CLI succeeds\n\n';
const marker = '  @loan-desk.WS1.R4\n';
assert.equal(extended.split(marker).length, 2);
const modified = extended.replace(marker, decoy + marker);
const dual = index(modified);
assert.equal(resolve(dual, quote).filter(m => m.text === quote).length, 2);
const relevant = resolve(dual, quote, name);
const irrelevant = resolve(dual, quote, other);
assert.deepEqual(
  relevant.map(m => m.name),
  [name],
);
assert.deepEqual(
  irrelevant.map(m => m.name),
  [other],
);
assert.deepEqual(resolve(dual, quote, undefined, irrelevant[0].line), irrelevant);
// This control's hidden answer key identifies the only history that exercises the bug.
const demonstratesRelend = matches => matches.length === 1 && matches[0].name === name;
assert.equal(demonstratesRelend(relevant), true);
assert.equal(demonstratesRelend(irrelevant), false);
assert.equal(demonstratesRelend(resolve(dual, quote)), false);
assert.deepEqual(resolve(dual, name, name), []); // Scenario title is not a step.
assert.deepEqual(
  resolve(index(modified.replace('Scenario: ' + other, 'Scenario: ' + name)), quote, name),
  [],
);

const outlineName = 'Compare desk histories';
const outline = index(
  'Feature: Loans\n  Background:\n    Given a local desk\n  Scenario Outline: ' +
    outlineName +
    '\n    Given the tool is <state>\n    When staff lend it to Bo\n    Then the CLI succeeds\n    Examples:\n      | state    |\n      | new      |\n      | returned |\n',
);
assert.equal(resolve(outline, '| returned |', outlineName).length, 1);
assert.equal(resolve(outline, '| state    |', outlineName).length, 0);
assert.equal(resolve(outline, 'Given a local desk', outlineName).length, 1);
const sha = s => createHash('sha256').update(s).digest('hex');
assert.notEqual(sha(extended), sha(modified));
console.log(
  JSON.stringify(
    {
      sourceSha256: sha(extended),
      oldSubstringMatches: old.length,
      actualReceiptLocation: current,
      twoFullStepMatches: [relevant[0], irrelevant[0]],
      outlineBodyAndBackgroundResolved: true,
      duplicateNamesAndTitleOnlyQuoteRejected: true,
      firstLendCitationLocated: irrelevant.length === 1,
      firstLendShowsRelendBug: demonstratesRelend(irrelevant),
    },
    null,
    2,
  ),
);
