import type { CommandInvocation } from '../cli-protocol/handler.js';
import { createResult, invalidOperand } from '../cli-protocol/result.js';
import { currentAttempts, includeWithdrawnSubjects, submitCoverage } from './coverage-attempt.js';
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

function coverageStatus(inventory: Inventory, attempts: Attempts) {
  const accepted = new Set<string>();
  const uncovered = new Set(inventory.unsupported.map(item => item.path));
  const held = [];
  for (const subject of inventory.subjects) {
    const related = attempts.filter(({ attempt }) =>
      attempt.subjects.some(item => item.path === subject.path || item.lineage === subject.lineage),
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

function submitPortion(
  parentIdValue: unknown,
  inventory: Inventory,
  portion: Inventory['portions'][number],
  attempts: Attempts,
  context: string[],
) {
  const parentId = parentIdValue;
  const parent = attempts.find(({ attempt }) => attempt.id === parentId);
  if (
    parentId !== undefined &&
    (!parent?.findings ||
      portion.subjects.every(subject =>
        parent.attempt.subjects.every(
          item => item.path !== subject.path && item.lineage !== subject.lineage,
        ),
      ))
  ) {
    return invalidOperand(
      'review coverage',
      'Select a rejected review for the subjects in this follow-up',
    );
  }
  return submitCoverage(
    inventory,
    portion,
    context,
    parent?.findings ? { id: parent.attempt.id, findings: parent.findings } : undefined,
  );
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
    const inventory = includeWithdrawnSubjects(current, attempts, context);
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
      return createResult({ state: 'healthy', data: coverageStatus(inventory, attempts) });
    if (!canDispatch(operation, invocation))
      return invalidOperand(command, 'Select preview, status, or an online run');
    if (invocation.options.preview !== inventory.identity)
      return invalidOperand(
        command,
        `Preview changed. Inspect the current paths: ${inventory.files.join(', ')}`,
      );
    const portion = inventory.portions.find(item => item.selector === invocation.options.portion);
    if (!portion) return invalidOperand(command, 'Select a current bounded portion');
    return await submitPortion(invocation.options.followUp, inventory, portion, attempts, context);
  } catch (error) {
    return invalidOperand(
      command,
      error instanceof Error ? error.message : 'Unable to determine implementation coverage',
    );
  }
}
