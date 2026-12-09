import type { CommandInvocation } from '../cli-protocol/handler.js';
import { createResult, invalidOperand } from '../cli-protocol/result.js';
import { currentAttempts, includeWithdrawnSubjects, submitCoverage } from './coverage-attempt.js';
import {
  committedAbsence,
  type DeletedContext,
  deletedContext,
} from './coverage-deleted-context.js';
import { finishCoverage, verifyCoverage } from './coverage-finish.js';
import { boundedPortions } from './coverage-follow-up.js';
import { continuesDispatch, coverageDigest, coverageInventory } from './coverage-inventory.js';
import {
  type Attempts,
  coverageStatus,
  currentSubjectMatcher,
  type Inventory,
} from './coverage-status.js';
import { readReviewPolicy } from './policy.js';

type Subject = Inventory['subjects'][number];
type Matches = ReturnType<typeof currentSubjectMatcher>;

function rejectedAttempt(attempts: Attempts, id: unknown, context: string[]) {
  const entry = attempts.find(item => item.attempt.id === id);
  if (!entry?.findings) throw new Error('Select a registered review that requested changes');
  const findings = [...entry.findings];
  const visited = new Set([entry.attempt.id]);
  let current = entry;
  for (;;) {
    if (current.attempt.context.some(file => !context.includes(file)))
      throw new Error(
        `Include the original supporting files with --context: ${current.attempt.context.join(', ')}`,
      );
    if (!current.attempt.followUp) break;
    const parent = attempts.find(row => row.attempt.id === current.attempt.followUp);
    if (!parent?.findings || visited.has(parent.attempt.id))
      throw new Error('The complete original rejection history cannot be verified');
    visited.add(parent.attempt.id);
    findings.push(`Earlier rejection ${parent.attempt.id}`, ...parent.findings);
    current = parent;
  }
  return {
    id: entry.attempt.id,
    findings,
    ancestors: [...visited].slice(1),
    subjects: entry.attempt.subjects,
  };
}

type Rejection = NonNullable<ReturnType<typeof rejectedAttempt>> & {
  deletedContext?: DeletedContext[];
};

function recoverContext(
  files: string[],
  selected: Inventory,
  parent: Rejection,
  attempts: Attempts,
) {
  const matches = currentSubjectMatcher(selected);
  const subjects = selected.subjects.filter(subject => concerns(subject, parent, matches));
  const related = attempts.filter(
    ({ attempt }) =>
      (attempt.binding === selected.binding ||
        (attempt.lineage && continuesDispatch(selected.cwd, selected.lineage, attempt.lineage))) &&
      subjects.some(subject => attempt.subjects.some(prior => matches(subject, prior))),
  );
  return files.map(file => {
    const digests = new Set<string>();
    for (const { attempt } of related) {
      if (!attempt.context.includes(file)) continue;
      const recorded = attempt.deletedContext?.[file] ?? [attempt.contextEvidence?.[file]];
      for (const digest of recorded) {
        if (!digest) throw new Error(`Cannot authenticate historical required context: ${file}`);
        digests.add(digest);
      }
    }
    return deletedContext(selected.cwd, file, digests);
  });
}

function concerns(subject: Subject, parent: Rejection, matches: Matches) {
  return parent.subjects.some(item => matches(subject, item));
}

function bounded(
  current: Inventory,
  subjects: Inventory['portions'][number]['subjects'],
  context: string[],
  parent: Rejection,
) {
  return boundedPortions(current.cwd, current.binding, subjects, context, {
    id: parent.id,
    findings: parent.findings,
    deletedContext: parent.deletedContext,
  });
}

function followUpInventory(
  current: Inventory,
  parent: Rejection | undefined,
  context: string[],
  matches: Matches,
) {
  if (!parent) return current;
  const selected = current.subjects.filter(subject => concerns(subject, parent, matches));
  const result = bounded(current, selected, context, parent);
  return {
    ...current,
    identity: coverageDigest(
      JSON.stringify([
        current.identity,
        parent.id,
        parent.findings,
        ...(parent.deletedContext ?? []),
      ]),
    ),
    portions: result.portions,
    unsupported: [...current.unsupported, ...result.unsupported],
  };
}

