/** Replay saved features and progress ledgers with the production parsers. */
import { readFileSync } from 'node:fs';
import {
  parseFeature,
  parseFeatureScenarios,
} from '../../../packages/cli/src/utils/gherkin-feature.ts';
import { parseScenarios } from '../../../packages/cli/src/utils/test-skeleton.ts';

interface SavedFixture {
  feature: string;
  path: string;
  ledgers: Record<string, string>;
}

const fixtures = JSON.parse(readFileSync(0, 'utf8')) as SavedFixture[];
const rows = fixtures.flatMap(({ feature, path, ledgers }) => {
  const expected = (parseFeature(feature).feature?.children ?? []).flatMap(({ rule }) =>
    (rule?.children ?? []).flatMap(({ scenario }) =>
      scenario ? [JSON.stringify([rule?.name, scenario.name])] : [],
    ),
  );
  const examples = parseFeatureScenarios(feature).length;
  if (!expected.length || examples < expected.length)
    throw new Error('Missing approved feature cases');
  return Object.entries(ledgers).map(([lane, text]) => {
    const pairs = parseScenarios(text).map(({ rule, title }) => JSON.stringify([rule, title]));
    const paths = text.split('\n').filter(line => line.startsWith('Feature source:'));
    return {
      lane,
      expected: expected.length,
      examples,
      recognized: pairs.length,
      exact: expected.filter(p => pairs.includes(p)).length,
      exactPath: paths.length === 1 && paths[0] === 'Feature source: `' + path + '`',
    };
  });
});
process.stdout.write(JSON.stringify(rows));
