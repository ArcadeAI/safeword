import type { currentAttempts } from './coverage-attempt.js';
import { committedAbsence } from './coverage-deleted-context.js';
import {
  continuesDispatch,
  coverageDigest,
  type coverageInventory,
  currentFile,
} from './coverage-inventory.js';
export type Inventory = ReturnType<typeof coverageInventory>;
export type Attempts = ReturnType<typeof currentAttempts>;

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

function contextReason(cwd: string, attempt: Attempts[number]['attempt']) {
  for (const file of attempt.context) {
    const expected = attempt.contextEvidence?.[file];
    if (!expected) return 'previous required context cannot be verified';
    try {
      if (coverageDigest(JSON.stringify(currentFile(cwd, file))) !== expected)
        return `required interface changed: ${file}`;
    } catch {
      return `required context unavailable: ${file}`;
    }
  }
  return 'previous reviewed evidence cannot be verified';
}

function reasonForHold(cwd: string, unresolved: Attempts, last: Attempts[number] | undefined) {
  if (unresolved.some(entry => entry.unreadable)) return 'Original review evidence unavailable';
  const waiting = unresolved.filter(entry => entry.uncertain);
  if (waiting.length > 0)
    return `Review delivery uncertain; waiting for reviewer result (${waiting.map(entry => entry.attempt.id).join(', ')})`;
  if (unresolved.some(entry => entry.receipt?.status === 'pending')) return 'pending';
  if (unresolved.some(entry => entry.findings)) return 'changes_requested';
  return priorReason(cwd, last);
}

function priorReason(cwd: string, last: Attempts[number] | undefined) {
  if (last?.receipt?.status === 'stale') return contextReason(cwd, last.attempt);
  return typeof last?.receipt?.status === 'string' ? last.receipt.status : 'uncovered';
}

type Subject = Inventory['subjects'][number];
type RegisteredSubject = Attempts[number]['attempt']['subjects'][number];

export function currentSubjectMatcher(inventory: Inventory) {
  const present = new Set(inventory.subjects.map(subject => subject.identity));
  return (subject: Subject, registered: RegisteredSubject) => {
    // Archive identities bind both whole-archive hashes and the individual record. When the
    // registered identity still exists, there is no ambiguity about which member was reviewed.
    if (subject.member !== undefined && present.has(registered.identity)) {
      return subject.identity === registered.identity;
    }
    // Changed archive bytes invalidate the whole representation. Retain its original findings.
    // Git inventories renames as a deletion and an addition. Equal bytes at a new path
    // require their own review and cannot inherit findings from the old logical subject.
    return subject.path === registered.path;
  };
}
type Matches = ReturnType<typeof currentSubjectMatcher>;

function resolvedRequests(approved: Attempts, related: Attempts) {
  const relevant = new Set(related.map(entry => entry.attempt.id));
  const resolved = new Set<string>();
  function collect(attempt: Attempts[number]['attempt']) {
    for (const id of [attempt.followUp, ...(attempt.ancestorFindings ?? [])]) {
      if (!id || !relevant.has(id)) break;
      resolved.add(id);
    }
  }
  for (const { attempt } of approved) collect(attempt);
  return resolved;
}

function missingContextChecker(cwd: string) {
  const available = new Map<string, boolean>();
  return (file: string) => {
    if (!available.has(file)) {
      try {
        currentFile(cwd, file);
        available.set(file, true);
      } catch {
        available.set(file, false);
      }
    }
    return !available.get(file);
  };
}

function startingContentsChanged(
  related: Attempts,
  subject: Subject,
  comparable: (attempt: Attempts[number]['attempt']) => boolean,
) {
  return related.some(
    entry =>
      eligible(entry) &&
      comparable(entry.attempt) &&
      entry.attempt.subjects.some(
        prior =>
          prior.path === subject.path &&
          prior.lineage === subject.lineage &&
          prior.identity !== subject.identity,
      ),
  );
}

function holdDetail(
  cwd: string,
  related: Attempts,
  unresolved: Attempts,
  changed: boolean,
  missingContext: string | undefined,
) {
  if (unresolved.length > 0) {
    const waiting = unresolved.every(
      entry =>
        !entry.unreadable &&
        !entry.findings &&
        (entry.uncertain || entry.receipt?.status === 'pending'),
    );
    return { reason: reasonForHold(cwd, unresolved, related.at(-1)), waiting };
  }
  if (missingContext)
    return { missingContext, reason: `required context unavailable: ${missingContext}` };
  return {
    reason: changed ? 'starting contents or file mode changed' : priorReason(cwd, related.at(-1)),
  };
}

export function coverageStatus(inventory: Inventory, attempts: Attempts, matches: Matches) {
  const accepted = new Set<string>();
  const uncovered = new Set(inventory.unsupported.map(item => item.path));
  const held = [];
  const missing = missingContextChecker(inventory.cwd);
  const absences = new Map<string, boolean>();
  function absenceRemains(file: string) {
    if (!absences.has(file)) absences.set(file, committedAbsence(inventory.cwd, file));
    return absences.get(file) === true;
  }
  const continuity = new Map<string, boolean>();
  const comparable = (attempt: Attempts[number]['attempt']) => {
    if (attempt.binding === inventory.binding) return true;
    const original = attempt.lineage;
    if (!original) return false;
    const key = JSON.stringify(original);
    if (!continuity.has(key))
      continuity.set(key, continuesDispatch(inventory.cwd, inventory.lineage, original));
    return continuity.get(key) === true;
  };
  for (const subject of inventory.subjects) {
    const related = attempts.filter(({ attempt }) =>
      attempt.subjects.some(item => matches(subject, item)),
    );
    const contexts = new Set(related.flatMap(entry => entry.attempt.context));
    const approved = related.filter(
      entry =>
        eligible(entry) &&
        comparable(entry.attempt) &&
        Object.keys(entry.attempt.deletedContext ?? {}).every(file => absenceRemains(file)) &&
        [...contexts].every(file => entry.attempt.context.includes(file)) &&
        entry.attempt.subjects.some(item => item.identity === subject.identity),
    );
    const resolved = resolvedRequests(approved, related);
    const coveredFamily = new Set(
      related
        .filter(entry => eligible(entry) || entry.findings !== undefined)
        .map(({ attempt }) => attempt.replacementOf ?? attempt.id),
    );
    for (const { attempt } of related) {
      if (resolved.has(attempt.id)) coveredFamily.add(attempt.replacementOf ?? attempt.id);
    }
    const unresolved = related.filter(
      entry =>
        entry.unreadable ||
        ((entry.uncertain || entry.receipt?.status === 'pending') &&
          !coveredFamily.has(entry.attempt.replacementOf ?? entry.attempt.id)) ||
        (entry.findings !== undefined && !resolved.has(entry.attempt.id)),
    );
    if (unresolved.length > 0 || approved.length === 0) {
      uncovered.add(subject.path);
      const missingContext = [...contexts].find(file => missing(file));
      held.push({
        path: subject.path,
        identity: subject.identity,
        ...holdDetail(
          inventory.cwd,
          related,
          unresolved,
          startingContentsChanged(related, subject, comparable),
          missingContext,
        ),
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
