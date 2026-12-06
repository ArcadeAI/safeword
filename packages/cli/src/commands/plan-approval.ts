import { createHash, randomUUID } from 'node:crypto';
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from 'node:fs';
import nodePath from 'node:path';
import process from 'node:process';
import { createInterface } from 'node:readline/promises';

import { approvalWriteBoundary } from '../../templates/hooks/lib/approval-compatibility.js';
import { evaluateExecutionPlanningEntry } from '../../templates/hooks/lib/plan-gate.js';
import { type CliResult, createResult } from '../cli-protocol/result.js';
import {
  assertActivePlanningAuthorCopy,
  PlanningContractCopyError,
} from '../planning/author-copy.js';
import {
  appendDesignDecision,
  currentDesignDecision,
  type DesignApprovalBasis,
  withTicketWriteLock,
} from '../review/approval-ledger.js';
import { reviewJobStatus } from '../review/job.js';
import { phaseReviewAdmission } from '../review/phase-admission.js';
import { planningTicketOwner } from '../review/planning-ticket-owner.js';
import { SAFEWORD_SCHEMA } from '../schema.js';
import { resolveNamespaceRoot } from '../utils/configured-paths.js';
import { readFrontmatterScalar } from '../utils/frontmatter.js';
import { getTemplatesDirectory } from '../utils/fs.js';
import { planningContractCopyFailure } from '../utils/planning-contract-copy-failure.js';
import { resolveTicketDirectory } from '../utils/product-plan-contract.js';
import { parseTicketMetadata } from '../utils/ticket-metadata.js';

const EXECUTION_DISCOVERY_HEADING = '### Execution discovery requiring fresh planning review';

type ApprovalStatus = 'approved' | 'declined' | 'not-required' | 'pending';

function interruptApprovalForTest(boundary: 'after-decision' | 'before-decision'): void {
  if (
    process.env.NODE_ENV === 'test' &&
    process.env.SAFEWORD_APPROVAL_TEST_INTERRUPT === boundary
  ) {
    process.exit(86);
  }
}

interface ApprovalContext {
  readonly cwd: string;
  readonly ticketId: string;
  readonly ticketDirectory: string;
  readonly ticketPath: string;
  readonly planPath: string;
  readonly plan: string;
  readonly ledgerPath: string;
  readonly digest: string;
}

function planDigest(content: Buffer): string {
  return createHash('sha256').update(content).digest('hex');
}

function readContext(cwd: string, ticketId: string): ApprovalContext {
  const ticketDirectory = resolveTicketDirectory(cwd, ticketId);
  if (ticketDirectory === undefined) throw new Error(`Ticket "${ticketId}" does not resolve.`);
  const ticketPath = nodePath.join(ticketDirectory, 'ticket.md');
  const planPath = nodePath.join(ticketDirectory, 'impl-plan.md');
  if (!existsSync(ticketPath) || !existsSync(planPath)) {
    throw new Error(`Ticket "${ticketId}" needs ticket.md and impl-plan.md.`);
  }
  const planBytes = readFileSync(planPath);
  return {
    cwd,
    ticketId,
    ticketDirectory,
    ticketPath,
    planPath,
    plan: planBytes.toString('utf8'),
    ledgerPath: nodePath.join(resolveNamespaceRoot(cwd), 'skill-invocations.log'),
    digest: planDigest(planBytes),
  };
}

function designApprovalEnabled(cwd: string): boolean {
  const path = nodePath.join(cwd, '.safeword', 'config.json');
  if (!existsSync(path)) return false;
  try {
    const parsed: unknown = JSON.parse(readFileSync(path, 'utf8'));
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      throw new Error('configuration root must be an object');
    }
    const config = parsed as { designApprovalGate?: unknown };
    return config.designApprovalGate === true;
  } catch {
    throw new Error(
      'Could not determine whether human design approval is required because .safeword/config.json is unreadable or invalid. Repair the configuration before approving the plan.',
    );
  }
}

type AchievedReviewIndependence = 'cross-agent' | 'reduced' | 'degraded';

