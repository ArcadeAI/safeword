// Safeword: reading a coordinator review's receipt (ticket PB1GMZ).
//
// The one place that asks the coordinator about a review. `review status`
// revalidates the job record's integrity and re-fingerprints the reviewed
// sources, so a forged record reads as invalid and a review whose sources moved
// reads as stale — nothing here reimplements either check, it consults the one
// that exists.
//
// Both sides of the gate use this: write-review-stamp.ts before writing a claim,
// and the read path before letting a claimed stamp satisfy a gate. The ledger is
// a plain text file, so a line appended directly never passed the write hook —
// checking only there would leave the claim unwitnessed where it is actually
// enforced.
//
// `.js` specifiers (bun resolves them to the .ts sources) so tsc accepts this
// module when the test suite pulls it into the typecheck graph.

import { spawnSync } from 'node:child_process';

import type { ReviewReceipt } from './review-receipt.js';
import { receiptReviewCandidates, reviewChildEnvironment } from '../run-review.js';
import { trustedEnvironment } from './safeword-cli.js';
import { askTrustedSafeword } from './safeword-cli.js';

export function readCoverageStamp(
  project: string,
  ticket: string,
  author?: string,
  reviewer?: string,
  deadline = Date.now() + TOTAL_BUDGET_MS,
) {
  const result = askTrustedSafeword(
    project,
    ['review', 'coverage', 'status', '--ticket', ticket],
    run => {
      if (run.status !== 0) return undefined;
      try {
        const data = JSON.parse(run.stdout).data;
        if (data?.command !== 'review coverage' || data.coverage_version !== 1) return undefined;
        if (data.status !== 'complete')
          return { reason: `Implementation review is open: ${(data.uncovered ?? []).join(', ')}` };
        if (
          !Array.isArray(data.routes) ||
          !data.routes.length ||
          !/^[a-f0-9]{64}$/u.test(data.identity)
        )
          return undefined;
        const matches = data.routes.every(
          (route: { author: string; reviewer: string }) =>
            (!author || route.author === author) && (!reviewer || route.reviewer === reviewer),
        );
        if (!matches)
          return { reason: 'The claimed reviewers differ from the coordinator-reviewed portions' };
        return { identity: String(data.identity), ids: data.review_ids as string[] };
      } catch {
        return undefined;
      }
    },
    deadline,
  );
  return result.kind === 'answered'
    ? result.value
    : { reason: 'A compatible trusted CLI could not verify implementation coverage' };
}

/**
 * Per-route and total budgets. This runs inside blocking hooks (PreToolUse,
 * Stop), so an unresponsive route must not stall the user's tool call: a status
 * lookup is a local record read, and a route that cannot answer in seconds is
 * not going to. Exhausting the budget yields undefined — an unwitnessed claim,
 * which fails closed, rather than a hung hook.
 */
const ROUTE_TIMEOUT_MS = 5000;
const TOTAL_BUDGET_MS = 12_000;

export function readReviewReceipt(
  id: string,
  projectDirectory: string,
  deadline = Date.now() + TOTAL_BUDGET_MS,
): ReviewReceipt | undefined {
  for (const [command, argumentPrefix, workingDirectory] of receiptReviewCandidates(
    projectDirectory,
  )) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) return undefined;

    const run = spawnSync(
      command,
      [...argumentPrefix, 'review', 'status', id, '--json', '--cwd', projectDirectory],
      {
        cwd: workingDirectory,
        encoding: 'utf8',
        // Host settings only: runtime option variables could preload a script
        // that answers for the trusted CLI.
        env: reviewChildEnvironment(trustedEnvironment(projectDirectory), [
          'review',
          'status',
          id,
          '--json',
        ]),
        timeout: Math.min(ROUTE_TIMEOUT_MS, remaining),
      },
    );
    // A route that could not run, said nothing, or answered unintelligibly has
    // not answered — try the next one. Only a parsed reply ends the search, so
    // one broken install does not decide the verdict for the routes behind it.
    if (run.error !== undefined || run.stdout === '') continue;

    let data: Record<string, unknown>;
    try {
      data = (JSON.parse(run.stdout) as { data?: Record<string, unknown> }).data ?? {};
    } catch {
      continue;
    }

    // An id the coordinator does not know reports no review_id back, and a
    // record that answers about a *different* review is no witness for this
    // one — so the reported id has to be the one that was asked about.
    if (data.review_id !== id) continue;

    const text = (field: string): string | undefined =>
      typeof data[field] === 'string' ? (data[field] as string) : undefined;
    // Only status provenance may waive coverage. Legacy raw excluded_targets
    // describe packet output without this verification contract. Never salvage
    // a partially malformed verified list: it is authorization scope.
    if (
      data.review_excluded_targets !== undefined &&
      (!Array.isArray(data.review_excluded_targets) ||
        data.review_excluded_targets.some(target => typeof target !== 'string'))
    )
      continue;
    const receipt = {
      reviewId: id,
      startedAt: text('review_started_at'),
      completedAt: text('review_completed_at'),
      status: text('status'),
      kind: text('review_kind'),
      targets: Array.isArray(data.review_targets)
        ? data.review_targets.filter(target => typeof target === 'string')
        : [],
      excludedTargets: data.review_excluded_targets as string[] | undefined,
      independence: text('independence'),
      authorAgent: text('author_agent'),
      actualReviewer: text('actual_reviewer'),
      reviewerModel: text('reviewer_model'),
    };
    // A legacy CLI may know the id but not expose the provenance fields this
    // gate requires. Let a later current, distribution-owned route answer.
    if (receipt.status === 'approved' && (!receipt.kind || receipt.targets.length === 0)) continue;
    return receipt;
  }
  return undefined;
}

/**
 * One memoized, deadline-bound receipt reader for a single blocking-hook invocation.
 * `totalBudgetMs` is injectable so the shared-deadline behavior can be proved
 * without making the test suite wait for the production twelve-second budget.
 */
export function createReviewReceiptReader(
  projectDirectory: string,
  totalBudgetMs = TOTAL_BUDGET_MS,
) {
  const deadline = Date.now() + totalBudgetMs;
  const receipts = new Map<string, ReviewReceipt | undefined>();
  const coverage = new Map<string, ReturnType<typeof readCoverageStamp>>();
  function read(id: string) {
    if (!receipts.has(id)) receipts.set(id, readReviewReceipt(id, projectDirectory, deadline));
    return receipts.get(id);
  }
  read.coverage = (ticket: string, author?: string, reviewer?: string) => {
    const key = JSON.stringify([ticket, author, reviewer]);
    const cached = coverage.get(key);
    if (cached) return cached;
    const result = readCoverageStamp(projectDirectory, ticket, author, reviewer, deadline);
    coverage.set(key, result);
    return result;
  };
  return read;
}
