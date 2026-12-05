import { existsSync, readFileSync } from 'node:fs';
import nodePath from 'node:path';

import { type AgentSelectionError, parseAgentSelection } from './agent-selection.js';
import { architectureHandler } from './architecture-handlers.js';
import {
  codexBootstrapHandler,
  codexCleanGuidanceHandler,
  codexMutationHandler,
  codexStatusHandler,
} from './codex-handlers.js';
import type { CommandHandler, CommandInvocation } from './handler.js';
import { withLegacyRawJsonGuidance } from './legacy-raw-json.js';
import { onlineRequired } from './online-required.js';
import { stringOption } from './option-values.js';
import { isPlanIdentity, malformedPlanIdentity } from './plan.js';
import { shellQuote } from './replay-command.js';
import { type CliResult, createResult, invalidOperand } from './result.js';
import {
  retroReconcileHandler,
  retroRelayDiscardHandler,
  retroRelayRetryHandler,
  retroRunHandler,
  retroSignalsHandler,
} from './retro-handlers.js';
import {
  executableRedGateHandler,
  retrospectiveAttestHandler,
  retrospectiveCloseAttestHandler,
  retrospectiveCloseGateHandler,
  retrospectiveGateHandler,
  retrospectiveObserveHandler,
  reviewAdvanceIntakeHandler,
  reviewCancelHandler,
  reviewContinueHandler,
  reviewPrInspectHandler,
  reviewPrPublicationHandler,
  reviewPrReadinessHandler,
  reviewRoutesListHandler,
  reviewRoutesResetHandler,
  reviewRoutesSetHandler,
  reviewRunHandler,
  reviewStatusHandler,
} from './review-handlers.js';
import {
  ticketListHandler,
  ticketNewHandler,
  ticketReconcileParentHandler,
  trackerHandler,
} from './tracker-ticket-handlers.js';

function notConfigured(command: string): CliResult {
  return createResult({
    state: 'action_required',
    findings: [
      {
        code: 'PROJECT_NOT_CONFIGURED',
        message: 'Safeword is not configured in this project.',
        severity: 'warning',
      },
    ],
    nextActions: [{ command: 'safeword install', mutates: true, requiresHuman: false }],
    data: { command },
  });
}

function invalidAgentSelection(command: string, error: AgentSelectionError): CliResult {
  return createResult({
    state: 'failed',
    errors: [{ ...error, retryable: false }],
    data: { command },
  });
}

type ConfigInspection =
  { readonly matches: true } | { readonly matches: false; readonly reason: 'missing' | 'drifted' };

function configCheckResult(inspection: ConfigInspection): CliResult {
  if (inspection.matches) {
    return createResult({
      state: 'healthy',
      data: { command: 'project sync-config', in_sync: true },
    });
  }
  const driftCode = inspection.reason === 'missing' ? 'CONFIG_MISSING' : 'CONFIG_DRIFTED';
  return createResult({
    state: 'action_required',
    findings: [
      {
        code: driftCode,
        message: 'Dependency-cruiser configuration needs regeneration.',
        severity: 'warning',
      },
    ],
    nextActions: [
      {
        command: 'safeword project sync-config',
        mutates: true,
        requiresHuman: false,
      },
    ],
    data: { command: 'project sync-config', in_sync: false },
  });
}

function completeConfigInspection(
  generated: ConfigInspection,
  mainConfigExists: boolean,
): ConfigInspection {
  return generated.matches && !mainConfigExists ? { matches: false, reason: 'missing' } : generated;
}

function syncedConfigResult(
  inspection: ConfigInspection,
  files: CliResult['effects']['files'],
): CliResult {
  let state: CliResult['state'] = files.length === 0 ? 'healthy' : 'changed';
  if (!inspection.matches) state = 'action_required';
  return createResult({
    state,
    changed: files.length > 0,
    effects: { files },
    findings: inspection.matches ? [] : configCheckResult(inspection).findings,
    data: { command: 'project sync-config', in_sync: inspection.matches },
  });
}

async function statusHandler(invocation: CommandInvocation): Promise<CliResult> {
  const parsed = parseAgentSelection(invocation.options.agents);
  if (!parsed.ok) return invalidAgentSelection('status', parsed.error);
  const { observeLifecycleStatus } = await import('../lifecycle/status.js');
  return observeLifecycleStatus(
    invocation.cwd,
    parsed.selection.agents,
    process.env,
    invocation.offline,
  );
}

