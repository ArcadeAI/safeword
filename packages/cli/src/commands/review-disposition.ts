import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import nodePath from 'node:path';
import process from 'node:process';
import { createInterface } from 'node:readline/promises';

import { parseDocument } from 'yaml';

import { type CliResult, createResult } from '../cli-protocol/result.js';
import { withTicketWriteLock } from '../review/approval-ledger.js';
import { terminalSafeReviewerText } from '../review/coordinator.js';
import { hasRecordedPlanningBasis, reviewJobStatus, withFileLock } from '../review/job.js';
import { toReviewPath } from '../review/packet.js';
import {
  acceptedBoundaryDigest,
  reviewDispositionFindingFingerprint,
} from '../review/planning-accepted-boundary.js';
import { resolveNamespaceRoot } from '../utils/configured-paths.js';
import { resolveTicketDirectory } from '../utils/product-plan-contract.js';
import { parseTicketMetadata } from '../utils/ticket-metadata.js';

const command = 'ticket record-review-disposition';
type PlanningReviewKind = 'quality-review' | 'plan-implementation' | 'plan-execution';
type Finding = { readonly severity: 'info' | 'warning' | 'error'; readonly message: string };

export interface RecordReviewDispositionRequest {
  readonly cwd: string;
  readonly ticketId: string;
  readonly reviewId: string;
  readonly findingNumber: string;
  readonly reason: string;
  readonly disputeClass?: string;
  readonly evidence?: string;
  readonly noInput: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isPlanningKind(value: unknown): value is PlanningReviewKind {
  return ['quality-review', 'plan-implementation', 'plan-execution'].includes(String(value));
}

function pending(
  request: RecordReviewDispositionRequest,
  kind: PlanningReviewKind,
  finding: Finding,
): CliResult {
  return createResult({
    state: 'action_required',
    findings: [
      {
        code: 'REVIEW_DISPOSITION_PENDING',
        message: `Declining this ${finding.severity} finding requires interactive confirmation: ${terminalSafeReviewerText(finding.message)}`,
        severity: 'warning',
      },
    ],
    data: {
      command,
      status: 'pending',
      ticket_id: request.ticketId,
      review_id: request.reviewId,
      review_kind: kind,
      finding: finding.message,
      reason: request.reason,
    },
  });
}

function currentBoundaryDigest(cwd: string, ticketPath: string, content: string): string {
  const { metadata } = parseTicketMetadata(content);
  const parent =
    typeof metadata.parent === 'string' ? resolveTicketDirectory(cwd, metadata.parent) : undefined;
  if (metadata.parent !== undefined && parent === undefined)
    throw new Error('The declared parent Product Plan does not resolve.');
  const specPath = nodePath.join(parent ?? nodePath.dirname(ticketPath), 'spec.md');
  return acceptedBoundaryDigest(content, readFileSync(specPath, 'utf8'));
}

function dispositionRecord(
  request: RecordReviewDispositionRequest,
  kind: PlanningReviewKind,
  finding: Finding,
  boundaryDigest: string,
  origin?: string,
) {
  return {
    version: origin === undefined ? 1 : 2,
    ...(origin !== undefined && {
      origin_agent: origin,
      ticket_id: request.ticketId,
      finding_number: Number(request.findingNumber),
      dispute_class: request.disputeClass,
      evidence: request.evidence,
    }),
    review_id: request.reviewId,
    review_kind: kind,
    finding_fingerprint: reviewDispositionFindingFingerprint(finding.severity, finding.message),
    finding_severity: finding.severity,
    finding_message: finding.message,
    accepted_boundary_digest: boundaryDigest,
    disposition: origin === undefined ? 'declined' : 'unresolved-blocking',
    reason: request.reason,
  };
}

function addDisposition(content: string, entry: ReturnType<typeof dispositionRecord>): string {
  const match = /^(---\r?\n)([\s\S]*?)(\r?\n---(?:\r?\n|$))/u.exec(content);
  if (match === null) throw new Error('The ticket has no valid frontmatter.');
  const document = parseDocument(match[2] ?? '', { uniqueKeys: true });
  if (document.errors.length > 0) throw new Error('The ticket has invalid frontmatter.');
  const metadata: unknown = document.toJS();
  if (!isRecord(metadata)) throw new Error('The ticket has invalid frontmatter.');
  const existing = metadata.review_dispositions;
  if (existing !== undefined && !Array.isArray(existing))
    throw new Error('The ticket review dispositions are invalid.');
  const records = Array.isArray(existing) ? existing : [];
  if (
    entry.disposition === 'unresolved-blocking' &&
    records.some(
      record =>
        isRecord(record) &&
        record.disposition === 'unresolved-blocking' &&
        record.review_id === entry.review_id &&
        record.finding_fingerprint === entry.finding_fingerprint,
    )
  )
    return content;
  document.set('review_dispositions', [...records, entry]);
  return `${match[1]}${document.toString({ lineWidth: 0 }).trimEnd()}${match[3]}${content.slice(match[0].length)}`;
}

async function confirm(finding: Finding, boundaryDigest: string, reason: string): Promise<boolean> {
  process.stderr.write(
    `Finding (${finding.severity}): ${terminalSafeReviewerText(finding.message)}\nAccepted boundary: ${boundaryDigest}\nDecline reason: ${reason}\n`,
  );
  const prompt = createInterface({ input: process.stdin, output: process.stderr });
  try {
    const answer = await prompt.question('Record this decline in the ticket? [y/N] ');
    return ['y', 'yes'].includes(answer.trim().toLowerCase());
  } finally {
    prompt.close();
  }
}

// The independent provenance and finding checks are one trust boundary.
// eslint-disable-next-line complexity -- Every independent condition authenticates the selected finding.
function selectedFinding(
  data: Record<string, unknown>,
  findingNumber: string,
  expectedTarget: string,
  blocking: boolean,
): Finding | undefined {
  const targets = data.review_targets;
  const output = data.reviewer_output;
  const findings = isRecord(output) ? output.findings : undefined;
  const index = Number(findingNumber) - 1;
  const finding: unknown = Array.isArray(findings) ? findings[index] : undefined;
  if (
    !Array.isArray(targets) ||
    targets.length !== 1 ||
    targets[0] !== expectedTarget ||
    !Number.isSafeInteger(index) ||
    !isRecord(finding) ||
    (finding.severity !== 'error' &&
      finding.severity !== 'info' &&
      finding.severity !== 'warning') ||
    blocking !== (finding.severity === 'error') ||
    typeof finding.message !== 'string' ||
    finding.message.trim() === ''
  )
    return undefined;
  return { severity: finding.severity, message: finding.message };
}

function currentReview(
  cwd: string,
  reviewId: string,
  blocking: boolean,
): Record<string, unknown> | undefined {
  const data = reviewJobStatus(cwd, reviewId).data;
  const expectedStatus = blocking ? 'changes_requested' : 'approved';
  return isRecord(data) &&
    data.status === expectedStatus &&
    (!blocking ||
      (data.review_kind !== 'quality-review' && typeof data.actual_reviewer === 'string')) &&
    isPlanningKind(data.review_kind) &&
    isRecord(data.review_identity)
    ? data
    : undefined;
}

function writeUnavailable(message: string): CliResult {
  return createResult({
    state: 'action_required',
    findings: [{ code: 'REVIEW_DISPOSITION_WRITE_UNAVAILABLE', message, severity: 'warning' }],
    data: { command, status: 'pending' },
  });
}

function replaceTicket(ticketPath: string, content: string): void {
  const temporary = `${ticketPath}.${randomUUID()}.tmp`;
  try {
    writeFileSync(temporary, content, { flag: 'wx', mode: statSync(ticketPath).mode & 0o777 });
    renameSync(temporary, ticketPath);
  } finally {
    if (existsSync(temporary)) unlinkSync(temporary);
  }
}

// eslint-disable-next-line max-params -- Keep the captured CAS inputs explicit at the write boundary.
function writeDisposition(
  request: RecordReviewDispositionRequest,
  ticketPath: string,
  kind: PlanningReviewKind,
  finding: Finding,
  before: string,
  boundaryDigest: string,
  origin?: string,
): CliResult {
  const lockPath = `${ticketPath}.review-disposition.lock`;
  try {
    return withFileLock(lockPath, () =>
      withTicketWriteLock(
        nodePath.join(resolveNamespaceRoot(request.cwd), 'skill-invocations.log'),
        () => {
          if (
            readFileSync(ticketPath, 'utf8') !== before ||
            currentBoundaryDigest(request.cwd, ticketPath, before) !== boundaryDigest ||
            currentReview(request.cwd, request.reviewId, request.disputeClass !== undefined) ===
              undefined
          )
            return createResult({
              state: 'action_required',
              findings: [
                {
                  code: 'REVIEW_DISPOSITION_STALE',
                  message:
                    'The ticket, accepted boundary, or review changed during confirmation. Refresh the review and confirm the finding again.',
                  severity: 'warning',
                },
              ],
              data: { command, status: 'pending', review_id: request.reviewId },
            });
          const next = addDisposition(
            before,
            dispositionRecord(request, kind, finding, boundaryDigest, origin),
          );
          if (next !== before) replaceTicket(ticketPath, next);
          return createResult({
            state: origin === undefined ? 'changed' : 'action_required',
            changed: next !== before,
            ...(origin !== undefined && {
              findings: [
                {
                  code: 'UNRESOLVED_BLOCKING_FINDING',
                  severity: 'warning' as const,
                  message:
                    'The plan remains unapproved. Correct the plan or review basis and request a fresh review.',
                },
              ],
            }),
            effects: {
              files:
                next === before
                  ? []
                  : [
                      {
                        kind: 'update',
                        target: nodePath.relative(request.cwd, ticketPath),
                        operation: 'write',
                      },
                    ],
            },
            data: {
              command,
              status: origin === undefined ? 'recorded' : 'pending',
              ...(origin !== undefined && {
                disposition: 'unresolved-blocking',
                origin_agent: origin,
                finding_fingerprint: reviewDispositionFindingFingerprint(
                  finding.severity,
                  finding.message,
                ),
                action_owner: 'author',
              }),
              ticket_id: request.ticketId,
              review_id: request.reviewId,
            },
          });
        },
      ),
    );
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return writeUnavailable(
      `The ticket or lock could not be updated atomically: ${reason}. Check the ticket before retrying.`,
    );
  }
}

function needsConfirmation(request: RecordReviewDispositionRequest): boolean {
  return request.noInput || !process.stdin.isTTY || !process.stderr.isTTY;
}

function invalidRequest(request: RecordReviewDispositionRequest): CliResult | undefined {
  if (request.reason.trim() === '') {
    return createResult({
      state: 'failed',
      errors: [
        {
          code: 'DISPOSITION_REASON_REQUIRED',
          message: 'Give a reason for declining this finding.',
          retryable: false,
        },
      ],
      data: { command },
    });
  }
  if (
    (request.disputeClass !== undefined || request.evidence !== undefined) &&
    (!['correctness', 'relevance'].includes(request.disputeClass ?? '') ||
      !request.evidence?.trim())
  ) {
    return createResult({
      state: 'failed',
      errors: [
        {
          code: 'INVALID_BLOCKING_DISPUTE',
          message:
            'Supply correctness or relevance and cite the accepted requirement or plan text with --evidence.',
          retryable: false,
        },
      ],
    });
  }
  return undefined;
}

function missingReview(request: RecordReviewDispositionRequest): CliResult {
  return createResult({
    state: 'action_required',
    findings: [
      {
        code: 'REVIEW_NOT_CURRENT',
        message:
          request.disputeClass === undefined
            ? 'The named review is not an authenticated current planning approval.'
            : 'Select a current authenticated Implementation or Execution Plan review that requested changes.',
        severity: 'warning',
      },
    ],
    data: { command, status: 'pending', review_id: request.reviewId },
  });
}

// eslint-disable-next-line complexity -- Preserve distinct pending and failed outcomes at the public command boundary.
export async function recordReviewDisposition(
  request: RecordReviewDispositionRequest,
): Promise<CliResult> {
  const invalid = invalidRequest(request);
  if (invalid !== undefined) return invalid;
  const directory = resolveTicketDirectory(request.cwd, request.ticketId);
  const ticketPath = directory === undefined ? undefined : nodePath.join(directory, 'ticket.md');
  if (ticketPath === undefined || !existsSync(ticketPath)) {
    return createResult({
      state: 'failed',
      errors: [
        { code: 'TICKET_NOT_FOUND', message: 'The ticket does not resolve.', retryable: false },
      ],
      data: { command },
    });
  }
  const data = currentReview(request.cwd, request.reviewId, request.disputeClass !== undefined);
  if (data === undefined) return missingReview(request);
  if (
    request.disputeClass !== undefined &&
    !hasRecordedPlanningBasis(request.cwd, request.reviewId)
  ) {
    return createResult({
      state: 'action_required',
      findings: [
        {
          code: 'REVIEW_DISPUTE_BASELINE_MISSING',
          severity: 'warning',
          message:
            'Run a fresh review of this plan to capture its current decisions, then record the dispute against that review.',
        },
      ],
    });
  }
  const kind = data.review_kind as PlanningReviewKind;
  const targetName = {
    'quality-review': 'spec.md',
    'plan-implementation': 'impl-plan.md',
    'plan-execution': 'execution-plan.md',
  }[kind];
  const targetPath = nodePath.join(nodePath.dirname(ticketPath), targetName);
  const expectedTarget = toReviewPath(nodePath.relative(request.cwd, targetPath));
  const selected = selectedFinding(
    data,
    request.findingNumber,
    expectedTarget,
    request.disputeClass !== undefined,
  );
  if (selected === undefined) {
    return createResult({
      state: 'failed',
      errors: [
        {
          code: 'INVALID_REVIEW_FINDING',
          message:
            request.disputeClass === undefined
              ? 'Select one warning or info finding from this ticket’s authenticated review.'
              : 'Select an error from this ticket’s authenticated plan review.',
          retryable: false,
        },
      ],
      data: { command },
    });
  }
  if (request.disputeClass === undefined && needsConfirmation(request))
    return pending(request, kind, selected);
  const before = readFileSync(ticketPath, 'utf8');
  let boundaryDigest: string;
  try {
    boundaryDigest = currentBoundaryDigest(request.cwd, ticketPath, before);
  } catch {
    return createResult({
      state: 'failed',
      errors: [
        {
          code: 'REVIEW_DISPOSITION_BOUNDARY_INVALID',
          message:
            'The accepted ticket and Product Plan boundary cannot be read. Repair them before recording a decline.',
          retryable: false,
        },
      ],
      data: { command },
    });
  }
  if (request.disputeClass !== undefined)
    return writeDisposition(
      { ...request, ticketId: (data.review_identity as { ticket_id: string }).ticket_id },
      ticketPath,
      kind,
      selected,
      before,
      boundaryDigest,
      data.actual_reviewer as string,
    );
  if (!(await confirm(selected, boundaryDigest, request.reason)))
    return pending(request, kind, selected);
  return writeDisposition(request, ticketPath, kind, selected, before, boundaryDigest);
}