function currentReview(context: ApprovalContext):
  | {
      readonly ok: true;
      readonly independence: AchievedReviewIndependence;
      readonly basis?: DesignApprovalBasis;
    }
  | { readonly ok: false; readonly reason: string } {
  const ticket = readFileSync(context.ticketPath, 'utf8');
  if (
    ticket.includes(EXECUTION_DISCOVERY_HEADING) &&
    !planningTicketOwner(
      parseTicketMetadata(ticket).metadata,
      nodePath.basename(context.ticketDirectory),
      context.ticketPath,
    )
  ) {
    return {
      ok: false,
      reason:
        'This legacy ticket returned to planning after an Execution review discovery. Convert its retained plan and design decisions to the current planning contract, then obtain a fresh Implementation Plan review before approving it.',
    };
  }
  const gate = evaluateExecutionPlanningEntry(context.ticketDirectory, {
    projectDirectory: context.cwd,
  });
  if (!gate.ok) return { ok: false, reason: latestReviewRejection(context) ?? gate.reason };
  const ledger = existsSync(context.ledgerPath) ? readFileSync(context.ledgerPath, 'utf8') : '';
  const admission = phaseReviewAdmission({
    cwd: context.cwd,
    ticketDirectory: context.ticketDirectory,
    kind: 'plan-implementation',
    target: nodePath.resolve(context.planPath),
    ledger,
    label: 'Implementation Plan',
  });
  if (admission.kind === 'admitted') {
    return {
      ok: true,
      independence: admission.provenance.independence,
      basis: admission.provenance.approvalBasis,
    };
  }
  if (admission.kind === 'rejected' || admission.kind === 'unearned_assurance') {
    return { ok: false, reason: admission.message };
  }
  return {
    ok: false,
    reason:
      latestReviewRejection(context) ??
      'The current Implementation Plan has no current authenticated Implementation Plan review receipt.',
  };
}

type ExecutionDiscovery =
  | {
      readonly destination: 'plan-execution' | 'plan-implementation';
      readonly reviewId: string;
      readonly findings: readonly string[];
    }
  | { readonly destination: 'invalid' };

function reviewTargetsPath(
  data: Record<string, unknown>,
  cwd: string,
  expectedPath: string,
): boolean {
  if (!Array.isArray(data.review_targets)) return false;
  const resolvedExpected = nodePath.resolve(expectedPath);
  return data.review_targets.some(
    target => typeof target === 'string' && nodePath.resolve(cwd, target) === resolvedExpected,
  );
}

function discoveryDestination(
  output: unknown,
  reviewId: string,
  findings: readonly string[],
): ExecutionDiscovery {
  if (typeof output !== 'object' || output === null || Array.isArray(output)) {
    return { destination: 'invalid' };
  }
  const destination = (output as Record<string, unknown>).planning_destination;
  return destination === 'plan-execution' || destination === 'plan-implementation'
    ? { destination, reviewId, findings }
    : { destination: 'invalid' };
}

function currentExecutionDiscovery(context: ApprovalContext): ExecutionDiscovery | undefined {
  const ticket = readFileSync(context.ticketPath, 'utf8');
  const phase = readFrontmatterScalar(ticket, 'phase');
  if (phase !== 'plan-execution' && phase !== 'implement') return undefined;
  const planPath = nodePath.join(context.ticketDirectory, 'execution-plan.md');
  if (!existsSync(planPath)) return undefined;

  const review = reviewJobStatus(context.cwd);
  if (typeof review.data !== 'object' || review.data === null || Array.isArray(review.data)) {
    return undefined;
  }
  const data = review.data as Record<string, unknown>;
  if (
    data.review_kind !== 'plan-execution' ||
    data.status !== 'changes_requested' ||
    !reviewTargetsPath(data, context.cwd, planPath)
  ) {
    return undefined;
  }
  return discoveryDestination(
    data.reviewer_output,
    String(data.review_id),
    review.findings
      .filter(finding => finding.code === 'REVIEWER_FINDING')
      .map(finding => finding.message),
  );
}

/** The ticket notice that forces a fresh Implementation Plan review after a discovery. */
export function executionDiscoveryNotice(
  discovery: Exclude<ExecutionDiscovery, { destination: 'invalid' }>,
): string {
  const messages = [
    `Execution review ${discovery.reviewId} requested Implementation Plan repair.`,
    ...discovery.findings,
  ];
  const quoted = messages.flatMap(message => message.split(/\r?\n/u).map(line => `> ${line}`));
  // The trailing blank line ends the quote, so a later note cannot become a
  // lazy continuation of this binding notice.
  return `\n\n${EXECUTION_DISCOVERY_HEADING}\n\n${quoted.join('\n')}\n\n`;
}

