import type { Rule } from '@cucumber/messages';

import { parseFeature, parseFeatureScenarios } from '../utils/gherkin-feature.js';
import { computeSkipMask } from '../utils/markdown-sections.js';
import { normalizeSlug } from '../utils/slug.js';
import { parseScenarios } from '../utils/test-skeleton.js';

export interface SplitChild {
  slug: string;
  parentJob: string;
  milestone: string;
  rules: string[];
}

function planIdentifier(value: unknown): value is string {
  return typeof value === 'string' && /^[\w.-]+$/u.test(value);
}
export function parseSplitPlan(value: unknown): SplitChild[] {
  if (!Array.isArray(value) || value.length < 2)
    throw new Error('Assign the approved rules to at least two child tickets.');
  const children = value.map((item: unknown) => {
    if (typeof item !== 'object' || item === null)
      throw new Error('Expected a child ticket definition.');
    const { slug, parentJob, milestone, rules } = item as Record<string, unknown>;
    if (
      typeof slug !== 'string' ||
      normalizeSlug(slug) !== slug ||
      !planIdentifier(parentJob) ||
      !planIdentifier(milestone) ||
      !Array.isArray(rules) ||
      rules.length === 0 ||
      !rules.every(
        (id: unknown): id is string =>
          typeof id === 'string' &&
          id.startsWith(`${parentJob}.`) &&
          /^R\d+$/u.test(id.slice(parentJob.length + 1)),
      )
    )
      throw new Error(
        'Each child needs a unique kebab-case slug, approved parentJob, milestone, and its numbered rule IDs.',
      );
    return { slug, parentJob, milestone, rules };
  });
  if (new Set(children.map(c => c.slug)).size !== children.length)
    throw new Error('Duplicate child slug.');
  return children;
}

