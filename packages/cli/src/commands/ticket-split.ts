import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, unlinkSync } from 'node:fs';
import path from 'node:path';

import { type CliResult, createResult } from '../cli-protocol/result.js';
import { withFileLock } from '../review/job.js';
import {
  contents,
  publish,
  recoverCapture,
  removeEmpty,
  safePath,
  SplitConflict,
  update,
} from '../ticket-split/files.js';
import {
  type ChildFiles,
  prepareSplit,
  reviewChildren,
  type Split,
} from '../ticket-split/prepare.js';
import { parseSplitPlan, type SplitChild } from '../ticket-split/rules.js';
import { readTicketBridgeConfig } from '../tracker-sync/config.js';
import { resolveNamespaceRoot } from '../utils/configured-paths.js';
import { collectExecutableFeatureDirectories } from '../utils/feature-source.js';
import { resolveTicketDirectory } from '../utils/product-plan-contract.js';
import { parseTicketMetadata } from '../utils/ticket-metadata.js';

interface Identity {
  parent: string;
  plan: SplitChild[];
  request: string;
  slug: string;
}

function childTargets(
  parent: string,
  source: string,
  child: ChildFiles,
  slug: string | undefined,
): string[] {
  if (
    !/^[\dA-HJKMNP-TV-Z]{6}$/u.test(child.id) ||
    child.slug !== slug ||
    child.folder !== path.join(path.dirname(parent), `${child.id}-${child.slug}`) ||
    child.feature !== path.join(path.dirname(source), `${child.slug}.feature`)
  )
    throw new Error('Unexpected child identity in pending split.');
  return [
    child.feature,
    ...['ticket.md', 'spec.md', 'test-definitions.md', 'dimensions.md'].map(
      name => `${child.folder}/${name}`,
    ),
  ];
}
function validateReceipt(
  cwd: string,
  split: Split,
  { parent, plan, request, slug }: Identity,
): void {
  const source = safePath(cwd, split.source);
  const inLane = collectExecutableFeatureDirectories(cwd).some(dir => {
    const relative = path.relative(dir, source);
    return relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
  });
  if (
    !inLane ||
    path.basename(source) !== `${slug}.feature` ||
    split.request !== request ||
    split.parent !== parent ||
    split.children.length !== plan.length
  )
    throw new Error('Pending split does not match the approved request or feature lane.');
  const allowed = new Set([
    split.source,
    `${parent}/ticket.md`,
    `${parent}/test-definitions.md`,
    `${parent}/test-definitions-before-split.md`,
    ...split.children.flatMap((child, i) =>
      childTargets(parent, split.source, child, plan[i]?.slug),
    ),
  ]);
  for (const change of split.changes) {
    if (!allowed.delete(change.file)) throw new Error('Unexpected write in pending split.');
  }
}

function parentIdentity(cwd: string, parent: string, pending: Split | undefined, id: string) {
  const ticketFile = `${parent}/ticket.md`;
  const original = pending?.inputs[ticketFile] ?? readFileSync(safePath(cwd, ticketFile), 'utf8');
  const { metadata } = parseTicketMetadata(original);
  if (metadata.id !== id) throw new Error('Ticket folder and ID disagree.');
  return metadata;
}

function execute(cwd: string, id: string, plan: SplitChild[], journal: string): CliResult {
  const request = createHash('sha256')
    .update(JSON.stringify([id, plan]))
    .digest('hex');
  const directory = resolveTicketDirectory(cwd, id);
  if (!directory) throw new Error(`Unknown parent ticket ${id}`);
  const parent = path.relative(cwd, directory);
  const journalText = contents(journal);
  const pending: Split | undefined = journalText === null ? undefined : JSON.parse(journalText);
  const metadata = parentIdentity(cwd, parent, pending, id);
  if (!pending && metadata.type === 'epic' && metadata.split_request === request) {
    return createResult({
      state: 'healthy',
      findings: [
        {
          code: 'SPLIT_ALREADY_APPLIED',
          message: `The approved split was already applied to ${id}.`,
          severity: 'info',
        },
      ],
      data: { command: 'ticket split', children: metadata.children },
    });
  }
  const split = pending ?? prepareSplit(cwd, parent, request, plan);
  validateReceipt(cwd, split, {
    parent,
    plan,
    request,
    slug:
      typeof metadata.slug === 'string'
        ? metadata.slug
        : path.basename(directory).slice(id.length + 1),
  });
  if (!pending) {
    checkInputs(cwd, split, 'before');
    publish(journal, JSON.stringify(split), true);
  }
  return applySplit(cwd, split, journal, Boolean(pending));
}