function applyExecutionDiscovery(
  context: ApprovalContext,
  discovery: ExecutionDiscovery,
): CliResult {
  if (discovery.destination !== 'invalid') {
    const ticket = readFileSync(context.ticketPath, 'utf8');
    const currentPhase = readFrontmatterScalar(ticket, 'phase');
    if (currentPhase !== 'plan-execution' && currentPhase !== 'implement') {
      throw new Error(`Ticket is in ${String(currentPhase)}, not plan-execution or implement.`);
    }
    const notice =
      discovery.destination === 'plan-implementation' ? executionDiscoveryNotice(discovery) : '';
    const changed = replaceTicketPhase(context, currentPhase, discovery.destination, notice);
    const target = nodePath.relative(context.cwd, context.ticketPath);
    const implementationDecision = discovery.destination === 'plan-implementation';
    return createResult({
      state: 'action_required',
      changed,
      effects: {
        files: changed ? [{ kind: 'update', target, operation: 'write' }] : [],
      },
      findings: [
        {
          code: 'EXECUTION_DISCOVERY_APPLIED',
          message: implementationDecision
            ? 'The reviewed discovery changes an accepted decision or proof boundary. The ticket returned to Implementation Planning for repair and fresh review.'
            : 'The reviewed discovery changes only execution mechanics. The ticket returned to Execution Planning for repair and fresh review.',
          severity: 'warning',
        },
      ],
      data: {
        command: 'ticket approve-plan',
        ticket_id: context.ticketId,
        planning_destination: discovery.destination,
      },
    });
  }

  return createResult({
    state: 'action_required',
    findings: [
      {
        code: 'EXECUTION_DISCOVERY_INVALID',
        message:
          'The current Execution Plan review did not provide a valid planning destination. Run the review again before changing phase.',
        severity: 'warning',
      },
    ],
    data: {
      command: 'ticket approve-plan',
      ticket_id: context.ticketId,
      planning_destination: discovery.destination,
    },
  });
}

function latestReviewRejection(context: ApprovalContext): string | undefined {
  const review = reviewJobStatus(context.cwd);
  if (typeof review.data !== 'object' || review.data === null || Array.isArray(review.data)) {
    return undefined;
  }
  const data = review.data as Record<string, unknown>;
  if (
    data.status !== 'changes_requested' ||
    data.review_kind !== 'plan-implementation' ||
    !reviewTargetsPath(data, context.cwd, context.planPath)
  ) {
    return undefined;
  }
  const messages = review.findings
    .filter(finding => finding.code === 'REVIEWER_FINDING')
    .map(finding => finding.message)
    .filter(Boolean);
  return messages.length > 0
    ? `Implementation Plan review is blocked: ${messages.join(' ')}`
    : 'The Implementation Plan review requested changes.';
}

function appendReceipt(context: ApprovalContext, status: ApprovalStatus): void {
  mkdirSync(nodePath.dirname(context.ledgerPath), { recursive: true });
  appendFileSync(
    context.ledgerPath,
    `${new Date().toISOString()} cli human-approval:${status} ${JSON.stringify({
      ticket: context.ticketId,
      phase: 'plan-implementation',
      planDigest: context.digest,
    })}\n`,
  );
}

function replaceTicketPhase(
  context: ApprovalContext,
  from: 'implement' | 'plan-execution' | 'plan-implementation',
  to: 'plan-execution' | 'plan-implementation',
  notice = '',
): boolean {
  // A no-op needs no phase write. The decision writer handles its own contention
  // and reports pending even when the ticket already has the requested phase.
  if (readFrontmatterScalar(readFileSync(context.ticketPath, 'utf8'), 'phase') === to) return false;
  return withTicketWriteLock(context.ledgerPath, () => {
    if (
      from === 'implement' &&
      approvalWriteBoundary(context.cwd, context.ticketId) !== 'unrestricted'
    ) {
      throw new Error(
        `This ticket may carry a historical approval. Use safeword ticket return-to-planning ${
          context.ticketId
        } --phase ${to} to record retirement before changing phase.`,
      );
    }
    const ticket = readFileSync(context.ticketPath, 'utf8');
    const phase = readFrontmatterScalar(ticket, 'phase');
    if (phase === to) return false;
    if (phase !== from) throw new Error(`Ticket is in ${String(phase)}, not ${from}.`);
    let pattern = /^phase:[\t ]*implement[\t ]*$/mu;
    if (from === 'plan-implementation') {
      pattern = /^phase:[\t ]*plan-implementation[\t ]*$/mu;
    } else if (from === 'plan-execution') {
      pattern = /^phase:[\t ]*plan-execution[\t ]*$/mu;
    }
    const updated = ticket.replace(pattern, () => `phase: ${to}`);
    if (updated === ticket) {
      throw new Error(`Ticket phase "${from}" could not be updated safely.`);
    }
    const temporary = `${context.ticketPath}.${process.pid}.${randomUUID()}.tmp`;
    writeFileSync(temporary, updated + notice);
    renameSync(temporary, context.ticketPath);
    return true;
  });
}

