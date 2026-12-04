/* eslint-disable unicorn/no-null -- The durable JSON journal represents an absent file with null. */
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { stringify } from 'yaml';

import { prepareReviewPacket } from '../review/packet.js';
import {
  resolveConfiguredLaneDirectory,
  resolveConfiguredPath,
} from '../utils/configured-paths.js';
import { collectExecutableFeatureFiles, findFeatureSourcePath } from '../utils/feature-source.js';
import { cryptoIdMinter } from '../utils/id-minter.js';
import { resolveParentContract, resolveTicketDirectory } from '../utils/product-plan-contract.js';
import { parseTicketMetadata } from '../utils/ticket-metadata.js';
import { createTicket } from '../utils/ticket-writer.js';
import { type Change, contents, publish, safePath } from './files.js';
import { approvedRules, type SplitChild } from './rules.js';

export interface ChildFiles {
  id: string;
  slug: string;
  folder: string;
  feature: string;
}
export interface Split {
  request: string;
  parent: string;
  source: string;
  children: ChildFiles[];
  changes: Change[];
  inputs: Record<string, string | null>;
}

function render(metadata: Record<string, unknown>, body: string): string {
  return `---\n${stringify(metadata)}---\n${body}`;
}
const knowledge = ['principles', 'personas', 'surfaces'] as const;
export function reviewChildren(cwd: string, split: Split): void {
  for (const child of split.children) {
    const context = [
      `${child.folder}/spec.md`,
      `${child.folder}/ticket.md`,
      `${split.parent}/spec.md`,
      `${child.folder}/dimensions.md`,
      ...knowledge.map(key => path.relative(cwd, resolveConfiguredPath(cwd, key))),
    ].filter(file => existsSync(safePath(cwd, file)));
    prepareReviewPacket(cwd, 'scenario-gate', [child.feature], context).cleanup();
  }
}

function stageConfig(
  cwd: string,
  stage: string,
  parent: string,
  read: (file: string) => string,
  readOptional: (file: string) => string | null,
): void {
  const configFile = '.safeword/config.json';
  const configText = readOptional(configFile);

  const config = JSON.parse(configText ?? '{}');
  const paths = { ...config.paths, projectRoot: path.dirname(path.dirname(parent)) };
  for (const key of knowledge) {
    const file = path.relative(cwd, resolveConfiguredPath(cwd, key));
    paths[key] = file;
    publish(safePath(stage, file), read(file), false);
  }
  const lane = resolveConfiguredLaneDirectory(cwd, 'features');
  if (lane) paths.features = path.relative(cwd, lane);
  publish(safePath(stage, configFile), JSON.stringify({ ...config, paths }), true);
}

function parentFeature(cwd: string, parent: string): string {
  const sourcePath = findFeatureSourcePath(cwd, path.basename(parent));
  if (!sourcePath || collectExecutableFeatureFiles(cwd, path.basename(sourcePath)).length !== 1)
    throw new Error('Expected one saved feature source for the parent.');
  return path.relative(cwd, sourcePath);
}

