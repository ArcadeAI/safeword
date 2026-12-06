// Safeword: holding a written stamp to its claim at gate time (ticket PB1GMZ).
//
// write-review-stamp.ts refuses to write an independence claim the coordinator
// does not witness. That is not enough on its own: the ledger is a plain text
// file, so a line appended directly never passed through that hook. Requiring
// the line to carry a `review-id` only raises the bar to "any token" —
// `review-id:not-real` parses.
//
// So the gate re-checks the claim against the coordinator before honouring it,
// through the same pure decision core the write path uses. A stamp whose claim
// cannot be witnessed is dropped, and the gate then sees what it should have
// seen all along: no satisfying stamp.
//
// This costs one `review status` call per claimed stamp at a gate boundary, and
// only for stamps that claim a coordinator verdict — self-review stamps and
// skips never reach the coordinator at all.

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import nodePath from 'node:path';

import { createReviewReceiptReader, readCoverageStamp } from './read-receipt.js';
import {
  claimFromScope,
  claimsCoordinatorVerdict,
  receiptGateVerdict,
  type ReviewReceipt,
  type StampClaim,
} from './review-receipt.js';
import {
  isSatisfyingCoordinatorReviewStamp,
  isSatisfyingSkipStamp,
  reviewScope,
  type ReviewStamp,
} from './review-ledger.js';
import { resolveNamespaceRoot } from './namespace-root.js';
import { closestDefaultMergeBase } from './closest-base-ref.js';

function runGit(projectDirectory: string, args: string[]): string | undefined {
  const result = spawnSync('git', ['-C', projectDirectory, ...args], { encoding: 'utf8' });
  return result.status === 0 ? result.stdout : undefined;
}

function addPaths(paths: Set<string>, output: string | undefined): boolean {
  if (output === undefined) return false;
  for (const path of output.split('\0')) if (path !== '') paths.add(path);
  return true;
}

const EXEMPT_ATTRIBUTES = ['linguist-generated', 'linguist-vendored'] as const;
// check-attr reports `path attr` as "set" and `path attr=true` as "true".
const ENABLED = new Set(['set', 'true']);

const NULL_FILE = process.platform === 'win32' ? 'NUL' : '/dev/null';

/** A Git environment that ignores system and global configuration and attributes. */
function isolatedGitEnvironment(): NodeJS.ProcessEnv {
  return {
    PATH: process.env.PATH,
    ...(process.platform === 'win32' && { SystemRoot: process.env.SystemRoot }),
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_ATTR_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: NULL_FILE,
  };
}

/**
 * The files whose `check-attr -z` records (path, attribute, value) carry an
 * enabled exemption. A malformed response exempts nothing.
 */
function enabledFiles(stdout: string, byRepoPath: ReadonlyMap<string, string>): Set<string> {
  const exempt = new Set<string>();
  const fields = stdout.split('\0');
  if (fields.pop() !== '' || fields.length % 3 !== 0) return exempt;
  for (let offset = 0; offset < fields.length; offset += 3) {
    const file = byRepoPath.get(fields[offset] ?? '');
    if (file !== undefined && ENABLED.has(fields[offset + 2] ?? '')) exempt.add(file);
  }
  return exempt;
}

/**
 * The work files the merge base marks generated or vendored (issue #5870).
 *
 * Attributes come from the base commit's own `.gitattributes`, read through an
 * empty scratch repository so neither system, global, nor the project's
 * `info/attributes` can apply: a branch cannot exempt its own files. Any Git
 * failure exempts nothing, which keeps the coverage requirement fail-closed.
 * That includes Git older than 2.40 (`check-attr --source`) or 2.31
 * (`rev-parse --path-format`): there, every changed file must still be reviewed.
 */