function scaffoldExecutionPlan(context: ApprovalContext): string | undefined {
  const planPath = nodePath.join(context.ticketDirectory, 'execution-plan.md');
  if (existsSync(planPath)) return undefined;

  const installedPath = '.safeword/templates/execution-plan-template.md';
  const projectTemplatePath = nodePath.join(context.cwd, installedPath);
  const packagedTemplate = SAFEWORD_SCHEMA.ownedFiles[installedPath]?.template;
  if (packagedTemplate === undefined) throw new Error('Execution Plan template is not registered.');
  // Native distributions keep workflow templates in their package.
  const templatePath = existsSync(projectTemplatePath)
    ? projectTemplatePath
    : nodePath.join(getTemplatesDirectory(), packagedTemplate);
  if (!existsSync(templatePath)) {
    throw new Error(
      'The installed Execution Plan template is missing. Repair the Safeword installation before approving the plan.',
    );
  }
  try {
    writeFileSync(planPath, readFileSync(templatePath, 'utf8'), { flag: 'wx' });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') return undefined;
    throw error;
  }
  return nodePath.relative(context.cwd, planPath);
}

function advanceToExecutionPlanning(context: ApprovalContext): string[] {
  const planTarget = scaffoldExecutionPlan(context);
  const ticketChanged = replaceTicketPhase(context, 'plan-implementation', 'plan-execution');
  return [
    ...(planTarget === undefined ? [] : [planTarget]),
    ...(ticketChanged ? [nodePath.relative(context.cwd, context.ticketPath)] : []),
  ];
}

function reconcilePhaseWithCurrentDecision(
  context: ApprovalContext,
  basis: DesignApprovalBasis,
):
  | { readonly decision: 'approved' | 'declined'; readonly changedFiles: readonly string[] }
  | undefined {
  const changedFiles = new Set<string>();
  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (presentedApproachDrift(context, basis) !== undefined) return undefined;
    const decision = currentDesignDecision(
      context.ledgerPath,
      context.ticketId,
      context.digest,
      basis,
    );
    if (decision === undefined) return undefined;
    if (decision === 'approved') {
      for (const target of advanceToExecutionPlanning(context)) changedFiles.add(target);
    } else if (replaceTicketPhase(context, 'plan-execution', 'plan-implementation')) {
      changedFiles.add(nodePath.relative(context.cwd, context.ticketPath));
    }
    if (
      currentDesignDecision(context.ledgerPath, context.ticketId, context.digest, basis) ===
      decision
    ) {
      return { decision, changedFiles: [...changedFiles] };
    }
  }
  return undefined;
}

function result(
  context: ApprovalContext,
  status: ApprovalStatus,
  changedFiles: readonly string[],
  finding?: string,
  options: {
    readonly severity?: 'info' | 'warning';
    readonly achievedIndependence?: AchievedReviewIndependence;
  } = {},
): CliResult {
  let state: CliResult['state'] = changedFiles.length > 0 ? 'changed' : 'healthy';
  if (status === 'pending') state = 'action_required';
  return createResult({
    state,
    changed: changedFiles.length > 0,
    effects: {
      files: changedFiles.map(target => ({ kind: 'update', target, operation: 'write' })),
    },
    findings:
      finding === undefined
        ? []
        : [
            {
              code: 'PLAN_APPROVAL_STATUS',
              message: finding,
              severity: options.severity ?? 'warning',
            },
          ],
    nextActions:
      status === 'pending'
        ? [
            {
              kind: 'human',
              instruction: `Run safeword ticket approve-plan ${context.ticketId} in an interactive terminal.`,
              mutates: false,
              requiresHuman: true,
            },
          ]
        : [],
    data: {
      command: 'ticket approve-plan',
      ticket_id: context.ticketId,
      approval_status: status,
      plan_digest: context.digest,
      ...(options.achievedIndependence !== undefined && {
        achieved_independence: options.achievedIndependence,
      }),
    },
  });
}