function selectedPortion(
  base: Inventory,
  plan: Inventory,
  options: CommandInvocation['options'],
  parent: Rejection | undefined,
  context: string[],
) {
  if (parent && !parent.deletedContext && options.preview === base.identity) {
    const matches = currentSubjectMatcher(base);
    const original = base.portions.find(item => item.selector === options.portion);
    if (!original?.subjects.some(subject => concerns(subject, parent, matches)))
      throw new Error('Select a portion containing an originally rejected subject');
    const checked = bounded(base, original.subjects, context, parent);
    if (checked.portions.length !== 1 || checked.unsupported.length > 0)
      throw new Error(
        'Preview with --follow-up <rejected-review-id> and select a bounded follow-up portion',
      );
    return original;
  }
  if (options.preview !== plan.identity)
    throw new Error(`Preview changed. Inspect the current paths: ${plan.files.join(', ')}`);
  const portion = plan.portions.find(item => item.selector === options.portion);
  if (!portion) throw new Error('Select a current bounded portion');
  return portion;
}

function selectPaths(base: Inventory, raw: unknown, context: string[]) {
  if (raw === undefined) return base;
  if (!Array.isArray(raw) || raw.length === 0)
    throw new Error('Pass exact required paths after --only');
  const required = new Set(base.files);
  for (const file of raw) {
    if (typeof file !== 'string' || !required.has(file))
      throw new Error(`Unknown implementation path: ${String(file)}`);
  }
  const selected = new Set<string>(raw);
  const subjects = base.subjects.filter(subject => selected.has(subject.path));
  const packets = boundedPortions(base.cwd, base.binding, subjects, context);
  return {
    ...base,
    subjects,
    identity: coverageDigest(
      JSON.stringify([base.identity, 'only', base.files.filter(file => selected.has(file))]),
    ),
    portions: packets.portions,
    unsupported: [...base.unsupported, ...packets.unsupported],
  };
}

function supportingFiles(raw: unknown): string[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw) || raw.some(file => typeof file !== 'string') || raw.length >= 64) {
    throw new Error('Context must leave room for a target in a 64-file review');
  }
  return raw;
}

function canDispatch(operation: unknown, invocation: CommandInvocation): boolean {
  return operation === 'run' && !invocation.offline;
}

export async function implementationCoverage(invocation: CommandInvocation) {
  const command = 'review coverage';
  const ticket = invocation.options.ticket;
  const [operation] = invocation.operands;
  if (typeof ticket !== 'string')
    return invalidOperand(command, 'Select the implementation ticket with --ticket');
  try {
    if (operation === 'verify') return verifyCoverage(invocation, ticket);
    if (operation === 'finish') {
      if (readReviewPolicy(invocation.cwd) === 'off')
        return invalidOperand(command, 'Independent review is disabled');
      return await finishCoverage(invocation, ticket);
    }
    return await manualCoverage(invocation, ticket, operation);
  } catch (error) {
    return invalidOperand(
      command,
      error instanceof Error ? error.message : 'Unable to determine implementation coverage',
    );
  }
}

async function manualCoverage(invocation: CommandInvocation, ticket: string, operation: unknown) {
  const command = 'review coverage';
  const context = supportingFiles(invocation.options.context);
  const deleted = invocation.options.followUp
    ? context.filter(file => committedAbsence(invocation.cwd, file))
    : [];
  const liveContext = context.filter(file => !deleted.includes(file));
  const current = coverageInventory(invocation.cwd, ticket, liveContext);
  const attempts = currentAttempts(current.cwd, current.owner);
  const base = includeWithdrawnSubjects(current, attempts, context);
  const parent: Rejection | undefined =
    invocation.options.followUp === undefined
      ? undefined
      : rejectedAttempt(attempts, invocation.options.followUp, context);
  const matches = currentSubjectMatcher(base);
  const selection = selectPaths(base, invocation.options.only, liveContext);
  if (parent && deleted.length > 0)
    parent.deletedContext = recoverContext(deleted, selection, parent, attempts);
  const inventory = followUpInventory(selection, parent, liveContext, matches);
  if (operation === 'preview') {
    return createResult({
      state: 'healthy',
      data: {
        command,
        status: 'preview',
        identity: inventory.identity,
        required: inventory.files,
        unsupported: inventory.unsupported,
        portions: inventory.portions.map(portion => ({
          selector: portion.selector,
          targets: portion.subjects.map(subject => subject.path),
          members: portion.subjects.map(subject => subject.member),
        })),
      },
    });
  }
  if (readReviewPolicy(invocation.cwd) === 'off')
    return invalidOperand(command, 'Independent review is disabled');
  if (operation === 'status')
    return createResult({ state: 'healthy', data: coverageStatus(base, attempts, matches) });
  if (!canDispatch(operation, invocation))
    return invalidOperand(command, 'Select preview, status, or an online run');
  const portion = selectedPortion(selection, inventory, invocation.options, parent, liveContext);
  return await submitCoverage(inventory, portion, context, parent);
}
