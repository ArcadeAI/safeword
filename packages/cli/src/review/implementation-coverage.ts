import type { CommandInvocation } from '../cli-protocol/handler.js';
import { createResult, invalidOperand } from '../cli-protocol/result.js';
import { currentAttempts, includeWithdrawnSubjects, submitCoverage } from './coverage-attempt.js';
import { boundedPortions } from './coverage-follow-up.js';
import { coverageDigest, coverageInventory } from './coverage-inventory.js';
import { readReviewPolicy } from './policy.js';

type Inventory = ReturnType<typeof coverageInventory>;
type Attempts = ReturnType<typeof currentAttempts>;

function eligible(entry: Attempts[number]) {
  const { receipt, attempt } = entry;
  return (
    receipt?.status === 'approved' &&
    receipt.review_id === attempt.id &&
    receipt.review_kind === 'quality-review' &&
    receipt.independence === 'cross-agent' &&
    typeof receipt.author_agent === 'string' &&
    typeof receipt.actual_reviewer === 'string' &&
    receipt.author_agent !== receipt.actual_reviewer &&
    JSON.stringify(receipt.review_targets) === JSON.stringify(attempt.targets)
  );
}

function reasonForHold(rejected: boolean, last: Attempts[number] | undefined) {
  if (rejected) return 'changes_requested';
  return last?.receipt?.status ?? 'uncovered';
}

type Subject = Inventory['subjects'][number];
type RegisteredSubject = Attempts[number]['attempt']['subjects'][number];

function currentSubjectMatcher(inventory: Inventory) {
  const present = new Set(inventory.subjects.map(subject => subject.identity));
  return (subject: Subject, registered: RegisteredSubject) => {
    // Archive identities bind both whole-archive hashes and the individual record. When the
    // registered identity still exists, there is no ambiguity about which member was reviewed.
    if (subject.member !== undefined && present.has(registered.identity)) {
      return subject.identity === registered.identity;
    }
    // Changed archive bytes invalidate the whole representation. Retain its original findings.
    return subject.path === registered.path || subject.lineage === registered.lineage;
  };
}
type Matches = ReturnType<typeof currentSubjectMatcher>;

function coverageStatus(inventory: Inventory, attempts: Attempts, matches: Matches) {
  const accepted = new Set<string>();
  const uncovered = new Set(inventory.unsupported.map(item => item.path));
  const held = [];
  for (const subject of inventory.subjects) {
    const related = attempts.filter(({ attempt }) =>
      attempt.subjects.some(item => matches(subject, item)),
    );
    const contexts = new Set(related.flatMap(entry => entry.attempt.context));
    const approved = related.filter(
      entry =>
        eligible(entry) &&
        entry.attempt.binding === inventory.binding &&
        [...contexts].every(file => entry.attempt.context.includes(file)) &&
        entry.attempt.subjects.some(item => item.identity === subject.identity),
    );
    const unresolved = related.filter(
      entry =>
        entry.unreadable ||
        entry.receipt?.status === 'pending' ||
        (entry.findings !== undefined &&
          approved.every(follow => follow.attempt.followUp !== entry.attempt.id)),
    );
    if (unresolved.length > 0 || approved.length === 0) {
      uncovered.add(subject.path);
      held.push({
        path: subject.path,
        reason: reasonForHold(unresolved.length > 0, related.at(-1)),
        requests: unresolved.map(entry => entry.attempt.id),
      });
      continue;
    }
    for (const { attempt } of approved) accepted.add(attempt.id);
  }
  const ids = [...accepted].toSorted((a, b) => a.localeCompare(b, 'en'));
  const routes = attempts
    .filter(entry => accepted.has(entry.attempt.id))
    .map(({ attempt, receipt }) => ({
      id: attempt.id,
      author: receipt?.author_agent,
      reviewer: receipt?.actual_reviewer,
    }));
  return {
    command: 'review coverage',
    coverage_version: 1,
    routes,
    status: uncovered.size === 0 && ids.length > 0 ? 'complete' : 'open',
    uncovered: [...uncovered],
    unsupported: inventory.unsupported,
    held,
    review_ids: ids,
    identity: coverageDigest(JSON.stringify([inventory.identity, ids])),
  };
}

function rejectedAttempt(attempts: Attempts, id: unknown, context: string[]) {
  const entry = attempts.find(item => item.attempt.id === id);
  if (!entry?.findings) throw new Error('Select a registered review that requested changes');
  if (entry.attempt.context.some(file => !context.includes(file)))
    throw new Error(
      `Include the original supporting files with --context: ${entry.attempt.context.join(', ')}`,
    );
  return { id: entry.attempt.id, findings: entry.findings, subjects: entry.attempt.subjects };
}

type Rejection = NonNullable<ReturnType<typeof rejectedAttempt>>;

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
    identity: coverageDigest(JSON.stringify([current.identity, parent.id, parent.findings])),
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
  if (parent && options.preview === base.identity) {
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
    const context = supportingFiles(invocation.options.context);
    const current = coverageInventory(invocation.cwd, ticket, context);
    const attempts = currentAttempts(current.cwd, current.owner);
    const base = includeWithdrawnSubjects(current, attempts, context);
    const parent =
      invocation.options.followUp === undefined
        ? undefined
        : rejectedAttempt(attempts, invocation.options.followUp, context);
    const matches = currentSubjectMatcher(base);
    const selection = selectPaths(base, invocation.options.only, context);
    const inventory = followUpInventory(selection, parent, context, matches);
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
    const portion = selectedPortion(selection, inventory, invocation.options, parent, context);
    return await submitCoverage(
      inventory,
      portion,
      context,
      parent && { id: parent.id, findings: parent.findings },
    );
  } catch (error) {
    return invalidOperand(
      command,
      error instanceof Error ? error.message : 'Unable to determine implementation coverage',
    );
  }
}