async function askForApproval(plan: string): Promise<boolean> {
  process.stdout.write(`${plan.replace(/\n?$/u, '\n')}\n`);
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await prompt.question('Approve this reviewed Implementation Plan? [y/N] ');
    return ['y', 'yes'].includes(answer.trim().toLowerCase());
  } finally {
    prompt.close();
  }
}

function settledDecisionChanges(
  ledgerTarget: string,
  appended: 'existing' | 'written',
  changedFiles: readonly string[],
): string[] {
  return [...new Set([...(appended === 'written' ? [ledgerTarget] : []), ...changedFiles])];
}

function settleInteractiveDecision(
  context: ApprovalContext,
  basis: DesignApprovalBasis,
  accepted: boolean,
  achievedIndependence: AchievedReviewIndependence,
  returnedToPlanning = false,
): CliResult {
  const ledgerTarget = nodePath.relative(context.cwd, context.ledgerPath);
  const submittedStatus = accepted ? 'approved' : 'declined';
  interruptApprovalForTest('before-decision');
  const appended = appendDesignDecision(
    context.ledgerPath,
    {
      basis,
      authorityRef: 'interactive-cli',
      decision: submittedStatus,
      planDigest: context.digest,
      ticket: context.ticketId,
    },
    () => presentedApproachDrift(context, basis) === undefined,
  );
  if (appended.status === 'pending') {
    return result(
      context,
      'pending',
      returnedToPlanning ? [nodePath.relative(context.cwd, context.ticketPath)] : [],
      'Human design authority could not be recorded safely; approval remains pending.',
      { achievedIndependence },
    );
  }
  interruptApprovalForTest('after-decision');
  const reconciled = reconcilePhaseWithCurrentDecision(context, basis);
  if (reconciled === undefined) {
    return result(
      context,
      'pending',
      settledDecisionChanges(
        ledgerTarget,
        appended.status,
        returnedToPlanning ? [nodePath.relative(context.cwd, context.ticketPath)] : [],
      ),
      'The current human design decision changed while the ticket phase was being reconciled; approval remains pending.',
      { achievedIndependence },
    );
  }
  const status = reconciled.decision;
  const planPath = nodePath.relative(context.cwd, context.planPath);
  return result(
    context,
    status,
    settledDecisionChanges(ledgerTarget, appended.status, [
      ...reconciled.changedFiles,
      ...(returnedToPlanning ? [nodePath.relative(context.cwd, context.ticketPath)] : []),
    ]),
    status === 'approved'
      ? `Approved approach: ${planPath} at ${context.digest}.`
      : `Declined approach: ${planPath}. It remains in Implementation Planning for repair.`,
    { severity: status === 'approved' ? 'info' : 'warning', achievedIndependence },
  );
}

function currentApprovalResult(
  context: ApprovalContext,
  basis: DesignApprovalBasis,
  achievedIndependence: AchievedReviewIndependence,
): CliResult | undefined {
  if (
    currentDesignDecision(context.ledgerPath, context.ticketId, context.digest, basis) !==
    'approved'
  ) {
    return undefined;
  }
  const reconciled = reconcilePhaseWithCurrentDecision(context, basis);
  if (reconciled?.decision !== 'approved') {
    return result(
      context,
      'pending',
      reconciled?.changedFiles ?? [],
      'The current human design decision changed while the ticket phase was being reconciled; approval remains pending.',
      { achievedIndependence },
    );
  }
  return result(
    context,
    'approved',
    reconciled.changedFiles,
    `Existing approval remains current for ${nodePath.relative(context.cwd, context.planPath)} at ${context.digest}.`,
    { severity: 'info', achievedIndependence },
  );
}

/**
 * The human answered for the bytes shown at the prompt. Before that answer becomes
 * authority, confirm the plan still has those bytes and its review is still current
 * (a bound planning dependency may have changed while the prompt was open).
 */