function sectionEnd(lines: string[], skipped: boolean[], i: number): number {
  const depth = (lines[i] ?? '').indexOf(' ');
  let end = i + 1;
  while (end < lines.length) {
    const nextDepth = /^(#{1,6})\s/u.exec(lines[end] ?? '')?.[1]?.length;
    if (skipped[end] === false && nextDepth !== undefined && nextDepth <= depth) break;
    end++;
  }
  return end;
}

function headingBlocks(content: string, heading: RegExp): Map<string, string> {
  const lines = content.split('\n');
  const skipped = computeSkipMask(lines);
  const found = new Map<string, string>();
  for (const [i, line] of lines.entries()) {
    if (skipped[i] === true) continue;
    const match = heading.exec(line);
    if (!match?.[1]) continue;
    if (found.has(match[1])) throw new Error(`Ambiguous heading for ${match[1]}`);
    const end = sectionEnd(lines, skipped, i);
    found.set(match[1], lines.slice(i, end).join('\n').trimEnd());
  }
  return found;
}

function validateAssignments(
  children: SplitChild[],
  blocks: Map<string | undefined, string>,
  specRules: Map<string, string>,
  ledgerRules: Map<string, string>,
): void {
  const assigned = children.flatMap(c => c.rules);
  if (
    new Set(assigned).size !== assigned.length ||
    assigned.length !== blocks.size ||
    assigned.some(id => !blocks.has(id))
  )
    throw new Error('Assign every saved Gherkin Rule exactly once.');
  for (const sections of [specRules, ledgerRules]) {
    if (sections.size !== assigned.length || assigned.some(id => !sections.has(id)))
      throw new Error('The approved feature, spec and test ledger must name the same rules.');
  }
}

function ruleReferenceLines(rule: Rule): number[] {
  const references = [rule.location.line, ...rule.tags.map(t => t.location.line)];
  for (const { scenario } of rule.children) {
    if (!scenario) continue;
    references.push(...scenario.tags.map(t => t.location.line));
    for (const examples of scenario.examples)
      references.push(...examples.tags.map(t => t.location.line));
  }
  return references;
}

// Only edit lines the Gherkin parser identified as tags or rule headings.
// A doc string may itself contain examples of both.
function bindFeature(source: string, childId: string, replace: (text: string) => string): string {
  const ast = parseFeature(source).feature;
  if (!ast) throw new Error('Missing child feature.');
  const references = ast.tags.map(t => t.location.line);
  for (const { rule } of ast.children) {
    if (!rule) continue;
    references.push(...ruleReferenceLines(rule));
  }
  const lines = source.split('\n');
  const referencedLines = new Set(references);
  for (const line of referencedLines) {
    const previous = lines[line - 1] ?? '';
    lines[line - 1] = replace(previous).replaceAll(/@spec:[\w.-]+/gu, () => `@spec:${childId}`);
  }
  return lines.join('\n');
}

export function approvedRules(
  feature: string,
  ledger: string,
  spec: string,
  children: SplitChild[],
) {
  const ast = parseFeature(feature).feature;
  if (!ast || ast.children.some(child => child.scenario))
    throw new Error('Assign every scenario to a numbered Gherkin Rule before splitting.');
  const lines = feature.split('\n');
  const rules = ast.children.flatMap(child => (child.rule ? [child.rule] : []));
  const start = (rule: (typeof rules)[number]) =>
    Math.min(rule.location.line, ...rule.tags.map(t => t.location.line)) - 1;
  const first = rules[0];
  if (!first) throw new Error('No approved Gherkin Rules found.');
  const header = lines.slice(0, start(first));
  const blocks = new Map(
    rules.map((rule, i) => {
      const next = rules[i + 1];
      return [
        rule.name.split(/\s/u, 1)[0],
        lines
          .slice(start(rule), next ? start(next) : lines.length)
          .join('\n')
          .trimEnd(),
      ];
    }),
  );
  if (blocks.size !== rules.length) throw new Error('Duplicate Gherkin Rule identifier.');
  const specRules = headingBlocks(spec, /^####\s+([\w.-]+\.R\d+)(?:\s|$)/u);
  const ledgerRules = headingBlocks(ledger, /^## Rule:\s+([\w.-]+\.R\d+)(?:\s|$)/u);
  validateAssignments(children, blocks, specRules, ledgerRules);
  const surfaces = headingBlocks(spec, /^## (Surfaces)\s*$/u).get('Surfaces') ?? '';
  return (child: SplitChild, id: string, file: string) => {
    const lineage = new Map(
      child.rules.map((rule, index) => [rule, `${child.parentJob}.${id}.R${index + 1}`]),
    );
    const replace = (text: string) =>
      text.replaceAll(/[\w.-]+/gu, token => lineage.get(token) ?? token);
    const collect = (sections: Map<string | undefined, string>) =>
      child.rules.map(rule => sections.get(rule)).join('\n\n');
    // Change identifiers in tags and rule headings only. Example data and steps are approved text.
    const rekey = (text: string) => {
      const rows = text.split('\n');
      const skip = computeSkipMask(rows);
      return rows
        .map((row, i) =>
          skip[i] === false && /^(?:## Rule:|#### )/u.test(row) ? replace(row) : row,
        )
        .join('\n');
    };
    const featureHeader = [...header];
    const featureLine = header[ast.location.line - 1] ?? '';
    featureHeader[ast.location.line - 1] =
      `${featureLine.slice(0, featureLine.indexOf(':') + 1)} ${child.slug}`;
    const gherkin = bindFeature(
      `${featureHeader.join('\n').trimEnd()}\n\n${collect(blocks)}\n`,
      id,
      replace,
    );
    const definitions = `# Test Definitions: ${child.slug}\n\nFeature source: \`${
      file
    }\`\n\n${rekey(collect(ledgerRules))}\n`;
    const scenarios = parseFeatureScenarios(gherkin);
    const titles = scenarios.map(s => s.title);
    const ruleTitles = (entries: { rule: string; title: string }[]) =>
      entries
        .map(s => JSON.stringify([s.rule.split(/\s/u, 1)[0], s.title]))
        .toSorted((a, b) => a.localeCompare(b));
    if (
      titles.length === 0 ||
      JSON.stringify(ruleTitles(scenarios)) !==
        JSON.stringify(ruleTitles(parseScenarios(definitions)))
    )
      throw new Error(
        `Scenario titles must match their test ledger under each Rule in ${child.slug}`,
      );
    return { gherkin, definitions, titles, rules: rekey(collect(specRules)), surfaces, replace };
  };
}