async function conformanceHandler(invocation: CommandInvocation): Promise<CliResult> {
  const parsed = parseAgentSelection(invocation.options.agents);
  if (!parsed.ok) return invalidAgentSelection('conformance', parsed.error);
  if (parsed.selection.agents.length !== 1 || parsed.selection.agents[0] !== 'opencode') {
    return createResult({
      state: 'failed',
      errors: [
        {
          code: 'CONFORMANCE_AGENT_UNSUPPORTED',
          message: 'Conformance currently requires exactly --agents=opencode.',
          retryable: false,
        },
      ],
      data: { command: 'conformance' },
    });
  }
  const { runOpenCodeConformance } = await import('../opencode/conformance.js');
  return runOpenCodeConformance(process.env);
}

async function doctorHandler(invocation: CommandInvocation): Promise<CliResult> {
  const parsed = parseAgentSelection(invocation.options.agents);
  if (!parsed.ok) return invalidAgentSelection('doctor', parsed.error);
  const { diagnoseLifecycle } = await import('../lifecycle/doctor.js');
  return diagnoseLifecycle(invocation.cwd, parsed.selection.agents);
}

async function installHandler(invocation: CommandInvocation): Promise<CliResult> {
  const { installLifecycle } = await import('../lifecycle/commands.js');
  return installLifecycle(invocation, {
    installClaude: () => claudeInstallHandler(invocation),
    installCodex: () => codexMutationHandler('codex install', invocation),
  });
}

async function claudeInstallHandler(invocation: CommandInvocation): Promise<CliResult> {
  if (invocation.offline) return onlineRequired('claude install');
  const requestedScope = invocation.options.scope ?? 'project';
  if (requestedScope !== 'project' && requestedScope !== 'user') {
    return createResult({
      state: 'failed',
      errors: [
        {
          code: 'CLI_ARGUMENT_INVALID',
          message: 'Claude plugin scope must be either project or user.',
          retryable: false,
        },
      ],
      data: { command: 'claude install' },
    });
  }
  const { installClaudePlugin } = await import('../claude-plugin/profile.js');
  return installClaudePlugin(invocation.cwd, requestedScope);
}

async function claudeStatusHandler(invocation: CommandInvocation): Promise<CliResult> {
  const { observeClaudeStatus } = await import('../claude-plugin/status.js');
  return observeClaudeStatus(invocation.cwd);
}

async function claudeCleanupHandler(invocation: CommandInvocation): Promise<CliResult> {
  const { cleanupClaudeLegacy } = await import('../claude-plugin/cleanup-command.js');
  return cleanupClaudeLegacy(invocation.cwd, {
    assumeYes: invocation.options.yes === true,
    plan: stringOption(invocation.options, 'plan'),
  });
}

async function claudeRecoverHandler(invocation: CommandInvocation): Promise<CliResult> {
  const { recoverClaudeCleanup } = await import('../claude-plugin/cleanup.js');
  return recoverClaudeCleanup(invocation.cwd);
}

async function planHandler(invocation: CommandInvocation): Promise<CliResult> {
  const { planLifecycle } = await import('../lifecycle/commands.js');
  return planLifecycle(invocation);
}

async function removeHandler(invocation: CommandInvocation): Promise<CliResult> {
  const suppliedPlan = stringOption(invocation.options, 'plan');
  if (suppliedPlan !== undefined && !isPlanIdentity(suppliedPlan)) {
    return malformedPlanIdentity('remove');
  }
  const { removeProject } = await import('../commands/remove.js');
  return removeProject(invocation.cwd, {
    full: invocation.options.full === true,
    yes: invocation.options.yes === true,
    plan: suppliedPlan,
    offline: invocation.offline,
  });
}

async function uninstallHandler(invocation: CommandInvocation): Promise<CliResult> {
  const { uninstallLifecycle } = await import('../lifecycle/commands.js');
  const result = await uninstallLifecycle(invocation);
  if (result.state !== 'healthy' && result.state !== 'changed') return result;
  const { remoteWorkflowUninstallFinding } = await import('../commands/test-execution.js');
  const finding = remoteWorkflowUninstallFinding(invocation.cwd);
  return finding === undefined ? result : { ...result, findings: [...result.findings, finding] };
}

