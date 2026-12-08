import { randomUUID } from 'node:crypto';
import {
  closeSync,
  constants,
  existsSync,
  fstatSync,
  linkSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  realpathSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';

import { resolveRunIdentity } from '../../templates/hooks/lib/run-identity.js';
import type { ReviewAuthor } from './contract.js';
import { boundedPortions, coverageProjection } from './coverage-follow-up.js';
import {
  continuesDispatch,
  coverageDigest,
  coverageInventory,
  type CoveragePortion,
  currentFile,
  type DispatchLineage,
  partition,
} from './coverage-inventory.js';
import { coverageStatus, currentSubjectMatcher } from './coverage-status.js';
import {
  coverageFindings,
  coverageHistoryRoot,
  coverageHistoryTag,
  deliveryUncertain,
  reviewJobStatus,
  startReviewJob,
  unsentReplacement,
} from './job.js';
import { replacementPolicy } from './policy.js';

interface Attempt {
  readonly id: string;
  readonly binding: string;
  readonly lineage?: DispatchLineage;
  readonly owner: string;
  readonly subjects: readonly { path: string; identity: string; lineage: string }[];
  readonly targets: readonly string[];
  readonly context: readonly string[];
  readonly contextEvidence?: Readonly<Record<string, string>>;
  readonly author?: ReviewAuthor;
  readonly retryPolicy?: string;
  readonly replacementOf?: string;
  readonly followUp?: string;
  readonly ancestorFindings?: readonly string[];
}

function immutableFile(file: string, content: string): void {
  try {
    writeFileSync(file, content, { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    const fd = openSync(file, constants.O_RDONLY | constants.O_NOFOLLOW);
    try {
      if (
        !fstatSync(fd).isFile() ||
        fstatSync(fd).size !== Buffer.byteLength(content) ||
        readFileSync(fd, 'utf8') !== content
      )
        throw new Error('Stored coverage input differs from the captured change', { cause: error });
    } finally {
      closeSync(fd);
    }
  }
}

function privateDirectory(root: string, parts: string[]): string {
  let directory = root;
  for (const part of parts) {
    directory = path.join(directory, part);
    try {
      mkdirSync(directory, { mode: 0o700 });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    }
    if (!lstatSync(directory).isDirectory() || realpathSync(directory) !== directory) {
      throw new Error('The coverage store requires a private directory inside this checkout');
    }
  }
  return directory;
}

function readAttempt(cwd: string, target: string, owner: string, id: string): Attempt {
  const envelope = JSON.parse(readFileSync(target, 'utf8'));
  if (
    typeof envelope.body !== 'string' ||
    envelope.tag !== coverageHistoryTag(cwd, envelope.body)
  ) {
    throw new Error('A registered coverage attempt cannot be authenticated');
  }
  const attempt: Attempt = JSON.parse(envelope.body);
  if (attempt.owner !== owner || attempt.id !== id) throw new Error('Incorrect review binding');
  return attempt;
}

function saveAttempt(cwd: string, attempt: Attempt): void {
  const directory = path.join(coverageHistoryRoot(), attempt.owner);
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const body = JSON.stringify(attempt);
  const target = path.join(directory, attempt.id);
  const encoded = JSON.stringify({ body, tag: coverageHistoryTag(cwd, body) });
  if (existsSync(target)) {
    const original = readAttempt(cwd, target, attempt.owner, attempt.id);
    // Rejoining the same worker preserves the original dispatch head and its evidence.
    const same =
      JSON.stringify({
        ...attempt,
        author: original.author,
        retryPolicy: original.retryPolicy,
        lineage: original.lineage,
      }) === JSON.stringify(original);
    if (
      !same ||
      !original.lineage ||
      !attempt.lineage ||
      !continuesDispatch(cwd, attempt.lineage, original.lineage)
    )
      throw new Error(
        'The existing review belongs to a different dispatch; inspect coverage status',
      );
    return;
  }
  const temporary = path.join(directory, `.register-${randomUUID()}`);
  writeFileSync(temporary, encoded, { flag: 'wx', mode: 0o600 });
  try {
    linkSync(temporary, target);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    immutableFile(target, encoded);
  } finally {
    unlinkSync(temporary);
  }
}

export function currentAttempts(cwd: string, owner: string) {
  const directory = path.join(coverageHistoryRoot(), owner);
  if (!existsSync(directory)) return [];
  return readdirSync(directory)
    .filter(id => /^[a-f0-9-]{36}$/u.test(id))
    .map(id => {
      const attempt = readAttempt(cwd, path.join(directory, id), owner, id);
      const status = reviewJobStatus(cwd, id);
      const receipt = status.data as Record<string, unknown> | undefined;
      if (typeof receipt?.status !== 'string') return { attempt, receipt, unreadable: true };
      const uncertain =
        ['failed', 'blocked', 'canceled', 'stale'].includes(receipt?.status) &&
        deliveryUncertain(cwd, id);
      return {
        attempt,
        receipt,
        findings: coverageFindings(cwd, id),
        uncertain,
        unreadable: false,
        unsent: Boolean(attempt.replacementOf && unsentReplacement(cwd, id)),
      };
    });
}

function capturePortion(
  cwd: string,
  binding: string,
  portion: CoveragePortion,
  followUp?: { id: string; findings: readonly string[] },
) {
  const directory = privateDirectory(cwd, ['.safeword', 'state', 'reviews', 'coverage', binding]);
  const expectedContents = new Map<string, string>();
  for (const subject of portion.subjects) {
    const { content, path: relative } = coverageProjection(
      binding,
      subject,
      followUp && { id: followUp.id, findings: followUp.findings },
    );
    const file = path.join(directory, path.basename(relative));
    immutableFile(file, content);
    expectedContents.set(path.relative(cwd, file), content);
  }
  return expectedContents;
}

export async function submitCoverage(
  inventory: ReturnType<typeof coverageInventory>,
  portion: CoveragePortion,
  context: string[],
  followUp?: { id: string; findings: readonly string[]; ancestors?: readonly string[] },
) {
  const { cwd, owner, binding, lineage: dispatchLineage } = inventory;
  const matches = currentSubjectMatcher(inventory);
  const expectedContents = capturePortion(cwd, binding, portion, followUp);
  const targets = expectedContents.keys().toArray();
  return startReviewJob({
    cwd,
    kind: 'quality-review',
    targets,
    context,
    coverage: {
      expectedContents,
      register(id, contextEvidence) {
        const attempts = currentAttempts(cwd, owner);
        const outstanding = attempts.filter(
          entry =>
            entry.attempt.id !== id &&
            (entry.unreadable || entry.uncertain || entry.receipt?.status === 'pending') &&
            entry.attempt.subjects.some(prior =>
              portion.subjects.some(subject => matches(subject, prior)),
            ),
        );
        const unresolved =
          outstanding.length > 0 &&
          new Set(
            coverageStatus(
              { ...inventory, subjects: [...portion.subjects] },
              attempts,
              matches,
            ).held.flatMap(item => item.requests),
          );
        const held = unresolved && outstanding.find(entry => unresolved.has(entry.attempt.id));
        if (held)
          throw new Error(
            `Review ${held.attempt.id} has unresolved delivery; collect its result before dispatch`,
          );
        const author = resolveRunIdentity().runtime;
        saveAttempt(cwd, {
          id,
          binding,
          contextEvidence,
          author,
          retryPolicy: author === 'unknown' ? undefined : replacementPolicy(cwd, author),
          lineage: dispatchLineage,
          owner,
          targets,
          subjects: portion.subjects.map(({ path: subjectPath, identity, lineage }) => ({
            path: subjectPath,
            lineage,
            identity,
          })),
          context,
          followUp: followUp?.id,
          ...(followUp?.ancestors?.length && { ancestorFindings: followUp.ancestors }),
        });
      },
    },
  });
}

function originalProjection(cwd: string, relative: string) {
  const file = path.join(cwd, relative);
  if (realpathSync(file) !== file) throw new Error('Original coverage input is unavailable');
  const fd = openSync(file, constants.O_RDONLY | constants.O_NOFOLLOW);
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.size > 256 * 1024)
      throw new Error('Original coverage input exceeds its bound');
    const bytes = readFileSync(fd);
    if (path.basename(file, '.json') !== coverageDigest(bytes))
      throw new Error('Original review content changed');
    return JSON.parse(bytes.toString('utf8')) as {
      change: { member?: string; before_count?: number };
      follow_up?: { id: string; findings: string[] };
    };
  } finally {
    closeSync(fd);
  }
}

function withdrawnTargets(
  inventory: ReturnType<typeof coverageInventory>,
  attempts: ReturnType<typeof currentAttempts>,
) {
  const withdrawn = new Map<string, Set<string>>();
  const nativePaths = new Set(inventory.files);
  function sameBranch(attempt: Attempt) {
    return attempt.lineage && continuesDispatch(inventory.cwd, inventory.lineage, attempt.lineage);
  }
  function collect(entry: (typeof attempts)[number]) {
    for (const [index, subject] of entry.attempt.subjects.entries()) {
      if (nativePaths.has(subject.path)) continue;
      const original = entry.attempt.targets[index];
      if (!original) throw new Error('Incomplete registered coverage targets');
      const originals = withdrawn.get(subject.path) ?? new Set<string>();
      originals.add(original);
      withdrawn.set(subject.path, originals);
    }
  }
  for (const entry of attempts) {
    if (entry.unreadable || (entry.findings && !sameBranch(entry.attempt))) collect(entry);
  }
  return withdrawn;
}

/** Keep ambiguous withdrawals visible. Proven withdrawals remain in the immutable attempt history. */
export function includeWithdrawnSubjects(
  inventory: ReturnType<typeof coverageInventory>,
  attempts: ReturnType<typeof currentAttempts>,
  context: string[],
) {
  const withdrawn = withdrawnTargets(inventory, attempts);
  if (withdrawn.size === 0) return inventory;
  for (const [relative, originals] of withdrawn) {
    inventory.files.push(relative);
    try {
      const present = lstatSync(path.join(inventory.cwd, relative), { throwIfNoEntry: false });
      const current = present ? currentFile(inventory.cwd, relative) : undefined;
      const content = JSON.stringify({
        path: relative,
        withdrawn: true,
        original_subjects: [...originals]
          .toSorted((a, b) => a.localeCompare(b))
          .map(target => originalProjection(inventory.cwd, target).change),
        current,
      });
      const identity = coverageDigest(content);
      inventory.subjects.push({ path: relative, identity, lineage: identity, content });
    } catch (error) {
      inventory.unsupported.push({ path: relative, reason: String(error) });
    }
  }
  const identities = inventory.subjects.map(subject => subject.identity);
  return {
    ...inventory,
    identity: coverageDigest(JSON.stringify([inventory.identity, identities])),
    portions: partition(inventory.subjects, context),
  };
}

/** Select the same logical files/members at the new revision, with the complete original findings. */
export function replacementOffer(
  inventory: ReturnType<typeof coverageInventory>,
  original: Attempt,
) {
  const { cwd, ticketFolder } = inventory;
  if (!original.author || original.author === 'unknown' || !original.lineage)
    throw new Error('The original review author or lineage cannot be verified');
  const current = coverageInventory(cwd, ticketFolder, [...original.context]);
  if (
    !continuesDispatch(cwd, current.lineage, original.lineage) ||
    replacementPolicy(cwd, original.author) !== original.retryPolicy
  )
    throw new Error('The original branch or reviewer policy cannot be verified');
  const projections = original.targets.map(target => originalProjection(cwd, target));
  const subjects = original.subjects.flatMap((prior, index) => {
    const change = projections[index]?.change;
    if (!change) throw new Error('The original packet is incomplete');
    const member =
      change.member ?? (change.before_count === undefined ? undefined : '(archive metadata)');
    return current.subjects.filter(
      subject => subject.path === prior.path && subject.member === member,
    );
  });
  const feedback = projections[0]?.follow_up;
  const bounded = boundedPortions(cwd, current.binding, subjects, [...original.context], feedback);
  const [portion] = bounded.portions;
  if (!portion || bounded.portions.length !== 1 || bounded.unsupported.length > 0)
    throw new Error('The current subjects cannot be reviewed in one bounded replacement');
  return { current, portion, feedback, author: original.author };
}

export function startConfirmedReplacement(
  offer: ReturnType<typeof replacementOffer>,
  original: Attempt,
  expires: number,
) {
  const { current: inventory, portion, feedback, author } = offer;
  const { cwd, owner, ticketFolder, identity, binding } = inventory;
  const expectedContents = capturePortion(cwd, binding, portion, feedback);
  const targets = expectedContents.keys().toArray();
  return startReviewJob({
    cwd,
    kind: 'quality-review',
    targets,
    context: original.context,
    coverage: {
      expectedContents,
      replacement: {
        original: original.id,
        ticket: ticketFolder,
        scope: identity,
        expires,
        author,
        policy: replacementPolicy(cwd, author),
      },
      register(id, contextEvidence) {
        if (coverageInventory(cwd, ticketFolder, [...original.context]).identity !== identity)
          throw new Error('The confirmed scope changed before reservation');
        const attempts = currentAttempts(cwd, owner);
        const source = attempts.find(entry => entry.attempt.id === original.id);
        if (
          Date.now() >= expires ||
          !source?.uncertain ||
          original.replacementOf ||
          attempts.some(entry => entry.attempt.replacementOf === original.id && !entry.unsent)
        )
          throw new Error('The original review or its one-time confirmation is no longer eligible');
        const held = coverageStatus(inventory, attempts, currentSubjectMatcher(inventory)).held;
        if (
          portion.subjects.some(subject =>
            held.every(
              row =>
                !(
                  row.identity === subject.identity &&
                  row.requests.every(
                    request =>
                      request === original.id ||
                      original.followUp === request ||
                      original.ancestorFindings?.includes(request),
                  )
                ),
            ),
          )
        )
          throw new Error('The original review has new or unresolved findings');
        saveAttempt(cwd, {
          ...original,
          id,
          binding,
          targets,
          contextEvidence,
          subjects: portion.subjects.map(subject => ({
            path: subject.path,
            identity: subject.identity,
            lineage: subject.lineage,
          })),
          replacementOf: original.id,
          lineage: inventory.lineage,
        });
      },
    },
  });
}