function checkInputs(cwd: string, split: Split, state: 'before' | 'resume' | 'after'): void {
  const changing = new Set(split.changes.map(c => c.file));
  for (const [file, value] of Object.entries(split.inputs)) {
    if (!changing.has(file) && contents(safePath(cwd, file)) !== value)
      throw new Error(`Split input changed: ${file}`);
  }
  for (const c of split.changes) {
    const current = contents(safePath(cwd, c.file));
    const matchesOriginal = state !== 'after' && current === c.before;
    const matchesResult = state !== 'before' && current === c.after;
    if (!matchesOriginal && !matchesResult)
      throw new Error(`Split would replace another edit at ${c.file}`);
  }
}

function effectKind(change: { before: string | null; after: string | null }): string {
  if (change.after === null) return 'delete';
  return change.before === null ? 'create' : 'update';
}

// Restore every file we still own, even if someone edited a different one during publication.
function restoreSplit(cwd: string, split: Split, scratch: string): void {
  const conflicts: string[] = [];
  for (const change of split.changes.toReversed()) {
    try {
      recoverCapture(cwd, change, scratch);
      update(cwd, change, scratch, true);
    } catch (error) {
      conflicts.push(error instanceof Error ? error.message : String(error));
    }
  }
  for (const child of split.children) removeEmpty(safePath(cwd, child.folder));
  if (conflicts.length > 0)
    throw new SplitConflict(`Split recovery is pending. ${conflicts.join(' ')}`);
}

function applySplit(cwd: string, split: Split, journal: string, resuming: boolean): CliResult {
  const scratch = safePath(cwd, `${path.relative(cwd, journal)}.work`);
  const discardJournal = () => {
    rmSync(scratch, { recursive: true });
    unlinkSync(journal);
  };
  mkdirSync(scratch, { recursive: true });
  try {
    if (resuming) {
      for (const change of split.changes) recoverCapture(cwd, change, scratch);
      checkInputs(cwd, split, 'resume');
    }
    for (const change of split.changes) update(cwd, change, scratch);
    checkInputs(cwd, split, 'after');
    reviewChildren(cwd, split);
  } catch (error) {
    restoreSplit(cwd, split, scratch);
    discardJournal();
    throw error;
  }
  discardJournal();
  return createResult({
    state: 'changed',
    findings: split.children.map(child => ({
      code: 'SPLIT_CHILD_READY',
      severity: 'info',
      message: `${child.id} (${child.slug}) is ready for scenario review.`,
    })),
    data: { command: 'ticket split', children: split.children.map(c => c.id) },
    effects: {
      files: split.changes.map(c => ({
        kind: effectKind(c),
        target: c.file,
      })),
    },
  });
}

export function splitTicketResult(root: string, id: string, file: string): CliResult {
  let journal: string | undefined;
  try {
    if (!/^[\w.-]+$/u.test(id) || id === '.' || id === '..') throw new Error('Invalid ticket ID.');
    const cwd = realpathSync(root);
    if (readTicketBridgeConfig(cwd).provider !== 'none')
      throw new Error(
        'This split requires local ticket identities; the configured tracker needs its own split workflow.',
      );
    const planBytes = readFileSync(path.resolve(cwd, file), 'utf8');
    const plan = parseSplitPlan(JSON.parse(planBytes));
    const relative = path.relative(
      cwd,
      path.join(resolveNamespaceRoot(cwd), 'tmp', 'ticket-splits'),
    );
    const state = safePath(cwd, relative);
    mkdirSync(state, { recursive: true, mode: 0o700 });
    journal = safePath(cwd, path.join(relative, `${id}.json`));
    const receipt = journal;
    return withFileLock(safePath(cwd, path.join(relative, 'write.lock')), () =>
      execute(cwd, id, plan, receipt),
    );
  } catch (error) {
    const pending = journal !== undefined && existsSync(journal);
    return createResult({
      state: 'failed',
      changed: pending,
      errors: [
        {
          code: 'TICKET_SPLIT_FAILED',
          message: error instanceof Error ? error.message : String(error),
          retryable: pending && !(error instanceof SplitConflict),
        },
      ],
    });
  }
}