async function syncConfigHandler(invocation: CommandInvocation): Promise<CliResult> {
  const safewordDirectory = nodePath.join(invocation.cwd, '.safeword');
  if (!existsSync(safewordDirectory)) return notConfigured('project sync-config');

  const { buildArchitecture, inspectConfig, syncConfigCore } =
    await import('../commands/sync-config.js');
  const architecture = buildArchitecture(invocation.cwd);
  const before = inspectConfig(invocation.cwd, architecture);
  const mainConfigExists = existsSync(nodePath.join(invocation.cwd, '.dependency-cruiser.cjs'));
  const generatedConfigExists = existsSync(
    nodePath.join(invocation.cwd, '.safeword/depcruise-config.cjs'),
  );
  if (invocation.options.check === true) {
    return configCheckResult(completeConfigInspection(before, mainConfigExists));
  }

  if (before.matches && mainConfigExists) {
    return createResult({
      state: 'healthy',
      data: { command: 'project sync-config', in_sync: true },
    });
  }

  const synced = syncConfigCore(invocation.cwd, architecture);
  const files = [
    ...(synced.generatedConfig
      ? [
          {
            kind: generatedConfigExists ? 'update' : 'create',
            target: '.safeword/depcruise-config.cjs',
          },
        ]
      : []),
    ...(synced.createdMainConfig ? [{ kind: 'create', target: '.dependency-cruiser.cjs' }] : []),
  ];
  const after = completeConfigInspection(
    inspectConfig(invocation.cwd, architecture),
    mainConfigExists || synced.createdMainConfig,
  );
  return syncedConfigResult(after, files);
}

async function syncLearningsHandler(invocation: CommandInvocation): Promise<CliResult> {
  const { syncLearnings } = await import('../learning-sync/index.js');
  const result = syncLearnings(invocation.cwd);
  return createResult({
    state: result.wrote ? 'changed' : 'healthy',
    effects: {
      files: result.wrote
        ? [
            {
              kind: 'write',
              target: nodePath.relative(invocation.cwd, result.indexPath),
            },
          ]
        : [],
    },
    findings: result.skipped.map(skip => ({
      code: 'LEARNING_SKIPPED',
      message: `Skipped ${skip.fileName}: ${skip.reason}`,
      severity: 'warning' as const,
    })),
    data: { command: 'project sync-learnings', entries: result.entries.length },
  });
}

async function syncTicketsHandler(invocation: CommandInvocation): Promise<CliResult> {
  const { syncTickets } = await import('../ticket-sync/index.js');
  const result = syncTickets(invocation.cwd);
  return createResult({
    state: result.wrote ? 'changed' : 'healthy',
    effects: {
      files: result.wrote
        ? [result.indexPath, result.completedIndexPath].map(target => ({
            kind: 'write',
            target: nodePath.relative(invocation.cwd, target),
          }))
        : [],
    },
    findings: result.skipped.map(skip => ({
      code: 'TICKET_SKIPPED',
      message: `Skipped ${skip.folder}: ${skip.reason}`,
      severity: 'warning' as const,
    })),
    data: {
      command: 'project sync-tickets',
      active: result.active.length,
      completed: result.completed.length,
    },
  });
}

async function codifyHandler(invocation: CommandInvocation): Promise<CliResult> {
  const { codifyResult } = await import('../commands/codify.js');
  const ticket = invocation.operands[0];
  return codifyResult(invocation.cwd, typeof ticket === 'string' ? ticket : '', invocation.options);
}

async function testPlanHandler(invocation: CommandInvocation): Promise<CliResult> {
  const { observeTestPlan } = await import('../commands/test-plan.js');
  const rawKind = invocation.operands[0];
  if (rawKind !== undefined && typeof rawKind !== 'string') {
    return invalidOperand('project test-plan', 'test-plan kind must be text.');
  }
  const result = await observeTestPlan(invocation.cwd, rawKind, invocation.options);
  return withLegacyRawJsonGuidance(result, invocation.options, 'project test-plan');
}

async function namespaceRootHandler(invocation: CommandInvocation): Promise<CliResult> {
  const { observeNamespaceRoot } = await import('../commands/namespace-root.js');
  return observeNamespaceRoot(invocation.cwd, invocation.options);
}

async function ticketSessionHandler(
  action: 'pause' | 'resume',
  invocation: CommandInvocation,
): Promise<CliResult> {
  const { switchFeatureSession } = await import('../commands/ticket-session.js');
  return switchFeatureSession(action, invocation);
}

async function ticketApprovePlanHandler(invocation: CommandInvocation): Promise<CliResult> {
  const ticket = invocation.operands[0];
  if (typeof ticket !== 'string' || ticket === '') {
    return invalidOperand('ticket approve-plan', 'ticket id must be non-empty text.');
  }
  const { approvePlanResult } = await import('../commands/plan-approval.js');
  return approvePlanResult(invocation.cwd, ticket, { noInput: invocation.noInput });
}