function presentedApproachDrift(
  context: ApprovalContext,
  basis: DesignApprovalBasis,
): string | undefined {
  const planPath = nodePath.relative(context.cwd, context.planPath);
  const recovery = `No decision was recorded. Obtain a current Implementation Plan review, then rerun safeword ticket approve-plan ${context.ticketId}.`;
  let current: ApprovalContext;
  try {
    current = readContext(context.cwd, context.ticketId);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return `${planPath} could not be reread after the approval prompt (${reason}). ${recovery}`;
  }
  if (current.digest !== context.digest) {
    return `${planPath} changed while the approval prompt was open (presented ${context.digest}, now ${current.digest}). ${recovery}`;
  }
  const review = currentReview(current);
  if (!review.ok) {
    return `The Implementation Plan review stopped being current while the approval prompt was open: ${review.reason} ${recovery}`;
  }
  if (
    review.basis?.contextDigest !== basis.contextDigest ||
    review.basis.contractDigest !== basis.contractDigest ||
    review.basis.contextVersion !== basis.contextVersion
  )
    return `Accepted requirements or the planning contract changed while the approval prompt was open. ${recovery}`;
  return undefined;
}

function presentedApproachRefusal(
  context: ApprovalContext,
  basis: DesignApprovalBasis,
  achievedIndependence: AchievedReviewIndependence,
  returnedToPlanning: boolean,
): CliResult | undefined {
  const drift = presentedApproachDrift(context, basis);
  if (drift === undefined) return undefined;
  return result(
    context,
    'pending',
    returnedToPlanning ? [nodePath.relative(context.cwd, context.ticketPath)] : [],
    drift,
    { achievedIndependence },
  );
}

async function approve(context: ApprovalContext, noInput: boolean): Promise<CliResult> {
  assertActivePlanningAuthorCopy(context.cwd, 'plan-implementation');
  const executionDiscovery = currentExecutionDiscovery(context);
  if (executionDiscovery !== undefined) {
    return applyExecutionDiscovery(context, executionDiscovery);
  }
  const approvalRequired = designApprovalEnabled(context.cwd);
  const review = currentReview(context);
  if (!review.ok) {
    return result(context, 'pending', [], review.reason);
  }

  const ledgerTarget = nodePath.relative(context.cwd, context.ledgerPath);
  if (!approvalRequired) {
    appendReceipt(context, 'not-required');
    const advanced = advanceToExecutionPlanning(context);
    return result(context, 'not-required', [ledgerTarget, ...advanced], undefined, {
      achievedIndependence: review.independence,
    });
  }

  return approveWithCurrentReview(context, noInput, review);
}

async function approveWithCurrentReview(
  context: ApprovalContext,
  noInput: boolean,
  review: Extract<ReturnType<typeof currentReview>, { ok: true }>,
): Promise<CliResult> {
  const basis = review.basis;
  if (basis === undefined) {
    return result(
      context,
      'pending',
      [],
      'Obtain a current Implementation Plan review that binds the accepted requirements and contract before approving the approach.',
    );
  }
  const ledgerTarget = nodePath.relative(context.cwd, context.ledgerPath);
  const ticketTarget = nodePath.relative(context.cwd, context.ticketPath);
  const existingApproval = currentApprovalResult(context, basis, review.independence);
  if (existingApproval !== undefined) return existingApproval;

  const returnedToPlanning = replaceTicketPhase(context, 'plan-execution', 'plan-implementation');

  if (noInput || !process.stdin.isTTY || !process.stdout.isTTY) {
    appendReceipt(context, 'pending');
    return result(
      context,
      'pending',
      [ledgerTarget, ...(returnedToPlanning ? [ticketTarget] : [])],
      'Human design approval is pending; the ticket remains in Implementation Planning.',
      { achievedIndependence: review.independence },
    );
  }

  const accepted = await askForApproval(context.plan);
  return (
    presentedApproachRefusal(context, basis, review.independence, returnedToPlanning) ??
    settleInteractiveDecision(context, basis, accepted, review.independence, returnedToPlanning)
  );
}

export async function approvePlanResult(
  cwd: string,
  ticketId: string,
  options: { readonly noInput: boolean },
): Promise<CliResult> {
  try {
    return await approve(readContext(cwd, ticketId), options.noInput);
  } catch (error) {
    if (error instanceof PlanningContractCopyError)
      return planningContractCopyFailure(error, 'ticket approve-plan');
    return createResult({
      state: 'failed',
      errors: [
        {
          code: 'PLAN_APPROVAL_FAILED',
          message: error instanceof Error ? error.message : String(error),
          retryable: false,
        },
      ],
      data: { command: 'ticket approve-plan', ticket_id: ticketId },
    });
  }
}