export function prepareSplit(
  cwd: string,
  parent: string,
  request: string,
  children: SplitChild[],
): Split {
  const stage = mkdtempSync(path.join(tmpdir(), 'safeword-split-'));
  try {
    const inputs: Record<string, string | null> = {};
    const read = (file: string): string => {
      const content = readFileSync(safePath(cwd, file), 'utf8');
      inputs[file] = content;
      return content;
    };
    const readOptional = (file: string) => {
      const value = contents(safePath(cwd, file));
      inputs[file] = value;
      return value;
    };
    const ticketFile = `${parent}/ticket.md`;
    const ticketBytes = read(ticketFile);
    const ticket = parseTicketMetadata(ticketBytes);
    const id = ticket.metadata.id;
    if (
      typeof id !== 'string' ||
      ticket.metadata.type !== 'feature' ||
      ticket.metadata.phase !== 'define-behavior' ||
      ticket.metadata.parent
    )
      throw new Error('Start with a standalone feature in Define Behavior.');
    const spec = read(`${parent}/spec.md`);
    const source = parentFeature(cwd, parent);
    const ledgerFile = `${parent}/test-definitions.md`;
    const dimensionsFile = `${parent}/dimensions.md`;
    const dimensions = readOptional(dimensionsFile);
    const featureBytes = read(source);
    const ledgerBytes = read(ledgerFile);
    const contentFor = approvedRules(featureBytes, ledgerBytes, spec, children);
    stageConfig(cwd, stage, parent, read, readOptional);
    publish(safePath(stage, `${parent}/spec.md`), spec, true);
    const epic = { ...ticket.metadata };
    delete epic.phase;
    delete epic.phase_anchors;
    const parentText = (ids: string[]) =>
      render(
        {
          ...epic,
          type: 'epic',
          product_plan_contract: 'v1',
          children: ids,
          split_request: request,
        },
        `${ticket.body}\n- Owner approved splitting this feature into ${children
          .map(c => c.slug)
          .join(', ')}.\n`,
      );
    publish(safePath(stage, ticketFile), parentText([]), true);
    const split: Split = { request, parent, source, inputs, children: [], changes: [] };
    for (const child of children) {
      if (collectExecutableFeatureFiles(cwd, `${child.slug}.feature`).length > 0)
        throw new Error(`Feature slug already in use: ${child.slug}`);
      const contract = resolveParentContract(stage, id, child.parentJob, child.milestone);
      const result = createTicket(stage, cryptoIdMinter(), {
        ...child,
        type: 'feature',
        parent: id,
        title: child.slug,
        goal: child.slug,
      });
      if (resolveTicketDirectory(cwd, result.id))
        throw new Error('Child ID already in use. Retry the split.');
      const folder = path.relative(stage, result.folderPath);
      const feature = path.join(path.dirname(source), `${child.slug}.feature`);
      const authored = contentFor(child, result.id, feature);
      const document = parseTicketMetadata(readFileSync(result.ticketPath, 'utf8'));
      const fields = {
        ...document.metadata,
        phase: 'scenario-gate',
        phase_anchors: [{ 'scenario-gate': feature }],
        scope: child.rules.map(rule => authored.replace(rule)),
        out_of_scope: ticket.metadata.out_of_scope,
        done_when: [`All ${authored.titles.length} approved scenarios in ${feature} pass.`],
        parent_contract_digest: contract.digest,
      };
      const template = readFileSync(path.join(result.folderPath, 'spec.md'), 'utf8');
      const specBody = `${template.slice(
        0,
        template.indexOf('## Contribution'),
      )}## Contribution\n\n${child.slug}\n\n## Rules\n\n${authored.rules}\n\n${
        authored.surfaces
      }\n`;
      const outputs: Record<string, string> = {
        [`${folder}/ticket.md`]: render(fields, document.body),
        [`${folder}/spec.md`]: specBody,
        [`${folder}/test-definitions.md`]: authored.definitions,
        [feature]: authored.gherkin,
      };
      if (dimensions !== null) outputs[`${folder}/dimensions.md`] = authored.replace(dimensions);
      for (const [file, value] of Object.entries(outputs)) {
        publish(safePath(stage, file), value, false);
        split.changes.push({ file, before: null, after: value });
      }
      split.children.push({ folder, feature, id: result.id, slug: child.slug });
    }
    const promoted = parentText(split.children.map(c => c.id));
    publish(safePath(stage, ticketFile), promoted, false);
    reviewChildren(stage, split);
    const mode = (file: string) => statSync(safePath(cwd, file)).mode & 0o777;
    split.changes.push(
      {
        file: `${parent}/test-definitions-before-split.md`,
        before: null,
        after: ledgerBytes,
        mode: mode(ledgerFile),
      },
      { file: source, before: featureBytes, after: null, mode: mode(source) },
      { file: ledgerFile, before: ledgerBytes, after: null, mode: mode(ledgerFile) },
      { file: ticketFile, before: ticketBytes, after: promoted, mode: mode(ticketFile) },
    );
    return split;
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}