async function recordReviewDispositionHandler(invocation: CommandInvocation): Promise<CliResult> {
  const [ticketId, reviewId, findingNumber] = invocation.operands;
  const reason = stringOption(invocation.options, 'reason');
  if (
    [ticketId, reviewId, findingNumber].some(value => typeof value !== 'string' || value === '') ||
    reason === undefined ||
    reason.trim() === ''
  ) {
    return invalidOperand(
      'ticket record-review-disposition',
      'Supply a ticket id, review id, one-based finding number, and --reason.',
    );
  }
  const { recordReviewDisposition } = await import('../commands/review-disposition.js');
  return recordReviewDisposition({
    cwd: invocation.cwd,
    ticketId: ticketId as string,
    reviewId: reviewId as string,
    findingNumber: findingNumber as string,
    reason,
    noInput: invocation.noInput,
  });
}

async function planningContractCheckHandler(invocation: CommandInvocation): Promise<CliResult> {
  const ticket = invocation.operands[0];
  const phase = invocation.operands[1];
  if (
    typeof ticket !== 'string' ||
    ticket === '' ||
    (phase !== 'product-plan' && phase !== 'plan-implementation' && phase !== 'plan-execution')
  ) {
    return invalidOperand(
      'ticket planning-contract-check',
      'Supply a ticket id and a canonical planning phase.',
    );
  }
  const { checkPlanningContractCopy } = await import('../commands/planning-contract-check.js');
  return checkPlanningContractCopy(invocation.cwd, ticket, phase);
}

async function deliveryChecklistHandler(invocation: CommandInvocation): Promise<CliResult> {
  const ticket = invocation.operands[0];
  if (typeof ticket !== 'string' || ticket === '') {
    return invalidOperand('ticket delivery-checklist', 'ticket id must be non-empty text.');
  }
  const { observeDeliveryChecklist } = await import('../commands/delivery-checklist.js');
  return observeDeliveryChecklist(invocation.cwd, ticket);
}

async function executionPrerequisiteHandler(invocation: CommandInvocation): Promise<CliResult> {
  const ticket = invocation.operands[0];
  if (typeof ticket !== 'string' || ticket === '') {
    return invalidOperand('ticket execution-prerequisite', 'ticket id must be non-empty text.');
  }
  const { evaluateExecutionPrerequisite } = await import('../commands/execution-prerequisite.js');
  return evaluateExecutionPrerequisite(invocation.cwd, ticket);
}

async function codingAuthorizationHandler(invocation: CommandInvocation): Promise<CliResult> {
  const ticket = invocation.operands[0];
  if (typeof ticket !== 'string' || ticket === '') {
    return invalidOperand('ticket coding-authorization', 'ticket id must be non-empty text.');
  }
  const { evaluateCodingAuthorization } = await import('../commands/coding-authorization.js');
  return evaluateCodingAuthorization(invocation.cwd, ticket);
}

async function classifySmallWorkHandler(invocation: CommandInvocation): Promise<CliResult> {
  const operand = invocation.operands[0];
  let facts: unknown;
  if (typeof operand === 'string') {
    try {
      facts = JSON.parse(operand) as unknown;
    } catch {
      return invalidOperand('ticket classify-small-work', 'Expected a valid JSON object.');
    }
  }
  const { smallWorkThresholds } = await import('../../templates/hooks/lib/small-work-footprint.js');
  try {
    smallWorkThresholds(invocation.cwd);
  } catch (error) {
    return createResult({
      state: 'failed',
      errors: [
        {
          code: 'INVALID_SMALL_WORK_THRESHOLDS',
          message: error instanceof Error ? error.message : String(error),
          retryable: false,
        },
      ],
    });
  }
  const { classifySmallWork } =
    await import('../../templates/hooks/lib/small-work-classification.js');
  const result = classifySmallWork(facts);
  const state = result.status === 'classified' ? 'healthy' : result.status;
  return createResult({
    state,
    ...(state === 'failed' && {
      errors: [
        { code: 'INVALID_SMALL_WORK_FACTS', message: result.reasons.join(', '), retryable: false },
      ],
    }),
    findings: result.reasons.map(message => ({
      code: 'SMALL_WORK_CLASSIFICATION',
      message,
      severity: state === 'healthy' ? 'info' : 'warning',
    })),
    data: { command: 'ticket classify-small-work', ...result },
  });
}

