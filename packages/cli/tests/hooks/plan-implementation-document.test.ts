/**
 * TXRHMD (#480): content contract for the plan-implementation phase doc and
 * the surfaces its introduction rewrites. Each assertion maps 1:1 to a
 * doc-contract scenario in features/plan-implementation-phase.feature.
 * Both the shipped template and the dogfood copy must satisfy the contract
 * (pattern: impl-plan.test.ts).
 */

import { readdirSync, readFileSync } from 'node:fs';
import nodePath from 'node:path';

import { describe, expect, it } from 'vitest';

const repoRoot = nodePath.resolve(__dirname, '../../../..');
const bddCopies = [
  nodePath.join(repoRoot, 'packages/cli/templates/skills/bdd'),
  nodePath.join(repoRoot, '.claude/skills/bdd'),
];
const planCopyDirectories = [
  ...bddCopies,
  nodePath.join(repoRoot, 'plugin/skills/bdd'),
  nodePath.join(repoRoot, 'packages/cli/codex-plugin/skills/bdd/references'),
];

function readCopies(file: string): { path: string; text: string }[] {
  return bddCopies.map(directory => {
    const path = nodePath.join(directory, file);
    return { path, text: readFileSync(path, 'utf8') };
  });
}

describe('PLAN_IMPLEMENTATION.md contract (TXRHMD)', () => {
  const planCopies = planCopyDirectories.map(directory => {
    const path = nodePath.join(directory, 'PLAN_IMPLEMENTATION.md');
    return { path, text: readFileSync(path, 'utf8') };
  });

  it('documents the single authenticated phase-stamp approval path (D1BKYA)', () => {
    for (const { path, text } of planCopies) {
      const approval = text.slice(text.indexOf('2. **Use the canonical approval boundary.**'));
      expect(approval, path).toMatch(/authenticated phase stamp/iu);
      expect(approval, path).toMatch(/no additional artifact self-stamp/iu);
      expect(approval, path).toMatch(/approved warnings.*not.*rejection/iu);
    }
  });

  it('owns the impl-plan authoring steps with all six design sections (TB1.R3)', () => {
    for (const { path, text } of planCopies) {
      expect(text, path).toContain('impl-plan.md');
      for (const section of [
        'Approach',
        'Decisions',
        'Design alignment',
        'Known deviations',
        'Doc impact',
        'Assessment triggers',
      ]) {
        expect(text, path).toContain(section);
      }
    }
  });

  it('directs consulting the architecture record before the alignment section (TB1.R4)', () => {
    for (const { path, text } of planCopies) {
      expect(text, path).toContain('paths.architecture');
    }
  });

  it('maps applicable project principles to a consequence and proof', () => {
    for (const { path, text } of planCopies) {
      expect(text, path).toContain('paths.principles');
      expect(text, path).toMatch(/applicable project principles/i);
      expect(text, path).toMatch(/consequence/i);
      expect(text, path).toMatch(/proof/i);
      expect(text, path).toMatch(/do not enumerate|not a checklist|only.*applicable/i);
    }
  });

  it('gives the independent reviewer the principles source and asks it to challenge the mapping', () => {
    for (const { path, text } of planCopies) {
      expect(text, path).toMatch(/reviewer[\s\S]*principles file/i);
      expect(text, path).toMatch(/challenge[\s\S]*applicab/i);
      expect(text, path).toMatch(/consequence[\s\S]*proof/i);
      expect(text, path).toMatch(/deviation/i);
    }
  });

  it('bounds the ADR offer to significant decisions and routine ones to the table (TB1.R4)', () => {
    for (const { path, text } of planCopies) {
      expect(text, path).toMatch(/shared structure or contracts, key quality attributes/i);
      expect(text, path).toMatch(/difficult-to-reverse constraint/i);
      expect(text, path).toMatch(/Decisions table/i);
    }
  });

  it('directs superseding a contradicted ADR rather than deviating silently (TB1.R4)', () => {
    for (const { path, text } of planCopies) {
      expect(text, path).toMatch(/supersed/i);
    }
  });

  it('places ADRs in the configured record location (TB1.R4)', () => {
    for (const { path, text } of planCopies) {
      expect(text, path).toMatch(/date-prefixed/i);
    }
  });

  it('never writes decision records into generated architecture state docs (TB1.R4)', () => {
    for (const { path, text } of planCopies) {
      expect(text, path).toMatch(/architecture\.generated\.md|generated architecture state/i);
      expect(text, path).toMatch(/never|not a destination|don't write/i);
    }
  });

  it('directs mid-flight plan updates and ADR supersession before verify (TB1.R4)', () => {
    for (const { path, text } of planCopies) {
      expect(text, path).toMatch(/during implement|mid-flight|proven wrong/i);
    }
  });

  it('records per-surface proof coverage from the spec (TB1.R6)', () => {
    for (const { path, text } of planCopies) {
      expect(text, path).toMatch(/affected surface/i);
    }
  });

  it('keys plan depth to blast radius in both directions (TB2.R1)', () => {
    for (const { path, text } of planCopies) {
      expect(text, path).toMatch(/brief plan is correct|small feature/i);
      expect(text, path).toMatch(/hard-to-reverse|cross-cutting/i);
    }
  });

  it('keeps one feature design plan with subordinate detail and significant durable records (TB2.R1)', () => {
    for (const { path, text } of planCopies) {
      expect(text, path).toMatch(/single feature design plan of record/i);
      expect(text, path).toMatch(/supporting detail cannot become a second design/i);
      expect(text, path).toMatch(/significant choices[\s\S]*durable architecture record/i);
      expect(text, path).not.toContain('design-doc-template.md');
    }
  });

  it('bounds each ADR to a lean record (TB2.R2)', () => {
    for (const { path, text } of planCopies) {
      expect(text, path).toMatch(/page or two/i);
      expect(text, path).toMatch(/mega/i);
    }
  });

  it('editorial check: deletion test + shorter-scores-no-worse (TB2.R3)', () => {
    for (const { path, text } of planCopies) {
      expect(text, path).toMatch(/deleted? without (information )?loss|deletion test/i);
      expect(text, path).toMatch(/shorter plan scores no worse/i);
    }
  });

  it('skip governs applicability, never effort or size (TB2.R3)', () => {
    for (const { path, text } of planCopies) {
      expect(text, path).toMatch(/applicability, never effort/i);
      expect(text, path).toMatch(/content-or-skip/i);
    }
  });

  it('directs architecture awareness after the ideal design, reuse-or-change (TB3.R1)', () => {
    for (const { path, text } of planCopies) {
      expect(text, path).toMatch(
        /after (sketching|designing) the ideal|ideal (approach|design) first/i,
      );
      expect(text, path).toMatch(/reuse/i);
      expect(text, path).toMatch(/sunk[- ]cost|changeable with a recorded decision/i);
    }
  });

  it('routes design through one plan and focused supporting guides (TB3.R2)', () => {
    for (const { path, text } of planCopies) {
      expect(text, path).toMatch(/single feature design plan of record/i);
      expect(text, path).toMatch(/data-architecture-guide/i);
      expect(text, path).toMatch(/testing-guide/i);
    }
  });

  it('checks relevant guides at authoring and supplies them at independent review', () => {
    for (const { path, text } of planCopies) {
      for (const guide of [
        'architecture-guide.md',
        'data-architecture-guide.md',
        'interface-contract-guide.md',
        'release-recovery-guide.md',
        'measurement-design-guide.md',
        'testing-guide.md',
      ]) {
        expect(text, path).toContain(guide);
      }
      expect(text, path).toMatch(/guide applicability and decision ownership/i);
      expect(text, path).toMatch(
        /installed testing guide.*every other guide.*bounded review context/i,
      );
      expect(text, path).toContain('testing-guide-file applicable-guide-files');
    }
  });

  it('directs a figure-it-out pass for load-bearing choices (TB3.R3)', () => {
    for (const { path, text } of planCopies) {
      expect(text, path).toMatch(/figure-it-out/i);
      expect(text, path).toMatch(/load-bearing/i);
    }
  });

  it('links an unsuccessful search to the affected recorded decision', () => {
    for (const { path, text } of planCopies) {
      expect(text, path).toMatch(/Decision informed.*exactly match.*Decision.*Recorded Decisions/i);
    }
  });

  it('surfaces relevant language skills, never the full inventory (TB3.R4)', () => {
    for (const { path, text } of planCopies) {
      expect(text, path).toMatch(/language skills?/i);
      expect(text, path).toMatch(/languages? the feature touches|feature's touched/i);
      expect(text, path).toMatch(
        /not the (repository|repo)'s full inventory|never the full inventory/i,
      );
    }
  });

  it('plans selected components against their installed documentation (TB3.R5)', () => {
    for (const { path, text } of planCopies) {
      expect(text, path).toMatch(/installed version'?s? documentation/i);
    }
  });

  it('human handoff only after the independent review passes; elicit anytime (NTB2.R1)', () => {
    for (const { path, text } of planCopies) {
      expect(text, path).toMatch(/independent review/i);
      expect(text, path).toMatch(/only after|before any human/i);
      expect(text, path).toMatch(/elicit|only the user (has|knows)/i);
    }
  });

  it('designApprovalGate: default autonomous, enabled waits post-review (NTB2.R2)', () => {
    for (const { path, text } of planCopies) {
      expect(text, path).toContain('designApprovalGate');
      expect(text, path).toMatch(/absent or off|default(s)? (to )?(off|autonomous)/i);
    }
  });

  it('headless sessions record pending approval and surface the plan (NTB2.R3)', () => {
    for (const { path, text } of planCopies) {
      expect(text, path).toMatch(/without an interactive user|headless/i);
      expect(text, path).toMatch(/work log/i);
      expect(text, path).toMatch(/reviewable output|PR description|session summary/i);
    }
  });

  it('carries no interactive-only dependencies and defines headless gate behavior (SM1.R4)', () => {
    for (const { path, text } of planCopies) {
      expect(text, path).not.toMatch(/^!`/m); // no bash auto-expansion lines
      expect(text, path).toMatch(/Cursor Cloud/i); // stop-hook caveat noted
    }
  });
});

describe('surfaces rewritten by the phase introduction (TXRHMD)', () => {
  it('scenario-gate exit no longer directs impl-plan authoring; advance targets plan-implementation (TB1.R3)', () => {
    for (const { path, text } of readCopies('SCENARIO_GATE.md')) {
      expect(text, path).not.toMatch(/Write `?impl-plan\.md`?/);
      expect(text, path).toContain('phase: plan-implementation');
    }
  });

  /** Assert a literal appears nowhere under the given shipped roots. */
  function expectNoShippedSurfaceMatches(literal: string, roots: string[]): void {
    for (const root of roots) {
      const matches = readdirSync(nodePath.join(repoRoot, root), {
        recursive: true,
        withFileTypes: true,
      })
        .filter(entry => entry.isFile())
        .map(entry => nodePath.join(entry.parentPath, entry.name))
        .filter(path => readFileSync(path, 'utf8').includes(literal));
      expect(matches, `"${literal}" under ${root}: ${matches.join(', ')}`).toEqual([]);
    }
  }

  it('no shipped surface still says "authored at scenario-gate exit" (TB1.R3)', () => {
    // Template tree + dogfood skills + hook sources: the grep scenario.
    expectNoShippedSurfaceMatches('authored at scenario-gate exit', [
      'packages/cli/templates',
      '.claude/skills',
      '.safeword/hooks',
      '.safeword/templates',
      'packages/cli/src',
    ]);
  });

  it('no shipped surface keeps a six-phase adjacency (scenario-gate directly to implement)', () => {
    const roots = ['packages/cli/templates', '.claude/skills', '.safeword/templates'];
    expectNoShippedSurfaceMatches('scenario-gate | implement', roots);
    expectNoShippedSurfaceMatches('scenario-gate → implement', roots);
  });

  it('resume + phase-file tables route plan-implementation to PLAN_IMPLEMENTATION.md (TB1.R2)', () => {
    for (const { path, text } of readCopies('SKILL.md')) {
      expect(text, path).toContain('PLAN_IMPLEMENTATION.md');
      expect(text, path).toMatch(/plan-implementation.*PLAN_IMPLEMENTATION\.md/s);
      expect(text, path).toMatch(
        /intake \| define-behavior \| scenario-gate \| plan-implementation \| plan-execution \| implement \| verify \| done/,
      );
    }
  });

  it('splitting checkpoint moves to plan-implementation; children restart there (SM1.R1)', () => {
    for (const { path, text } of readCopies('SPLITTING.md')) {
      expect(text, path).toMatch(/plan-implementation/);
    }
  });

  it('DISCOVERY planning note points at the plan-implementation phase', () => {
    for (const { path, text } of readCopies('DISCOVERY.md')) {
      expect(text, path).not.toContain('happens at the scenario-gate exit');
      expect(text, path).toContain('plan-implementation');
    }
  });

  it('TDD entry names the plan-implementation phase as the plan author', () => {
    for (const { path, text } of readCopies('TDD.md')) {
      expect(text, path).not.toContain('written at scenario-gate exit');
      expect(text, path).toContain('plan-implementation');
    }
  });
});

describe('record + public docs (TXRHMD slices 6-7)', () => {
  it('the older BDD decision identifies its superseding planning phase (SM1.R3)', () => {
    const text = readFileSync(
      nodePath.join(
        repoRoot,
        '.project/architecture/bdd-as-a-solo-agent-adaptation-of-the-three-practice-model-retire-decomposition-phase.md',
      ),
      'utf8',
    );
    expect(text).toMatch(/plan-implementation/);
    expect(text).toMatch(/[Ss]uperseded by/);
  });

  it('the website flow enumeration names the planning phase', () => {
    const text = readFileSync(
      nodePath.join(repoRoot, 'packages/website/src/content/docs/reference/hooks-and-skills.mdx'),
      'utf8',
    );
    expect(text).toMatch(/[Pp]lan[- ][Ii]mplementation/);
  });

  it('the config reference documents designApprovalGate defaulting to off (NTB2.R2)', () => {
    const text = readFileSync(
      nodePath.join(repoRoot, 'packages/website/src/content/docs/reference/configuration.mdx'),
      'utf8',
    );
    expect(text).toContain('designApprovalGate');
    expect(text).toMatch(/default.*off|off.*default|autonomous/i);
  });
});
