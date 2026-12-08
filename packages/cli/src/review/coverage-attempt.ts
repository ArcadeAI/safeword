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
import { coverageProjection } from './coverage-follow-up.js';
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
      };
    });
}

export async function submitCoverage(
  inventory: ReturnType<typeof coverageInventory>,
  portion: CoveragePortion,
  context: string[],
  followUp?: { id: string; findings: readonly string[]; ancestors?: readonly string[] },
) {
  const { cwd, owner, binding, lineage: dispatchLineage } = inventory;
  const matches = currentSubjectMatcher(inventory);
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
  const targets = expectedContents.keys().toArray();
  return startReviewJob({
    cwd,
    kind: 'quality-review',
    targets,
    context,
    coverage: {
      expectedContents,
      register(id, contextEvidence) {
        const held = currentAttempts(cwd, owner).find(
          entry =>
            entry.attempt.id !== id &&
            (entry.unreadable || entry.uncertain || entry.receipt?.status === 'pending') &&
            entry.attempt.subjects.some(prior =>
              portion.subjects.some(subject => matches(subject, prior)),
            ),
        );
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

function originalChange(cwd: string, relative: string): unknown {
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
    return JSON.parse(bytes.toString('utf8')).change;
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
          .map(target => originalChange(inventory.cwd, target)),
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

function checkOriginalContext(cwd: string, original: Attempt) {
  for (const file of original.context) {
    if (original.contextEvidence?.[file] !== coverageDigest(JSON.stringify(currentFile(cwd, file))))
      throw new Error('The original review context has changed');
  }
}

export function checkReplacementScope(
  inventory: ReturnType<typeof coverageInventory>,
  original: Attempt,
) {
  if (!original.author || original.author === 'unknown')
    throw new Error('Cannot verify the author of the original review');
  const current = coverageInventory(inventory.cwd, inventory.ticketFolder);
  const subjects = new Set(current.subjects.map(subject => subject.identity));
  if (
    current.identity !== inventory.identity ||
    original.binding !== current.binding ||
    original.subjects.some(subject => !subjects.has(subject.identity)) ||
    !original.lineage ||
    !continuesDispatch(current.cwd, current.lineage, original.lineage)
  )
    throw new Error('The original review scope has changed');
  checkOriginalContext(current.cwd, original);
  if (replacementPolicy(current.cwd, original.author) !== original.retryPolicy)
    throw new Error('The original reviewer policy changed or cannot be verified');
  return original.author;
}

/** Reuse the original captured packet, including the complete findings on a follow-up. */
export function startConfirmedReplacement(
  inventory: ReturnType<typeof coverageInventory>,
  original: Attempt,
  expires: number,
) {
  const { cwd, owner, ticketFolder, identity } = inventory;
  const author = checkReplacementScope(inventory, original);
  const expectedContents = new Map(
    original.targets.map(target => {
      const file = currentFile(cwd, target);
      if (coverageDigest(file.content) !== path.basename(target, '.json'))
        throw new Error('The original captured review packet changed');
      return [target, file.content];
    }),
  );
  return startReviewJob({
    cwd,
    kind: 'quality-review',
    targets: original.targets,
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
        checkReplacementScope(inventory, original);
        const attempts = currentAttempts(cwd, owner);
        const source = attempts.find(entry => entry.attempt.id === original.id);
        if (
          Date.now() >= expires ||
          !source?.uncertain ||
          original.replacementOf ||
          attempts.some(entry => entry.attempt.replacementOf === original.id) ||
          JSON.stringify(contextEvidence) !== JSON.stringify(original.contextEvidence)
        )
          throw new Error('The original review or its one-time confirmation is no longer eligible');
        const held = coverageStatus(inventory, attempts, currentSubjectMatcher(inventory)).held;
        if (
          original.subjects.some(subject =>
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
          replacementOf: original.id,
          lineage: inventory.lineage,
        });
      },
    },
  });
}