const smallWorkProofFields =
  'Required JSON fields: ticket, argv, cwd, target, entryPoint, ' +
  'baselineRevision (full Git commit), inputs, and expectedFailure. ' +
  'Optional expectation: failure (default) or pass. Omit contractDigest to derive it from the ticket.';

export const SMALL_WORK_PROOF_HELP = [
  smallWorkProofFields,
  '',
  'Supply inline JSON or @path to a JSON file. Example: safeword ticket observe-small-work-proof @.project/retry-proof.json --json',
  'Keep a temporary request file under the project ticket namespace so it is excluded from the task footprint.',
  'ticket: the ticket ID.',
  'contractDigest: lowercase SHA-256 of JSON.stringify(small-work facts without proof or evaluation).',
  'argv: the test command as an array of strings, including target. The command runs without a shell.',
  'cwd, target, entryPoint: working directory, test file, and existing source file, relative to the project.',
  'baselineRevision: use the full output of git rev-parse HEAD at task entry, before editing source.',
  'inputs: additional project-relative proof files, or [].',
  'expectedFailure: text from the failing assertion, or an empty string when expectation is pass.',
  '',
  'Use --json and save data.request and data.observation as proof.request and proof.observation in the ticket facts.',
  'Set proof.relevance to { observationTag: observation.tag, relevant: true, explanation } when the test proves the task.',
  'After the source fix, run safeword ticket observe-small-work-green <ticketId> to rerun the same test and save GREEN.',
].join('\n');

async function observeSmallWorkProofHandler(invocation: CommandInvocation): Promise<CliResult> {
  const command = 'ticket observe-small-work-proof';
  const operand = invocation.operands[0];
  if (typeof operand !== 'string') return invalidOperand(command, smallWorkProofFields);
  const { completeSmallWorkProofRequest, isSmallWorkProofRequest, observeSmallWorkProof } =
    await import('../small-work/proof-observation.js');
  let request: unknown;
  try {
    const json = operand.startsWith('@')
      ? readFileSync(nodePath.resolve(invocation.cwd, operand.slice(1)), 'utf8')
      : operand;
    request = completeSmallWorkProofRequest(invocation.cwd, JSON.parse(json) as unknown);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return invalidOperand(
      command,
      `Could not load the proof request. ${reason} ${smallWorkProofFields}`,
    );
  }
  if (!isSmallWorkProofRequest(request)) {
    return invalidOperand(command, smallWorkProofFields);
  }
  try {
    const observed = await observeSmallWorkProof(invocation.cwd, request);
    return createResult({
      state: 'healthy',
      data: { command, request, ...observed },
    });
  } catch (error) {
    return createResult({
      state: 'failed',
      errors: [
        {
          code: 'SMALL_WORK_PROOF_FAILED',
          message: error instanceof Error ? error.message : String(error),
          retryable: false,
        },
      ],
    });
  }
}

async function resumeTicketHandler(invocation: CommandInvocation): Promise<CliResult> {
  if (typeof invocation.operands[1] === 'string') return ticketSessionHandler('resume', invocation);
  const command = 'ticket resume';
  const ticket = invocation.operands[0];
  if (typeof ticket !== 'string') return invalidOperand(command, 'Supply the ticket ID.');
  const { resumeTicket } = await import('../small-work/resume-ticket.js');
  return resumeTicket(invocation.cwd, ticket);
}

async function observeSmallWorkGreenHandler(invocation: CommandInvocation): Promise<CliResult> {
  const command = 'ticket observe-small-work-green';
  const ticket = invocation.operands[0];
  if (typeof ticket !== 'string') return invalidOperand(command, 'Supply the task ticket ID.');
  const { observeSmallWorkGreen } = await import('../small-work/green-observation.js');
  try {
    const result = await observeSmallWorkGreen(
      invocation.cwd,
      ticket,
      invocation.options.check === true,
    );
    if (result.path !== undefined) {
      return createResult({
        state: 'changed',
        effects: {
          files: [
            {
              kind: 'update',
              target: nodePath.relative(invocation.cwd, result.path),
              operation: 'write',
            },
          ],
        },
        nextActions: [
          {
            command: `safeword ticket delivery-checklist ${shellQuote(ticket)} --json --cwd ${shellQuote(invocation.cwd)}`,
            mutates: false,
            requiresHuman: false,
          },
        ],
        data: { command, current: true, receipt: result.receipt },
      });
    }
    return createResult({
      state: result.current ? 'healthy' : 'action_required',
      data: { command, current: result.current },
    });
  } catch (error) {
    return createResult({
      state: 'failed',
      errors: [
        {
          code: 'SMALL_WORK_GREEN_FAILED',
          message: error instanceof Error ? error.message : String(error),
          retryable: false,
        },
      ],
      data: { command },
    });
  }
}

