import { createHash } from 'node:crypto';
import { readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';

import { parseReviewStamps, reviewScope } from '../../templates/hooks/lib/review-ledger.js';
import { readFrontmatterScalar } from '../utils/frontmatter.js';
import { resolveTicketDirectory } from '../utils/product-plan-contract.js';
import { legacyApprovalEvent } from './approval-ledger.js';
import { historicalPlanApproval } from './job.js';

export interface LegacyApprovalCandidate {
  readonly ticket: string;
  readonly planDigest: string;
  readonly contractDigest: string;
  readonly reviewId: string;
  readonly approvalId: string;
}

function inFlightPlan(directory: string, ticket: string): string | undefined {
  const ticketPath = path.join(directory, 'ticket.md');
  const planPath = path.join(directory, 'impl-plan.md');
  if ([directory, ticketPath, planPath].some(file => realpathSync(file) !== file)) return undefined;
  const content = readFileSync(ticketPath, 'utf8');
  const phase = readFrontmatterScalar(content, 'phase');
  const status = readFrontmatterScalar(content, 'status');
  if (
    readFrontmatterScalar(content, 'type') !== 'feature' ||
    !['in_progress', 'blocked'].includes(status ?? '') ||
    !['implement', 'verify'].includes(phase ?? '')
  )
    return undefined;
  return readFrontmatterScalar(content, 'id') === ticket ? planPath : undefined;
}

type StampedReview = ReturnType<typeof parseReviewStamps>[number] & { reviewId: string };

function latestImplementationStamp(directory: string, ledger: string): StampedReview | undefined {
  const scope = reviewScope(path.basename(directory), 'phase', 'plan-implementation');
  const stamp = parseReviewStamps(ledger).findLast(entry => entry.scope === scope);
  if (
    !stamp?.reviewId ||
    stamp.skipReason ||
    !['cross-agent', 'reduced', 'degraded'].includes(stamp.independence ?? '')
  )
    return undefined;
  return { ...stamp, reviewId: stamp.reviewId };
}

/** Capture evidence only. Publication and retirement belong to the ledger transaction. */
export function inspectLegacyApproval(
  cwd: string,
  ticket: string,
  ledger: string,
): LegacyApprovalCandidate | undefined {
  try {
    const root = realpathSync(cwd);
    const directory = resolveTicketDirectory(root, ticket);
    if (!directory) return undefined;
    return inspectPlan(root, ticket, directory, ledger);
  } catch {
    return undefined;
  }
}

function inspectPlan(
  root: string,
  ticket: string,
  directory: string,
  ledger: string,
): LegacyApprovalCandidate | undefined {
  const planPath = inFlightPlan(directory, ticket);
  if (!planPath) return undefined;
  const planDigest = createHash('sha256').update(readFileSync(planPath)).digest('hex');
  const event = legacyApprovalEvent(ledger, ticket, planDigest);
  const stamp = latestImplementationStamp(directory, ledger);
  if (!event || !stamp) return undefined;
  const review = historicalPlanApproval(
    root,
    stamp.reviewId,
    path.relative(root, planPath),
    planDigest,
  );
  if (!review) return undefined;
  const reviewedAt = Date.parse(review.completedAt);
  const approvedAt = Date.parse(event.timestamp);
  if ([reviewedAt, approvedAt].some(time => !Number.isFinite(time)) || reviewedAt > approvedAt)
    return undefined;
  if (
    review.author !== stamp.author ||
    review.reviewer !== stamp.reviewer ||
    review.independence !== stamp.independence
  )
    return undefined;
  return {
    ticket,
    planDigest,
    contractDigest: review.contractDigest,
    reviewId: stamp.reviewId,
    approvalId: event.id,
  };
}