function baseExemptFiles(projectDirectory: string, base: string, files: string[]): Set<string> {
  const exempt = new Set<string>();
  if (files.length === 0) return exempt;
  const prefix = runGit(projectDirectory, ['rev-parse', '--show-prefix'])?.trim();
  const objects = runGit(projectDirectory, [
    'rev-parse',
    '--path-format=absolute',
    '--git-path',
    'objects',
  ])?.trim();
  if (prefix === undefined || !objects) return exempt;

  const scratch = mkdtempSync(nodePath.join(tmpdir(), 'safeword-stamp-attr-'));
  try {
    const env = isolatedGitEnvironment();
    const bare = nodePath.join(scratch, 'bare');
    const template = nodePath.join(scratch, 'template');
    mkdirSync(template);
    if (
      spawnSync('git', ['init', '--bare', '-q', `--template=${template}`, bare], { env }).status !==
      0
    )
      return exempt;
    const byRepoPath = new Map(files.map(file => [`${prefix}${file}`, file] as const));
    const result = spawnSync(
      'git',
      [
        '--git-dir',
        bare,
        '-c',
        `core.attributesFile=${NULL_FILE}`,
        'check-attr',
        `--source=${base}`,
        '-z',
        '--stdin',
        ...EXEMPT_ATTRIBUTES,
      ],
      {
        env: { ...env, GIT_ALTERNATE_OBJECT_DIRECTORIES: objects },
        input: `${[...byRepoPath.keys()].join('\0')}\0`,
        encoding: 'utf8',
        timeout: 5000,
        maxBuffer: 4 * 1024 * 1024,
      },
    );
    if (result.status !== 0 || typeof result.stdout !== 'string') return exempt;
    return enabledFiles(result.stdout, byRepoPath);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

/**
 * Current branch plus staged, unstaged, and untracked work, relative to the
 * project directory, less what the merge base marks generated or vendored.
 */
export function currentWorkFiles(projectDirectory: string): string[] {
  const base = closestDefaultMergeBase(projectDirectory);
  if (base.state !== 'found') return [];

  const paths = new Set<string>();
  const diff = (...range: string[]): string | undefined =>
    runGit(projectDirectory, ['diff', '--no-renames', '--relative', '--name-only', '-z', ...range]);
  // Staged and unstaged are collected separately: `diff HEAD` alone misses a
  // staged edit whose working-tree copy was restored to HEAD. `--no-renames`
  // keeps both sides of a rename, so moving an authored file into a generated
  // folder still requires review of its removal.
  if (
    !addPaths(paths, diff(`${base.sha}...HEAD`)) ||
    !addPaths(paths, diff('--cached')) ||
    !addPaths(paths, diff()) ||
    !addPaths(paths, runGit(projectDirectory, ['ls-files', '--others', '--exclude-standard', '-z']))
  )
    return [];
  const files = [...paths];
  const exempt = baseExemptFiles(projectDirectory, base.sha, files);
  return files.filter(file => !exempt.has(file));
}

/** Dynamic project facts needed to bind a receipt to the phase's real work. */
export function reviewClaimContext(
  projectDirectory: string,
  ticketDirectory: string,
): Pick<StampClaim, 'intakeArtifact' | 'implementationFiles' | 'scenarioArtifact'> {
  const ledgerPath = nodePath.join(ticketDirectory, 'test-definitions.md');
  const scenarioArtifact = (() => {
    if (!existsSync(ledgerPath)) return undefined;
    try {
      const match = readFileSync(ledgerPath, 'utf8').match(
        /^\s*(?:\*\*)?Feature source:(?:\*\*)?\s*`([^`]+)`/imu,
      );
      const declared = match?.[1]?.trim();
      if (!declared) return undefined;
      const resolved = nodePath.resolve(projectDirectory, declared);
      const relative = nodePath.relative(projectDirectory, resolved);
      return relative === '' || relative === '..' || relative.startsWith(`..${nodePath.sep}`)
        ? undefined
        : resolved;
    } catch {
      return undefined;
    }
  })();
  return {
    intakeArtifact: existsSync(nodePath.join(ticketDirectory, 'spec.md')) ? 'spec.md' : 'ticket.md',
    implementationFiles: currentWorkFiles(projectDirectory),
    ...(scenarioArtifact !== undefined && { scenarioArtifact }),
  };
}

/**
 * The stamps that may be trusted, dropping any whose coordinator claim the
 * cited review does not actually witness. Stamps claiming no coordinator
 * verdict pass through untouched — they assert nothing needing a witness.
 */
export function verifiedStamps(
  stamps: readonly ReviewStamp[],
  projectDirectory: string,
  scope: string,
  readReceipt = createReviewReceiptReader(projectDirectory),
): ReviewStamp[] {
  let claimContext: ReturnType<typeof reviewClaimContext> | undefined;
  // Spend the budget newest-first, then restore ledger order for callers.
  const verified = stamps
    .filter(stamp => stamp.scope === scope)
    .reverse()
    .filter(stamp => {
      if (stamp.coverageId !== undefined) {
        const ticket = scope.slice(0, scope.indexOf(':'));
        return (
          stamp.scope === reviewScope(ticket, 'phase', 'implement') &&
          readCoverageStamp(projectDirectory, ticket, stamp.author, stamp.reviewer).identity ===
            stamp.coverageId
        );
      }
      if (stamp.skipReason !== undefined || !claimsCoordinatorVerdict(stamp.independence))
        return true;
      if (stamp.reviewId === undefined) return false;

      const ticketDirectory = nodePath.join(
        resolveNamespaceRoot(projectDirectory),
        'tickets',
        stamp.scope.slice(0, stamp.scope.indexOf(':')),
      );
      const claim = claimFromScope(stamp.scope, {
        projectDirectory,
        ticketDirectory,
        ...(claimContext ??= reviewClaimContext(projectDirectory, ticketDirectory)),
        independence: stamp.independence,
        authorAgent: stamp.author,
        reviewerAgent: stamp.reviewer,
      });
      if (claim === undefined) return false;

      return receiptGateVerdict(claim, readReceipt(stamp.reviewId)).ok;
    });
  return verified.reverse();
}

/** Verify the first approval against today's files before crediting the general review. */
export function specialistClearedBeforeGeneral(
  stamps: readonly ReviewStamp[],
  projectDirectory: string,
  ticketFolder: string,
  general: ReviewReceipt | undefined,
  readReceipt = createReviewReceiptReader(projectDirectory),
): boolean {
  const scope = reviewScope(ticketFolder, 'phase', 'scenario-gate');
  const first = verifiedStamps(stamps, projectDirectory, scope, readReceipt).findLast(
    stamp =>
      isSatisfyingCoordinatorReviewStamp(scope, stamp) || isSatisfyingSkipStamp(scope, stamp),
  );
  if (!first) return false;
  if (first.skipReason !== undefined) return true;
  const specialist = first.reviewId ? readReceipt(first.reviewId) : undefined;
  if (!(Date.parse(specialist?.completedAt ?? '') <= Date.parse(general?.startedAt ?? '')))
    return false;
  const ticketDirectory = nodePath.join(
    resolveNamespaceRoot(projectDirectory),
    'tickets',
    ticketFolder,
  );
  const ledger = nodePath.join(ticketDirectory, 'test-definitions.md');
  const targets = new Set(
    general?.targets?.map(target => nodePath.resolve(projectDirectory, target)),
  );
  if (existsSync(ledger) && !targets.has(ledger)) return false;
  const sources = specialist?.targets?.filter(
    target => target.endsWith('.feature') || nodePath.resolve(projectDirectory, target) === ledger,
  );
  return (
    !!sources?.length &&
    sources.every(target => targets.has(nodePath.resolve(projectDirectory, target)))
  );
}