async function verifySmallWorkProofHandler(invocation: CommandInvocation): Promise<CliResult> {
  const command = 'ticket verify-small-work-proof';
  const [proofJson, observationJson, previousAdmission] = invocation.operands;
  let request: unknown;
  let observation: unknown;
  try {
    if (typeof proofJson === 'string') request = JSON.parse(proofJson) as unknown;
    if (typeof observationJson === 'string') observation = JSON.parse(observationJson) as unknown;
  } catch {
    return invalidOperand(command, 'Expected valid proof and observation JSON.');
  }
  const { isSmallWorkProofRequest, verifySmallWorkProof, smallWorkAdmissionToken } =
    await import('../small-work/proof-observation.js');
  if (!isSmallWorkProofRequest(request)) return invalidOperand(command, 'Invalid proof request.');
  const current = verifySmallWorkProof(
    invocation.cwd,
    request,
    observation,
    typeof previousAdmission === 'string' ? previousAdmission : undefined,
  );
  return createResult({
    state: current ? 'healthy' : 'action_required',
    data: {
      command,
      current,
      ...(current && { admissionToken: smallWorkAdmissionToken(invocation.cwd, observation) }),
    },
  });
}

async function recordDeliveryProofHandler(invocation: CommandInvocation): Promise<CliResult> {
  const [ticket, item, proof] = invocation.operands;
  if ([ticket, item, proof].some(value => typeof value !== 'string' || value === '')) {
    return invalidOperand(
      'ticket record-delivery-proof',
      'ticket id, checklist item id, and proof id must be non-empty text.',
    );
  }
  const receipt = stringOption(invocation.options, 'receipt');
  const compatibleReason = stringOption(invocation.options, 'compatibleReason');
  if ((receipt === undefined) !== (compatibleReason === undefined)) {
    return invalidOperand(
      'ticket record-delivery-proof',
      '--receipt and --compatible-reason must be supplied together.',
    );
  }
  if (invocation.offline) return onlineRequired('ticket record-delivery-proof');
  if (receipt !== undefined && compatibleReason !== undefined) {
    const { reuseEarlierDeliveryProof } = await import('../commands/delivery-checklist.js');
    return reuseEarlierDeliveryProof({
      cwd: invocation.cwd,
      ticketId: ticket as string,
      itemId: item as string,
      proofId: proof as string,
      receipt,
      reason: compatibleReason,
      confirmEgress: invocation.options.confirmEgress === true,
    });
  }
  const { recordDeliveryProof } = await import('../commands/delivery-checklist.js');
  return recordDeliveryProof(invocation.cwd, ticket as string, item as string, proof as string);
}

async function reviewKnowledgeHandler(invocation: CommandInvocation): Promise<CliResult> {
  const { observeReviewKnowledge } = await import('../commands/review-knowledge.js');
  return observeReviewKnowledge(invocation.cwd);
}

async function auditScopeHandler(): Promise<CliResult> {
  const { observeAuditScope } = await import('../commands/audit-scope.js');
  return observeAuditScope();
}

async function recordSkillInvocationHandler(invocation: CommandInvocation): Promise<CliResult> {
  const { runRecordSkillInvocation } = await import('../commands/record-skill-invocation.js');
  const skill = invocation.operands[0];
  const sessionId = invocation.operands[1];
  return runRecordSkillInvocation(
    invocation.cwd,
    typeof skill === 'string' ? skill : undefined,
    typeof sessionId === 'string' && sessionId.length > 0 ? sessionId : undefined,
  );
}

async function projectPrReadyHandler(invocation: CommandInvocation): Promise<CliResult> {
  if (invocation.offline) return onlineRequired('project pr-ready');
  const pull = invocation.operands[0];
  if (pull !== undefined && typeof pull !== 'string')
    return invalidOperand('project pr-ready', 'Pull request number must be text.');
  const { runProjectPrReady } = await import('../commands/project-pr-ready.js');
  return runProjectPrReady(invocation.cwd, pull);
}

async function projectRuntimeHandler(invocation: CommandInvocation): Promise<CliResult> {
  const helper = invocation.operands[0];
  if (helper !== undefined && typeof helper !== 'string')
    return invalidOperand('project runtime', 'runtime helper must be text.');
  const rawArguments = invocation.operands[1];
  if (
    rawArguments !== undefined &&
    (!Array.isArray(rawArguments) || rawArguments.some(argument => typeof argument !== 'string'))
  )
    return invalidOperand('project runtime', 'runtime arguments must be text.');
  if (helper === 'closeout-cleanup' && invocation.offline) {
    return onlineRequired('project runtime closeout-cleanup');
  }
  const { runProjectRuntime } = await import('../commands/project-runtime.js');
  return runProjectRuntime(invocation.cwd, helper, (rawArguments as string[] | undefined) ?? []);
}

async function publicRetrosHandler(invocation: CommandInvocation): Promise<CliResult> {
  const state = invocation.operands[0];
  if (state !== 'off' && state !== 'on') {
    return invalidOperand('project public-retros', 'public-retros state must be "off" or "on".');
  }
  const { configurePublicRetros } = await import('../commands/public-retros.js');
  return configurePublicRetros(invocation.cwd, state);
}

async function retroDrainHandler(invocation: CommandInvocation): Promise<CliResult> {
  const { runRetroDrain } = await import('../commands/retro-drain.js');
  const spool = invocation.operands[0];
  if (spool !== undefined && typeof spool !== 'string') {
    return invalidOperand('project retro-drain', 'retro-drain spool must be text.');
  }
  return runRetroDrain(invocation.cwd, spool, invocation.options);
}

async function testExecutionStatusHandler(invocation: CommandInvocation): Promise<CliResult> {
  const { observeTestExecutionStatus } = await import('../commands/test-execution.js');
  return observeTestExecutionStatus(invocation.cwd);
}

async function remoteWorkflowStatusHandler(invocation: CommandInvocation): Promise<CliResult> {
  const { observeRemoteWorkflowStatus } = await import('../commands/test-execution.js');
  return observeRemoteWorkflowStatus(invocation.cwd);
}

async function remoteWorkflowSetupHandler(invocation: CommandInvocation): Promise<CliResult> {
  const { setupManagedRemoteWorkflow } = await import('../commands/test-execution.js');
  return setupManagedRemoteWorkflow(invocation.cwd);
}

async function remoteWorkflowDisableHandler(invocation: CommandInvocation): Promise<CliResult> {
  const { disableManagedRemoteWorkflow } = await import('../commands/test-execution.js');
  return disableManagedRemoteWorkflow(invocation.cwd);
}

async function projectTestHandler(invocation: CommandInvocation): Promise<CliResult> {
  if (invocation.offline) return onlineRequired('project test');
  const { runProjectTests } = await import('../commands/test-execution.js');
  return runProjectTests(invocation.cwd, invocation.options, { json: invocation.json === true });
}

async function lintGherkinHandler(invocation: CommandInvocation): Promise<CliResult> {
  const { observeGherkinLint } = await import('../commands/lint-gherkin.js');
  const rawFiles = invocation.operands[0];
  if (
    rawFiles !== undefined &&
    (!Array.isArray(rawFiles) || rawFiles.some(file => typeof file !== 'string'))
  ) {
    return invalidOperand('project lint-gherkin', 'lint-gherkin files must be text paths.');
  }
  return observeGherkinLint(invocation.cwd, (rawFiles as string[] | undefined) ?? []);
}

const HANDLERS: Readonly<Record<string, CommandHandler>> = {
  status: statusHandler,
  conformance: conformanceHandler,
  install: installHandler,
  plan: planHandler,
  doctor: doctorHandler,
  uninstall: uninstallHandler,
  remove: removeHandler,
  'project sync-config': syncConfigHandler,
  'project architecture': architectureHandler,
  'project sync-learnings': syncLearningsHandler,
  'project sync-tickets': syncTicketsHandler,
  'project codify': codifyHandler,
  'project test-plan': testPlanHandler,
  'project namespace-root': namespaceRootHandler,
  'project audit-scope': auditScopeHandler,
  'project pr-ready': projectPrReadyHandler,
  'project record-skill-invocation': recordSkillInvocationHandler,
  'project runtime': projectRuntimeHandler,
  'project review-knowledge': reviewKnowledgeHandler,
  'project public-retros': publicRetrosHandler,
  'project retro-drain': retroDrainHandler,
  'project test': projectTestHandler,
  'project test-execution status': testExecutionStatusHandler,
  'project test-execution remote status': remoteWorkflowStatusHandler,
  'project test-execution remote setup': remoteWorkflowSetupHandler,
  'project test-execution remote disable': remoteWorkflowDisableHandler,
  'project lint-gherkin': lintGherkinHandler,
  'tracker sync': invocation => trackerHandler('tracker sync', invocation),
  'tracker connect': invocation => trackerHandler('tracker connect', invocation),
  'codex migrate': invocation => codexMutationHandler('codex migrate', invocation),
  'codex install': invocation => codexMutationHandler('codex install', invocation),
  'codex bootstrap': codexBootstrapHandler,
  'codex status': codexStatusHandler,
  'claude install': claudeInstallHandler,
  'claude status': claudeStatusHandler,
  'claude cleanup': claudeCleanupHandler,
  'claude recover': claudeRecoverHandler,
  'codex clean-guidance': codexCleanGuidanceHandler,
  'codex recover': invocation => codexMutationHandler('codex recover', invocation),
  'ticket list': ticketListHandler,
  'ticket pause': invocation => ticketSessionHandler('pause', invocation),
  'ticket new': ticketNewHandler,
  'ticket reconcile-parent': ticketReconcileParentHandler,
  'ticket approve-plan': ticketApprovePlanHandler,
  'ticket record-review-disposition': recordReviewDispositionHandler,
  'ticket planning-contract-check': planningContractCheckHandler,
  'ticket delivery-checklist': deliveryChecklistHandler,
  'ticket execution-prerequisite': executionPrerequisiteHandler,
  'ticket coding-authorization': codingAuthorizationHandler,
  'ticket resume': resumeTicketHandler,
  'ticket classify-small-work': classifySmallWorkHandler,
  'ticket observe-small-work-proof': observeSmallWorkProofHandler,
  'ticket verify-small-work-proof': verifySmallWorkProofHandler,
  'ticket observe-small-work-green': observeSmallWorkGreenHandler,
  'ticket record-delivery-proof': recordDeliveryProofHandler,
  'review run': reviewRunHandler,
  'review gate executable-red': executableRedGateHandler,
  'review gate retrospective': retrospectiveGateHandler,
  'review observe retrospective': retrospectiveObserveHandler,
  'review attest retrospective': retrospectiveAttestHandler,
  'review attest retrospective-close': retrospectiveCloseAttestHandler,
  'review gate retrospective-close': retrospectiveCloseGateHandler,
  'review advance-intake': reviewAdvanceIntakeHandler,
  'review status': reviewStatusHandler,
  'review continue': reviewContinueHandler,
  'review routes set': reviewRoutesSetHandler,
  'review routes list': reviewRoutesListHandler,
  'review routes reset': reviewRoutesResetHandler,
  'review cancel': reviewCancelHandler,
  'review-pr inspect': reviewPrInspectHandler,
  'review-pr invalidate': invocation => reviewPrPublicationHandler('invalidate', invocation),
  'review-pr publish': invocation => reviewPrPublicationHandler('publish', invocation),
  'review-pr readiness': reviewPrReadinessHandler,
  'retro run': retroRunHandler,
  'retro signals': retroSignalsHandler,
  'retro reconcile': retroReconcileHandler,
  'retro-relay-retry': retroRelayRetryHandler,
  'retro-relay-discard': retroRelayDiscardHandler,
  boundary: () =>
    Promise.resolve(
      createResult({ state: 'healthy', data: { command: 'boundary', internal: true } }),
    ),
  'hook scenario-handoff': () =>
    Promise.resolve(
      createResult({
        state: 'healthy',
        data: { command: 'hook scenario-handoff', internal: true },
      }),
    ),
  'hook go-lint': () =>
    Promise.resolve(
      createResult({ state: 'healthy', data: { command: 'hook go-lint', internal: true } }),
    ),
  'hook codex': () =>
    Promise.resolve(
      createResult({ state: 'healthy', data: { command: 'hook codex', internal: true } }),
    ),
  'codex-hook': () =>
    Promise.resolve(
      createResult({ state: 'healthy', data: { command: 'codex-hook', internal: true } }),
    ),
  'feature-directories': () =>
    Promise.resolve(
      createResult({
        state: 'healthy',
        data: { command: 'feature-directories', internal: true },
      }),
    ),
};

export function publicHandler(name: string): CommandHandler {
  if (!Object.hasOwn(HANDLERS, name)) {
    throw new Error(`No typed public handler registered for ${name}`);
  }
  const handler = HANDLERS[name];
  if (handler === undefined) throw new Error(`No typed public handler registered for ${name}`);
  return handler;
}
