#!/usr/bin/env bun
// Safeword: Quality Gates - PreToolUse enforcer
// Two-purpose: LOC gate (blast radius control) + artifact prerequisite check
// Fires on Edit|Write|MultiEdit|NotebookEdit

import { execSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import nodePath from 'node:path';

import {
  executionPlanContractProvenance,
  evaluateFeatureTicketReadiness,
  formatFeatureTicketReadiness,
  getInProgressTicketFolders,
  getTicketInfo,
  parseTddStep,
} from './lib/active-ticket.ts';
import {
  detectInspirationArtifactWrite,
  detectLedgerWrite,
  detectProjectFileWrite,
} from './lib/bash-ledger-writes.ts';
import { intakeShellWriteTargets } from './lib/intake-write-targets.ts';
import { retrospectiveGateDenial } from './lib/retrospective-gate.ts';
import {
  askTrustedSafeword,
  configuredPluginCli,
  pinnedSafewordVersion,
  trustedEnvironment,
} from './lib/safeword-cli.ts';
import { closeoutBindingTarget, rememberCloseoutBinding } from './lib/closeout-binding.ts';
import { detectBroadProcessKill } from './lib/process-kill-guard.ts';
import { evaluateBlockedOnGate } from './lib/blocked-on-gate.ts';
import { isGitOperationInProgress } from './lib/git-operation.ts';
import {
  applyUniqueEdit,
  type CheckboxTransition,
  collectNewTransitions,
} from './lib/checkbox-transitions.ts';
import { resolveCommitSha } from './lib/ledger-git.ts';
import {
  isEmptyFrontmatterValue,
  parseFrontmatter,
  REQUIRED_INTAKE_FIELDS,
} from './lib/hierarchy.ts';
import { evaluateCriteriaGate, evaluateJtbdGate } from './lib/jtbd.ts';
import { hasInspirationActivationCandidate } from './lib/inspiration.ts';
import { classifyAnnotation, isValidSha, isValidSkipReason } from './lib/parse-annotation.ts';
import { classifyPrReadinessCommand, evaluatePrReadiness } from './lib/pr-readiness-guard.ts';
import {
  detectPhaseAdvance,
  gatePhaseAdvance,
  hashArtifact,
  isReviewGateEnabled,
  isSatisfyingCoordinatorReviewStamp,
  isSatisfyingSkipStamp,
  reviewGateAppliesToPhase,
  parseReviewStamps,
  type ReviewStamp,
  reviewGateForNextAsset,
  reviewScope,
} from './lib/review-ledger.ts';
import {
  EXPLAIN_HINT,
  isMetaPath,
  LOC_THRESHOLD,
  readSessionState,
  FEATURE_EDIT_DENIED_EXIT_CODE,
  awaitsIntakeApproval,
  featureSwitchHint,
  resolveQualityStateIdentity,
  stateStorageKey,
  recordFailure,
} from './lib/quality-state.ts';
import {
  hasSafewordProjectMarker,
  isNamespacePath,
  resolveConfiguredPath,
  resolveNamespaceRoot,
} from './lib/namespace-root.ts';
import {
  canonicalEditTarget,
  resolveLaunchDirectory,
  resolveToolProjectDirectory,
} from './lib/project-directory.ts';
import { reviewKindForPhase } from './lib/review-receipt.ts';
import { createReviewReceiptReader } from './lib/read-receipt.ts';
import { specialistClearedBeforeGeneral, verifiedStamps } from './lib/verify-stamp-claims.ts';
import { evaluateTicketWrite } from './lib/phase-provenance.ts';
import { claudeScenarioEvent } from './lib/scenario-handoff.ts';
import {
  evaluateCodingAuthorization,
  evaluateExecutionPlanningEntry,
  evaluateImplementEntry,
  firstNamedRedAction,
} from './lib/plan-gate.ts';
import { evaluateParentContract } from './lib/product-plan-contract.ts';
import { installCrashCapture } from './lib/self-report.ts';
import { smallWorkRoutingDenial } from './lib/small-work-admission.ts';
import {
  classifySmallWork,
  hasSmallWorkFacts,
  readSmallWorkFacts,
} from './lib/small-work-classification.ts';

const crashCapture = installCrashCapture('pre-tool-quality');

const EDIT_TOOLS = ['Edit', 'Write', 'MultiEdit', 'NotebookEdit'];

interface HookInput {
  session_id?: string;
  transcript_path?: string;
  cwd?: string;
  tool_name?: string;
  tool_input?: {
    file_path?: string;
    notebook_path?: string;
    old_string?: string;
    new_string?: string;
    replace_all?: boolean;
    content?: string;
    edits?: Array<{ old_string?: string; new_string?: string; replace_all?: boolean }>;
    command?: string;
  };
}

/**
 * Matches `git commit`, including common global options before the subcommand,
 * but rejects `git commit-tree`, `git commit-graph`, etc.
 */
const GIT_COMMIT_COMMAND =
  /\bgit(?:\s+(?:-C\s+(?:"[^"]*"|'[^']*'|\S+)|--no-pager))*\s+commit\b(?!-)/;
const FEATURE_SOURCE_PATTERN = /^\s*(?:\*\*)?Feature source:(?:\*\*)?\s*`(?<path>[^`]+)`/im;

/**
 * Heuristic: a path is a test file if it matches *.test.* or *.spec.*, or lives
 * inside a tests/ or __tests__/ directory. Covers safeword's convention plus the
 * broader JS/TS ecosystem; intentionally permissive — false negatives just mean
 * the gate doesn't fire, false positives would block legitimate refactors.
 */
function isTestFile(path: string): boolean {
  return (
    /\.(test|spec)\.[cm]?[jt]sx?$/.test(path) ||
    path.includes('/tests/') ||
    path.startsWith('tests/') ||
    path.includes('/__tests__/')
  );
}

function enrolledTicketNeedsBinding(projectDirectory: string): boolean {
  const tickets = nodePath.join(resolveNamespaceRoot(projectDirectory), 'tickets');
  return getInProgressTicketFolders(projectDirectory).some(folder => {
    try {
      return hasSmallWorkFacts(readFileSync(nodePath.join(tickets, folder, 'ticket.md'), 'utf8'));
    } catch {
      return false;
    }
  });
}

function checkFirstEditClassification(projectDirectory: string, activeTicket?: string): void {
  const runtime = process.env.SAFEWORD_AGENT_RUNTIME;
  if (runtime !== undefined && runtime !== 'claude' && runtime !== 'codex') return;

  const config = nodePath.join(projectDirectory, '.safeword', 'config.json');
  try {
    if (JSON.parse(readFileSync(config, 'utf8'))?.requireSmallWorkClassification !== true) return;
  } catch {
    return;
  }

  if (activeTicket) {
    const ticket = getTicketInfo(projectDirectory, activeTicket);
    if (ticket.folder !== undefined && ticket.status === 'in_progress') {
      const path = nodePath.join(
        resolveNamespaceRoot(projectDirectory),
        'tickets',
        ticket.folder,
        'ticket.md',
      );
      try {
        if (
          classifySmallWork(readSmallWorkFacts(readFileSync(path, 'utf8'))).status === 'classified'
        )
          return;
      } catch {
        // An unreadable ticket cannot satisfy a required classification.
      }
    }
  }
  deny(
    'Classify this work before changing production files.',
    'Use safeword ticket classify-small-work, record the facts on an in-progress ticket, and attach it with a native ticket edit. A patch only needs its inline record.',
    true,
  );
}

function denyUnboundSmallWork(): never {
  return deny(
    'Attach this session to the ticket before changing production files.',
    'Use the native edit tool to save your scope or test plan in the ticket you are working on. Record the required proof before retrying the source edit.',
    true,
  );
}

/**
 * During Implementation Planning, the configured durable architecture record
 * is the one non-meta planning output that may be edited. The resolved target
 * must remain inside the project. A configured file matches exactly; an
 * existing configured directory permits its descendant ADR files, but never a
 * sibling that merely shares its name.
 */
function physicalPath(path: string): string | undefined {
  const missingSegments: string[] = [];
  let existing = path;
  while (!existsSync(existing)) {
    const parent = nodePath.dirname(existing);
    if (parent === existing) return undefined;
    missingSegments.unshift(nodePath.basename(existing));
    existing = parent;
  }
  try {
    return nodePath.resolve(realpathSync(existing), ...missingSegments);
  } catch {
    return undefined;
  }
}

function isInside(root: string, candidate: string): boolean {
  const relative = nodePath.relative(root, candidate);
  return relative === '' || (!relative.startsWith('..') && !nodePath.isAbsolute(relative));
}

function isConfiguredArchitectureRecordEdit(filePath: string, projectRoot: string): boolean {
  if (filePath.length === 0) return false;
  const target = nodePath.resolve(resolveConfiguredPath(projectRoot, 'architecture'));
  const targetFromProject = nodePath.relative(projectRoot, target);
  if (targetFromProject.startsWith('..') || nodePath.isAbsolute(targetFromProject)) return false;

  const edited = nodePath.resolve(projectRoot, filePath);
  const physicalProject = physicalPath(projectRoot);
  const physicalTarget = physicalPath(target);
  const physicalEdit = physicalPath(edited);
  if (
    physicalProject === undefined ||
    physicalTarget === undefined ||
    physicalEdit === undefined ||
    !isInside(physicalProject, physicalTarget)
  ) {
    return false;
  }
  if (physicalEdit === physicalTarget) return true;
  try {
    if (!statSync(target).isDirectory()) return false;
  } catch {
    return false;
  }
  return (
    nodePath.dirname(physicalEdit) === physicalTarget &&
    /^\d{8}-[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.md$/u.test(nodePath.basename(edited)) &&
    isInside(physicalTarget, physicalEdit)
  );
}

/**
 * Read personas.md for the JTBD gate, honoring a configured `paths.personas`
 * (ticket K7N2QM). Degrades to '' when the file or config is absent/unreadable
 * — knownPersonaRefs('') yields an empty set, so unresolved refs are denied.
 */
function readPersonasForGate(): string {
  const projectRoot = projectDirectory;
  const personasPath = resolvePersonasPath(projectRoot);
  return existsSync(personasPath) ? readFileSync(personasPath, 'utf8') : '';
}

function resolvePersonasPath(projectRoot: string): string {
  const defaultPath = nodePath.join(resolveNamespaceRoot(projectRoot), 'personas.md');
  const configFile = nodePath.join(projectRoot, '.safeword', 'config.json');
  if (!existsSync(configFile)) return defaultPath;
  const configured = readConfiguredPersonasPath(readFileSync(configFile, 'utf8'));
  if (configured === undefined) return defaultPath;
  return nodePath.isAbsolute(configured) ? configured : nodePath.join(projectRoot, configured);
}

function readConfiguredPersonasPath(rawConfig: string): string | undefined {
  try {
    const parsed = JSON.parse(rawConfig) as { paths?: { personas?: unknown } };
    const configured = parsed.paths?.personas;
    return typeof configured === 'string' && configured.trim() !== '' ? configured : undefined;
  } catch {
    // Malformed config.json is pre-tool-config-guard's concern; the JTBD gate
    // degrades to the default personas path rather than blocking the edit.
    return undefined;
  }
}

/**
 * These gates read the PRE-edit filesystem, so a single `apply_patch` that adds a
 * prerequisite (ticket frontmatter, a phase change) AND the dependent artifact in
 * one shot is rejected even when its net result is valid — the prerequisite isn't
 * on disk yet when the gate runs (#385). Surface the ordered-patch workaround so
 * the block doesn't read as "you forgot these fields".
 */
const APPLY_PATCH_ORDERING_NOTE =
  'If editing via apply_patch: this gate evaluates the pre-edit filesystem, so a single patch adding the prerequisite and the dependent file together is rejected even if its net result is valid. Split into ordered patches — frontmatter first, phase second, scenario/test-definition files last.';

function withOrderingNote(context: string): string {
  return `${context} ${APPLY_PATCH_ORDERING_NOTE}`;
}

function deny(reason: string, remedy?: string, exposeReasonToUser = false): never {
  // The remedy rides in the reason, never additionalContext: the reason is the one
  // field Claude, Cursor, Codex and OpenCode all hand to the agent (#5760).
  const fullReason = [reason, remedy, EXPLAIN_HINT].filter(Boolean).join('\n\n');
  const output: Record<string, unknown> = {
    // systemMessage is the top-level field Claude Code surfaces to the USER
    // (permissionDecisionReason goes to the model and can be swallowed before the
    // user sees it — issue #17356). The hint rides both: the reason for the model
    // + Codex adapter, systemMessage for the human. Augment, never replace.
    systemMessage: exposeReasonToUser ? fullReason : EXPLAIN_HINT,
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: fullReason,
    },
  };
  console.log(JSON.stringify(output));
  process.exit(0);
}

// Keep the host-provided spelling as the session identity: state files are keyed
// by that exact string. Use the canonical form only for filesystem containment
// and relative-path comparisons (`/var` and `/private/var` alias on macOS).
const launchProjectDirectory = resolveLaunchDirectory();

// Tier 1 (per-asset) is off unless `.safeword/config.json` sets `reviewGate: true`
// — it is per-asset, so it has no phase to select on and stays all-or-nothing.
// Tier 2 asks reviewGateAppliesTo() instead, which also honors a phase list.
function isReviewGateOn(): boolean {
  const configFile = nodePath.join(projectDirectory, '.safeword', 'config.json');
  return isReviewGateEnabled(existsSync(configFile) ? readFileSync(configFile, 'utf8') : undefined);
}

// Whether the Tier 2 phase-exit gate enforces at THIS exit. `reviewGate: true`
// (or an absent key) enforces everywhere; a phase list enforces only where it is
// named (2VCSZY's selective posture).
function reviewGateAppliesTo(phase: string): boolean {
  const configFile = nodePath.join(projectDirectory, '.safeword', 'config.json');
  return reviewGateAppliesToPhase(
    existsSync(configFile) ? readFileSync(configFile, 'utf8') : undefined,
    phase,
  );
}

/** The receipt check's verdict from one trusted CLI run, or undefined when it gave no valid result. */
function receiptGateVerdict(
  run: { status: number | null; stdout: string },
  scenario: string,
  ledger: string,
): { denial: string | undefined } | undefined {
  try {
    const parsed = JSON.parse(run.stdout) as {
      state?: unknown;
      findings?: Array<{ message?: unknown }>;
      data?: { status?: unknown; scenario?: unknown; ledger?: unknown };
    };
    if (
      run.status === 0 &&
      parsed.state === 'healthy' &&
      parsed.data?.status === 'approved' &&
      parsed.data.scenario === scenario &&
      parsed.data.ledger === ledger
    )
      return { denial: undefined };
    const message = parsed.findings?.find(finding => typeof finding.message === 'string')?.message;
    return {
      denial:
        typeof message === 'string'
          ? message
          : 'The executable RED receipt check did not approve this scenario.',
    };
  } catch {
    return undefined;
  }
}

function assertPlanningContractCopy(ticket: string, phase: string): void {
  // Skip only when Safeword is not installed at all: no running plugin and no
  // pinned version. An installation whose every CLI was refused (missing plugin
  // CLI, project-writable runtime) leaves no trusted candidate, but fails closed.
  if (
    process.env.SAFEWORD_AGENT_RUNTIME !== 'cursor' &&
    configuredPluginCli() === undefined &&
    pinnedSafewordVersion(projectDirectory) === undefined
  )
    return;
  if (process.env.CODEX_HOME && trustedEnvironment(projectDirectory).CODEX_HOME === undefined) {
    deny(
      'Safeword refused a project-writable cached planning checker.',
      'Install the trusted runtime outside the project and retry.',
    );
  }
  const answer = askTrustedSafeword(
    projectDirectory,
    ['ticket', 'planning-contract-check', ticket, phase],
    run => {
      try {
        const result = JSON.parse(run.stdout) as {
          state?: unknown;
          data?: { status?: unknown; planning_phase?: unknown; command?: unknown };
          findings?: Array<{ code?: unknown; message?: unknown }>;
        };
        if (
          run.status === 0 &&
          result.state === 'healthy' &&
          result.data?.command === 'ticket planning-contract-check' &&
          result.data.status === 'current' &&
          result.data.planning_phase === phase
        )
          return { denial: undefined };
        const finding = result.findings?.find(
          item =>
            (item.code === 'canonical_contract_copy_mismatch' ||
              item.code === 'missing_generated_contract_copy') &&
            typeof item.message === 'string',
        );
        return finding === undefined
          ? undefined
          : { denial: `${finding.code}: ${finding.message}` };
      } catch {
        return undefined;
      }
    },
  );
  if (answer.kind === 'answered') {
    if (answer.value.denial === undefined) return;
    deny(answer.value.denial, 'Reconcile the installed planning contract copy and retry.');
  }
  if (answer.kind === 'refused') {
    deny(
      'Safeword refused a project-writable planning contract checker.',
      'Point the configured runtime at the installed distribution and retry.',
    );
  }
  deny(
    'Safeword could not validate its trusted planning contract checker response.',
    'Install the current runtime and rerun ticket planning-contract-check; no contract mismatch has been established.',
  );
}

function executableRedGateDenial(scenario: string, ledger: string): string | undefined {
  const answer = askTrustedSafeword(
    projectDirectory,
    ['review', 'gate', 'executable-red', '--scenario', scenario, '--ledger', ledger],
    run => receiptGateVerdict(run, scenario, ledger),
  );
  switch (answer.kind) {
    case 'refused':
      return 'Safeword refused the configured CLI because its resolved path is inside the project and can be changed by project code. Point SAFEWORD_PLUGIN_CLI or CLAUDE_PLUGIN_ROOT at the installed plugin runtime.';
    case 'missing':
      return 'Safeword could not find its CLI: no plugin runtime and no installed version in .safeword/version. Reinstall Safeword in this project.';
    case 'answered':
      return answer.value.denial;
    case 'unanswered':
      return `The executable RED receipt check could not produce a valid result from ${answer.tried}.`;
  }
}

function separateEvidenceMode(
  ledgerContent: string,
  scenario: string,
): 'manual' | 'live' | undefined {
  let activeScenario: string | undefined;
  for (const line of ledgerContent.split(/\r?\n/)) {
    const heading = line.match(/^#{2,6}\s+(?<scenario>.+)$/)?.groups?.scenario?.trim();
    if (heading !== undefined) activeScenario = heading;
    if (activeScenario !== scenario) continue;
    const mode = line.match(/^- \[x\]\s+RED\s+skip:\s*(?<mode>manual|live)\b/i)?.groups?.mode;
    if (mode === 'manual' || mode === 'live') return mode;
  }
  return undefined;
}

function scenarioHasCheckedStep(ledgerContent: string, scenario: string, step: string): boolean {
  let activeScenario: string | undefined;
  for (const line of ledgerContent.split(/\r?\n/)) {
    const heading = line.match(/^#{2,6}\s+(?<scenario>.+)$/)?.groups?.scenario?.trim();
    if (heading !== undefined) activeScenario = heading;
    if (activeScenario === scenario && new RegExp(`^- \\[x\\]\\s+${step}\\b`, 'i').test(line)) {
      return true;
    }
  }
  return false;
}

function featureScenarioHasTag(featureContent: string, scenario: string, tag: string): boolean {
  const title = scenario.replace(/^Scenario(?: Outline)?:\s*/i, '');
  let pendingTags: string[] = [];
  for (const line of featureContent.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed.startsWith('@')) {
      pendingTags = trimmed.split(/\s+/);
      continue;
    }
    const match = trimmed.match(/^Scenario(?: Outline)?:\s*(?<title>.+)$/i);
    if (match !== null) {
      if (match.groups?.title?.trim() === title) return pendingTags.includes(tag);
      pendingTags = [];
      continue;
    }
    if (trimmed !== '' && !trimmed.startsWith('#')) pendingTags = [];
  }
  return false;
}

function usesSeparateEvidencePath(ledgerContent: string, scenario: string): boolean {
  const mode = separateEvidenceMode(ledgerContent, scenario);
  const source = FEATURE_SOURCE_PATTERN.exec(ledgerContent)?.groups?.path;
  if (mode === undefined || source === undefined || nodePath.isAbsolute(source)) return false;

  const featurePath = nodePath.resolve(projectDirectory, source);
  const relativePath = nodePath.relative(projectDirectory, featurePath);
  if (
    relativePath === '..' ||
    relativePath.startsWith(`..${nodePath.sep}`) ||
    nodePath.extname(featurePath) !== '.feature' ||
    !existsSync(featurePath)
  ) {
    return false;
  }
  try {
    return featureScenarioHasTag(readFileSync(featurePath, 'utf8'), scenario, `@${mode}`);
  } catch {
    return false;
  }
}

// The review stamps both gates read from the shared skill-invocation-log
// (write-review-stamp.ts appends to the same file).
// Verified at the point of reading: the ledger is a plain text file, so a stamp
// claiming a coordinator verdict is held to that claim here rather than trusted
// because it is written down (ticket PB1GMZ).
function recordedReviewStamps(): ReviewStamp[] {
  const logFile = nodePath.join(resolveNamespaceRoot(projectDirectory), 'skill-invocations.log');
  if (!existsSync(logFile)) return [];
  return parseReviewStamps(readFileSync(logFile, 'utf8'));
}

function readReviewStamps(scope: string): ReviewStamp[] {
  return verifiedStamps(recordedReviewStamps(), projectDirectory, scope);
}

/**
 * REFACTOR commit gate: if the active ticket is in `phase: implement` and the
 * current TDD step (parsed from test-definitions.md) is REFACTOR, inspect
 * `git diff --cached --name-only` and deny if any staged file is a test file.
 * Permissive on every other path — missing state, missing ticket, wrong phase,
 * wrong step, or unreachable git all silently allow.
 */
function enforceRefactorCommitGate(sessionId?: string): void {
  const state = readSessionState(projectDirectory, sessionId);
  if (!state?.activeTicket) return;

  const ticket = getTicketInfo(projectDirectory, state.activeTicket);
  if (ticket.phase !== 'implement' || !ticket.folder) return;

  const testDefinitionsPath = nodePath.join(
    resolveNamespaceRoot(projectDirectory),
    'tickets',
    ticket.folder,
    'test-definitions.md',
  );
  if (!existsSync(testDefinitionsPath)) return;

  // parseTddStep returns the LAST CHECKED step. The agent is doing REFACTOR
  // work when RED + GREEN are checked and REFACTOR is still pending — i.e.,
  // when parseTddStep returns 'green'. ('refactor' means scenario complete.)
  const step = parseTddStep(readFileSync(testDefinitionsPath, 'utf8'));
  if (step !== 'green') return;

  let staged: string;
  try {
    staged = execSync('git diff --cached --name-only', {
      cwd: projectDirectory,
      encoding: 'utf8',
    });
  } catch {
    return; // Can't inspect staged files — be permissive rather than wrong.
  }

  const stagedFiles = staged.split('\n').filter(line => line.trim() !== '');
  const offendingTestFile = stagedFiles.find(isTestFile);
  if (offendingTestFile) {
    deny(
      `REFACTOR commit may not touch test file: ${offendingTestFile}. Refactor preserves behavior — changing tests during REFACTOR is a behavior change in disguise.`,
      'If the refactor genuinely needs a test edit (e.g., function rename across imports), commit the test change as part of GREEN, or mark REFACTOR as skip: <reason explaining why test edits were required>.',
    );
  }
}

// Read hook input from stdin
let input: HookInput;
try {
  input = await Bun.stdin.json();
} catch {
  process.exit(0);
}

const tool = input.tool_name ?? '';
const requestedEditedFile = input.tool_input?.file_path ?? input.tool_input?.notebook_path ?? '';
const editedFile = canonicalEditTarget(launchProjectDirectory, requestedEditedFile, input.cwd);

// Work inside another enrolled git worktree (e.g. `.claude/worktrees/<name>`
// after the session entered it) is gated against that worktree's tickets,
// config, and state — not the launch checkout's. Edits resolve from the edited
// file (#5247); shell commands from the shell's cwd, so the PR-readiness gate
// reads the receipt post-tool-quality wrote for that same worktree.
// The resolver gets the host spelling and canonicalizes on its own, so an edit
// and a shell command in the same aliased worktree name it identically.
const projectDirectory = resolveToolProjectDirectory(launchProjectDirectory, {
  tool,
  editedFile: requestedEditedFile,
  cwd: input.cwd,
});
crashCapture.setProject(projectDirectory);
const canonicalProjectDirectory = realpathSync(projectDirectory);

// ---------------------------------------------------------------------------
// Bash gates:
// 1. Ledger write gate (ticket W42G34, #644 G3): shell commands may not write
//    to an R/G/R ledger — the annotation gate below can only validate Edit
//    payloads, so mutations are forced onto that channel. Detection limits are
//    documented in lib/bash-ledger-writes.ts; the done-gate is the backstop.
// 2. Broad process-kill guard (ticket K4STDR, #773): killall/pkill targeting
//    a bare shared-runtime name kills every project's processes on the
//    machine, not just this one's. Denied with the project-scoped
//    alternatives from zombie-process-cleanup.md.
// 3. Inspiration activation artifacts must be mutated through an edit payload
//    whose proposed content can be reconstructed; shell writes are denied.
// 4. REFACTOR commits must not touch test files (ticket J7VBGJ, Rule 2). The
//    only file-path commit rule that survived scope reduction — see
//    <namespace-root>/learnings/procedural-gates-generalize-beyond-tdd.md for
//    why the RED/GREEN file-path rules were dropped.
// ---------------------------------------------------------------------------

function enforceIntakeReview(ticket: string, ticketInfo: ReturnType<typeof getTicketInfo>): void {
  if (awaitsIntakeApproval(projectDirectory, ticketInfo)) {
    if (
      process.env.SAFEWORD_AGENT_RUNTIME === 'opencode' &&
      process.env.SAFEWORD_CODEX_DENY_MODE === 'exit-code'
    )
      process.exit(FEATURE_EDIT_DENIED_EXIT_CODE);
    const key = stateStorageKey(resolveQualityStateIdentity(input));
    deny(
      `Feature work is bound to ${ticket} at ${ticketInfo.phase}. Production edits must wait for implementation.`,
      'Finish the Product Plan, obtain independent intake approval and run the returned review advance-intake command.' +
        ` ${featureSwitchHint(ticket, key)}`,
      true,
    );
  }
}

if (tool === 'Bash') {
  const command = input.tool_input?.command ?? '';
  const namesProductionFile = intakeShellWriteTargets(command).some(
    target =>
      (nodePath.isAbsolute(target) || Boolean(input.cwd)) &&
      !isMetaPath(
        canonicalEditTarget(launchProjectDirectory, target, input.cwd),
        canonicalProjectDirectory,
      ),
  );
  if (namesProductionFile) {
    const ticket = readSessionState(
      projectDirectory,
      resolveQualityStateIdentity(input),
    )?.activeTicket;
    if (ticket) enforceIntakeReview(ticket, getTicketInfo(projectDirectory, ticket));
  }
  if (
    hasSafewordProjectMarker(projectDirectory) &&
    classifyPrReadinessCommand(command) === 'ready'
  ) {
    const readiness = evaluatePrReadiness(projectDirectory, input.session_id);
    if (!readiness.ok) {
      const checkoutContext =
        process.env.SAFEWORD_AGENT_RUNTIME === 'codex'
          ? [
              '',
              '',
              `Readiness checkout: ${projectDirectory}`,
              `Hook cwd: ${input.cwd ?? '(not supplied)'}`,
              "Codex supplies the session directory to this hook; a shell tool's separate workdir may be absent. If this checkout differs from the intended PR worktree, start or resume a Codex session rooted in the intended PR worktree, then retry. Keep tickets and readiness evidence in their own checkout.",
            ].join('\n')
          : '';
      deny(
        `${readiness.reason ?? 'This change is not finished.'}${checkoutContext}`,
        undefined,
        true,
      );
    }
  }
  const ledgerWrite = detectLedgerWrite(command);
  if (ledgerWrite) {
    deny(
      `Bash writes to the R/G/R ledger are blocked (${ledgerWrite.shape} targeting ${ledgerWrite.path}). Shell commands bypass the annotation validation that runs on Edit payloads, so ledger checkboxes must be changed through the Edit tool.`,
      `Make the change with the Edit tool on ${ledgerWrite.path} — each [ ] → [x] transition needs a commit SHA or "skip: <reason>", validated at write time. One checkbox per edit.`,
    );
  }
  const inspirationWrite = detectInspirationArtifactWrite(command);
  if (inspirationWrite) {
    deny(
      `Shell commands can't change ${inspirationWrite.path} (${inspirationWrite.shape}), because Safeword can't check what a shell command writes to a ticket file.`,
      `Make the change with the Edit or Write tool (apply_patch in Codex). To only read the file, use cat, grep, or the Read tool.`,
    );
  }
  const activeTicket = readSessionState(projectDirectory, input.session_id)?.activeTicket;
  const write = detectProjectFileWrite(command, target => {
    if (target === '' || /[$*?{}\x60]/u.test(target)) return false;
    const file = canonicalEditTarget(launchProjectDirectory, target, input.cwd);
    return (
      !isMetaPath(file, canonicalProjectDirectory) &&
      !isTestFile(file) &&
      nodePath.extname(file) !== '.feature'
    );
  });
  if (write !== undefined) {
    checkFirstEditClassification(projectDirectory, activeTicket ?? undefined);
    if (!activeTicket && enrolledTicketNeedsBinding(projectDirectory)) denyUnboundSmallWork();
    if (activeTicket) {
      const { folder } = getTicketInfo(projectDirectory, activeTicket);
      const tickets = nodePath.join(resolveNamespaceRoot(projectDirectory), 'tickets');
      if (
        folder !== undefined &&
        hasSmallWorkFacts(readFileSync(nodePath.join(tickets, folder, 'ticket.md'), 'utf8'))
      ) {
        deny(
          `Use the native file edit tool for ${write.path}. Safeword checks whether this work can proceed before changing production files.`,
          undefined,
          true,
        );
      }
    }
  }
  const processKill = detectBroadProcessKill(command);
  if (processKill) {
    deny(
      `Broad process kill blocked: \`${processKill.command} ${processKill.target}\` matches by name across the whole machine, killing every project's ${processKill.target} processes (dev servers, test runners, other sessions), not just this project's. Use the project-scoped \`"\${CLAUDE_PLUGIN_ROOT}"/resources/scripts/cleanup-zombies.sh\` instead.`,
      `Project-scoped alternatives: \`"\${CLAUDE_PLUGIN_ROOT}"/resources/scripts/cleanup-zombies.sh\` (auto-detects this project's processes; previews by default, --yes to kill), \`lsof -ti:<port> | xargs kill -9\` (port-scoped), or \`pkill -f "<pattern>.*$(pwd)"\` (path-scoped). See "\${CLAUDE_PLUGIN_ROOT}"/resources/guides/zombie-process-cleanup.md.`,
    );
  }
  if (GIT_COMMIT_COMMAND.test(command)) {
    enforceRefactorCommitGate(input.session_id);
  }
  // Closeout reads its binding from the working tree it runs in, so record it
  // there: the shell's cwd after any leading `cd`. Every host runs this gate,
  // so an unfollowable `cd` is denied for all of them.
  const closeoutTarget = closeoutBindingTarget(
    command,
    nodePath.resolve(launchProjectDirectory, input.cwd ?? '.'),
  );
  if (closeoutTarget?.kind === 'unresolved') deny(closeoutTarget.recovery);
  if (
    closeoutTarget?.kind === 'tree' &&
    (process.env.SAFEWORD_AGENT_RUNTIME === undefined ||
      process.env.SAFEWORD_AGENT_RUNTIME === 'claude')
  ) {
    rememberCloseoutBinding({
      projectDirectory: closeoutTarget.projectDirectory,
      runtime: 'claude',
      id: input.session_id,
      transcriptPath: input.transcript_path,
    });
  }
  process.exit(0);
}

// Only gate edit tools (Bash already handled above)
if (!EDIT_TOOLS.includes(tool)) {
  process.exit(0);
}

// ---------------------------------------------------------------------------
// Artifact prerequisite check: test-definitions.md requires a complete ticket spec
// Runs BEFORE META_PATHS exemption because test-definitions.md lives in .safeword-project/
// This is the one structural gate at the highest-leverage transition point.
// Understanding determines the quality of everything downstream.
// ---------------------------------------------------------------------------

if (
  nodePath.basename(editedFile) === 'test-definitions.md' &&
  isNamespacePath(editedFile, 'tickets/', projectDirectory) &&
  !existsSync(editedFile) // Only gate creation, not edits to existing files
) {
  const ticketDirectory = nodePath.dirname(editedFile);
  const ticketFile = nodePath.join(ticketDirectory, 'ticket.md');

  if (!existsSync(ticketFile)) {
    deny(
      'Cannot create test definitions without a ticket spec. Create ticket.md with Scope, Out of Scope, and Done When sections first.',
      withOrderingNote('Complete understanding (propose-and-converge) before writing scenarios.'),
    );
  }

  const ticketContent = readFileSync(ticketFile, 'utf8');
  const frontmatterMatch = ticketContent.match(/^---\r?\n([\s\S]*?)\r?\n---/);

  if (!frontmatterMatch) {
    deny(
      'Ticket spec has no YAML frontmatter. Add scope, out_of_scope, and done_when fields.',
      withOrderingNote('Complete understanding (propose-and-converge) before writing scenarios.'),
    );
  }

  const meta = parseFrontmatter(frontmatterMatch![1] ?? '');
  const missing = REQUIRED_INTAKE_FIELDS.filter(field => isEmptyFrontmatterValue(meta[field]));

  if (missing.length > 0) {
    deny(
      `Ticket frontmatter is missing: ${missing.join(', ')}. Complete understanding before writing scenarios.`,
      withOrderingNote(
        'Add the missing fields to ticket.md frontmatter, then create test-definitions.md.',
      ),
    );
  }

  // Phase gate: must have advanced past intake before writing scenarios.
  if (meta.phase === 'intake') {
    deny(
      'Ticket is still in intake phase. Update phase to define-behavior before writing scenarios.',
      withOrderingNote(
        'Complete understanding, then set phase: define-behavior in ticket frontmatter.',
      ),
    );
  }

  // Dimension artifact gate: features require dimensions.md before test-definitions.md.
  // Natural gate — next step's input doesn't exist if prior step was skipped.
  // The artifact may be a real dimension table OR a single `skip: <non-empty reason>`
  // line (ticket MKVNFB) — the escape valve for tiny features with one obvious dimension.
  if (meta.type === 'feature') {
    const dimensionsFile = nodePath.join(ticketDirectory, 'dimensions.md');
    if (!existsSync(dimensionsFile)) {
      deny(
        'Features require dimensions.md before test-definitions.md. Document behavioral dimensions and partitions first.',
        'Create dimensions.md with a dimension table, or write `skip: <non-empty reason>` as the entire content to deliberately omit.',
      );
    }
    // If the file is a pure `skip: <reason>` declaration, validate the reason.
    // Multi-line content-bearing files don't match this regex and pass through.
    const dimensionsContent = readFileSync(dimensionsFile, 'utf8').trim();
    const skipMatch = /^skip:(.*)$/i.exec(dimensionsContent);
    if (skipMatch && !isValidSkipReason(skipMatch[1] ?? '')) {
      deny(
        'dimensions.md `skip:` declaration requires a non-empty reason after the colon.',
        'Either write a real dimension table, or use `skip: <reason>` where the reason explains why no dimensions need enumerating (e.g., `skip: single behavioral dimension, no partitioning to enumerate`).',
      );
    }
  }

  // spec.md gate (ticket 9EA27P): features fail closed. A `type: feature`
  // ticket with no spec.md is denied here, rather than silently skipping the
  // JTBD/criteria gates below — without a spec.md those gates have nothing to check,
  // so a feature could otherwise reach done with no jobs or criteria. Tasks and
  // patches don't require a spec.md. The CLI scaffolds spec.md for new features,
  // so this only bites pre-product-layer (epic DZ2NM5) tickets, which pay a lazy
  // two-line `## Jobs To Be Done` + `skip: <reason>` the next time they advance.
  const specFile = nodePath.join(ticketDirectory, 'spec.md');
  const specExists = existsSync(specFile);
  if (meta.type === 'feature' && !specExists) {
    deny(
      'Features require a spec.md before test-definitions.md. Without one the JTBD and criteria gates have nothing to check.',
      'Author a Job To Be Done in spec.md under `## Jobs To Be Done` (persona from personas.md, in the "When I…, I want…, so I can…" form), or write `skip: <reason>` there to deliberately omit.',
    );
  }

  // JTBD gate (ticket Y2HCNJ): require ≥1 JTBD whose persona resolves against
  // personas.md, or a `skip: <reason>` in the Jobs To Be Done section. The
  // guard below now only spares tasks and patches — a feature with no spec.md
  // was already denied above.
  if (specExists) {
    const specContent = readFileSync(specFile, 'utf8');
    const ticketId = frontmatterScalar(meta, 'id');
    const isContractedChild =
      frontmatterScalar(meta, 'product_plan_contract') === 'v1' &&
      ['parent', 'parent_job', 'milestone'].every(
        key => frontmatterScalar(meta, key) !== undefined,
      );

    // Contracted children inherit the parent JTBD and own only Contribution +
    // Rules. Applying the standalone JTBD/criteria gates would force copied
    // prose or a fake skip marker into the deliberately delta-only child spec.
    if (isContractedChild) {
      if (ticketId === undefined) {
        deny(
          'spec.md criteria gate: contracted children require one scalar ticket id.',
          'Add a scalar `id` field to ticket.md before defining child-owned lineage Rules.',
        );
      }
      const parentJob = frontmatterScalar(meta, 'parent_job')!;
      const escapePattern = (value: string): string =>
        value.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const lineageRule = new RegExp(
        `^####\\s+${escapePattern(parentJob)}\\.${escapePattern(ticketId)}\\.R\\d+\\b`,
        'm',
      );
      if (!lineageRule.test(specContent)) {
        deny(
          'spec.md criteria gate: contracted children require at least one child-owned lineage Rule.',
          `Add a Rule under \`## Rules\` as \`#### ${parentJob}.${ticketId}.R1 — <business invariant>\`.`,
        );
      }
    } else {
      const jtbdVerdict = evaluateJtbdGate(specContent, readPersonasForGate());
      if (!jtbdVerdict.ok) {
        deny(
          `spec.md JTBD gate: ${jtbdVerdict.reason}.`,
          'Author a Job To Be Done in spec.md under `## Jobs To Be Done` (persona from personas.md, in the "When I…, I want…, so I can…" form), or write `skip: <reason>` there to deliberately omit.',
        );
      }

      // Criteria gate (ticket 31W8M3): each JTBD needs ≥1 numbered Rule
      // (`#### <jtbd-id>.R<n>`) or legacy Acceptance Criterion
      // (`#### <jtbd-id>.AC<n>`), or a per-JTBD `skip: <reason>`.
      const criteriaVerdict = evaluateCriteriaGate(specContent);
      if (!criteriaVerdict.ok) {
        deny(
          `spec.md criteria gate: ${criteriaVerdict.reason}.`,
          'Add a numbered Rule under each JTBD as `#### <jtbd-id>.R<n> — <invariant>` (a product-level invariant, not implementation) — or a legacy `#### <jtbd-id>.AC<n> — <capability>` — or `skip: <reason>` under that JTBD to omit it deliberately.',
        );
      }
    }

    // Review gate (NMSD94, Tier 1) — DEFAULT-OFF: only fires when
    // `.safeword/config.json` sets `reviewGate: true`. Scenarios require a review
    // stamp bound to THIS ticket's spec.md at its CURRENT content (so a stale or
    // cross-ticket review doesn't satisfy it). Inert until enabled, so it can't
    // brick a workflow before the stamp-earning step ships.
    if (isReviewGateOn()) {
      const priorScope = reviewScope(
        nodePath.basename(ticketDirectory),
        'spec',
        hashArtifact(specContent),
      );
      const stamps = readReviewStamps(priorScope);
      if (!reviewGateForNextAsset(priorScope, stamps).ok) {
        deny(
          'spec.md has not been reviewed at its current content. Review it (or log a skip with a reason) before writing scenarios.',
          'Run `/self-review` (or log a skip), then create test-definitions.md.',
        );
      }
    }
  }
}

function nextContentAfterEdit(
  toolInput: HookInput['tool_input'],
  priorContent: string,
): string | undefined {
  if (toolInput?.content !== undefined) return toolInput.content;
  if (toolInput?.edits) {
    let current = priorContent;
    for (const edit of toolInput.edits) {
      const next = applyUniqueEdit(current, edit.old_string ?? '', edit.new_string ?? '');
      if (next === undefined) return undefined;
      current = next;
    }
    return current;
  }
  if (toolInput?.old_string !== undefined) {
    if (toolInput.replace_all === true && toolInput.old_string !== '') {
      return priorContent.includes(toolInput.old_string)
        ? priorContent.split(toolInput.old_string).join(toolInput.new_string ?? '')
        : undefined;
    }
    return applyUniqueEdit(priorContent, toolInput.old_string, toolInput.new_string ?? '');
  }
  return undefined;
}

function requiredNextContent(toolInput: HookInput['tool_input'], priorContent: string): string {
  const proposed = nextContentAfterEdit(toolInput, priorContent);
  if (proposed === undefined) {
    deny(
      'Safeword could not reconstruct this canonical ticket edit safely.',
      'Use one exact, non-empty old_string match, or Write the complete file content.',
    );
  }
  return proposed;
}

function hasReconstructableEdit(toolInput: HookInput['tool_input']): boolean {
  return (
    toolInput?.content !== undefined ||
    toolInput?.edits !== undefined ||
    toolInput?.old_string !== undefined
  );
}

function frontmatterScalar(
  meta: Record<string, string | string[]>,
  key: string,
): string | undefined {
  const value = meta[key];
  return Array.isArray(value) ? undefined : value;
}

function frontmatterFromContent(content: string): Record<string, string | string[]> {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  return match ? parseFrontmatter(match[1] ?? '') : {};
}

// Shared predicate for the four ticket.md gates below. Exact-basename match
// (#673): a suffix check would let decoys like `sub-ticket.md` take the
// canonical-ticket branches and be judged on their own frontmatter.
const isCanonicalTicketEdit =
  nodePath.basename(editedFile) === 'ticket.md' &&
  isNamespacePath(editedFile, 'tickets/', projectDirectory);
const isCanonicalSpecEdit =
  nodePath.basename(editedFile) === 'spec.md' &&
  isNamespacePath(editedFile, 'tickets/', projectDirectory);

// Some hosts report a ticket/spec save without exposing either complete content
// or an applicable edit delta. There is no proposed state to validate in that
// case, and these files are otherwise meta paths, so preserve the established
// permissive behavior instead of manufacturing a transition from missing data.
if ((isCanonicalTicketEdit || isCanonicalSpecEdit) && !hasReconstructableEdit(input.tool_input)) {
  process.exit(0);
}

interface CanonicalTicketEditContext {
  priorContent: string;
  proposedContent: string;
  priorMeta: Record<string, string | string[]>;
  proposedMeta: Record<string, string | string[]>;
}

let cachedCanonicalTicketEditContext: CanonicalTicketEditContext | undefined;

function canonicalTicketEditContext(): CanonicalTicketEditContext {
  if (cachedCanonicalTicketEditContext !== undefined) return cachedCanonicalTicketEditContext;
  const priorContent = existsSync(editedFile) ? readFileSync(editedFile, 'utf8') : '';
  const proposedContent = requiredNextContent(input.tool_input, priorContent);
  cachedCanonicalTicketEditContext = {
    priorContent,
    proposedContent,
    priorMeta: frontmatterFromContent(priorContent),
    proposedMeta: frontmatterFromContent(proposedContent),
  };
  return cachedCanonicalTicketEditContext;
}

// A new feature's activation signals may be uncommitted, so Git history cannot
// preserve provenance yet. Keep at least one current signal alive across edits:
// the normal transition gates then require the complete three-signal contract.
// This closes the two-edit downgrade where markers were removed first and the
// phase was advanced in a later tool call.
if (isCanonicalTicketEdit || isCanonicalSpecEdit) {
  const toolInput = input.tool_input;
  if (hasReconstructableEdit(toolInput)) {
    const ticketDirectory = nodePath.dirname(editedFile);
    const ticketPath = nodePath.join(ticketDirectory, 'ticket.md');
    const specPath = nodePath.join(ticketDirectory, 'spec.md');
    const currentTicket = existsSync(ticketPath) ? readFileSync(ticketPath, 'utf8') : '';
    const currentSpec = existsSync(specPath) ? readFileSync(specPath, 'utf8') : '';
    const proposed = requiredNextContent(
      toolInput,
      isCanonicalTicketEdit ? currentTicket : currentSpec,
    );
    const priorActivated = hasInspirationActivationCandidate({
      ticketContent: currentTicket,
      specContent: currentSpec,
    });
    const proposedActivated = hasInspirationActivationCandidate({
      ticketContent: isCanonicalTicketEdit ? proposed : currentTicket,
      specContent: isCanonicalSpecEdit ? proposed : currentSpec,
    });
    if (priorActivated && !proposedActivated) {
      deny(
        'The last inspiration-contract activation signal cannot be removed before durable provenance exists.',
        'Restore at least one exact v1 activation signal. The phase-transition gate will require the complete ticket marker, scaffold sentinel, and spec marker before work advances.',
      );
    }
  }
}

// ---------------------------------------------------------------------------
// Phase-provenance gate (0KYEBN, #644 G2) — ALWAYS-ON. A feature ticket's
// phase is earned, not declared: born at intake, one canonical step at a time,
// deviations only via per-phase phase_skips justifications. Ordered BEFORE the
// #404 readiness gate so "wrong step" is reported before "step not earned".
// ---------------------------------------------------------------------------

// Implementation Planning decision gate (G1C9PP, #4200). Run before phase
// provenance so a request to enter the newly introduced phase reports the
// actual open decision instead of the transitional "unknown phase" fallback.
if (isCanonicalTicketEdit) {
  const { priorPhase, proposedPhase, proposedType } = phaseTransitionContext();
  if (
    proposedType === 'feature' &&
    priorPhase === 'plan-implementation' &&
    proposedPhase === 'plan-execution'
  ) {
    const ticketDirectory = nodePath.dirname(editedFile);
    assertPlanningContractCopy(nodePath.basename(ticketDirectory), 'plan-implementation');
    const verdict = evaluateExecutionPlanningEntry(ticketDirectory, { projectDirectory });
    if (!verdict.ok) deny(verdict.reason, verdict.remediation);

    if (isReviewGateOn()) {
      const planPath = nodePath.join(ticketDirectory, 'impl-plan.md');
      const planContent = existsSync(planPath) ? readFileSync(planPath, 'utf8') : '';
      const ticketScope = nodePath.basename(ticketDirectory);
      const planScope = reviewScope(ticketScope, 'impl-plan', hashArtifact(planContent));
      const reviewVerdict = reviewGateForNextAsset(planScope, readReviewStamps(planScope));
      if (!reviewVerdict.ok) {
        const planScopePrefix = `${ticketScope}:impl-plan@`;
        const hasSupersededReview = recordedReviewStamps().some(
          stamp => stamp.scope.startsWith(planScopePrefix) && stamp.scope !== planScope,
        );
        deny(
          hasSupersededReview
            ? 'The Implementation Plan changed after its recorded review, so that review is superseded and requires plan revalidation before it can authorize Execution Planning.'
            : 'The current Implementation Plan has not passed its required review, so Execution Planning cannot begin.',
          hasSupersededReview
            ? 'Run Implementation Plan revalidation against the current impl-plan.md, record the new content-bound review stamp, then retry the transition.'
            : 'Run the Implementation Plan review against the current impl-plan.md, record its content-bound review stamp, then retry the transition.',
        );
      }
    }
  }
}

if (isCanonicalTicketEdit) {
  // Only run phase provenance when the proposed content is reconstructable.
  // Later lineage gates deliberately fail closed for canonical ticket edits
  // whose payload cannot be reconstructed.
  const toolInput = input.tool_input;
  if (hasReconstructableEdit(toolInput)) {
    const context = canonicalTicketEditContext();
    const verdict = evaluateTicketWrite(
      existsSync(editedFile) ? context.priorContent : undefined,
      context.proposedContent,
    );
    if (!verdict.ok) {
      deny(verdict.reason, withOrderingNote(verdict.remediation));
    }
  }
}

/** Prior/proposed phase + proposed type for a canonical ticket.md edit. */
function phaseTransitionContext(): {
  priorPhase: string | undefined;
  proposedPhase: string | undefined;
  proposedType: string | undefined;
  priorHadParentReferences: boolean;
  proposedHasParentReferences: boolean;
  proposedHasCompleteParentReferences: boolean;
  priorParentContractActivated: boolean;
  priorContent: string;
  proposedContent: string;
} {
  const context = canonicalTicketEditContext();
  return {
    priorPhase: frontmatterScalar(context.priorMeta, 'phase'),
    proposedPhase: frontmatterScalar(context.proposedMeta, 'phase'),
    proposedType: frontmatterScalar(context.proposedMeta, 'type'),
    priorHadParentReferences: ['parent', 'parent_job', 'milestone'].some(
      key => frontmatterScalar(context.priorMeta, key) !== undefined,
    ),
    proposedHasParentReferences: ['parent', 'parent_job', 'milestone'].some(
      key => frontmatterScalar(context.proposedMeta, key) !== undefined,
    ),
    proposedHasCompleteParentReferences: ['parent', 'parent_job', 'milestone'].every(
      key => frontmatterScalar(context.proposedMeta, key) !== undefined,
    ),
    priorParentContractActivated:
      frontmatterScalar(context.priorMeta, 'product_plan_contract') === 'v1' ||
      frontmatterScalar(context.priorMeta, 'parent_job') !== undefined ||
      frontmatterScalar(context.priorMeta, 'parent_contract_digest') !== undefined,
    priorContent: context.priorContent,
    proposedContent: context.proposedContent,
  };
}

// A child may not shed its lineage in one edit and advance in a later edit.
// Parent resolution remains a phase-boundary cost; activation loss is checked
// on every existing canonical ticket edit because it is cheap and state-local.
if (isCanonicalTicketEdit) {
  const {
    priorPhase,
    proposedPhase,
    priorHadParentReferences,
    proposedHasParentReferences,
    proposedHasCompleteParentReferences,
    priorParentContractActivated,
    priorContent,
    proposedContent,
  } = phaseTransitionContext();
  if (
    existsSync(editedFile) &&
    priorParentContractActivated &&
    priorHadParentReferences &&
    !proposedHasCompleteParentReferences
  ) {
    if (proposedHasParentReferences) {
      deny(
        'Parent Product Plan reconciliation required: parent, parent_job, and milestone must be declared together.',
        'Restore the complete child lineage before making any other ticket change.',
      );
    }
    deny(
      'Parent Product Plan reconciliation required: parent references cannot be removed from a contracted child.',
      'Preserve the child references; converting a child to standalone work requires an explicit preservation-first migration.',
    );
  }
  if (existsSync(editedFile) && proposedPhase !== priorPhase) {
    const verdict = evaluateParentContract(projectDirectory, proposedContent, priorContent);
    if (!verdict.ok) {
      deny(
        `Parent Product Plan reconciliation required: ${verdict.reason}.`,
        'Review the parent changes, then run `safeword ticket reconcile-parent <ticket-id>` in intake or add `--accept` after intake.',
      );
    }
  }
}

// Feature readiness gate (#404): block new entries into define-behavior before
// scenario work starts. The existing test-definitions.md gate still guards the
// first scenario-file write; this catches the earlier phase edit.
if (isCanonicalTicketEdit) {
  const { priorPhase, proposedPhase, proposedType, proposedContent } = phaseTransitionContext();

  if (
    proposedType === 'feature' &&
    proposedPhase === 'define-behavior' &&
    priorPhase !== proposedPhase
  ) {
    const ticketFolder = nodePath.basename(nodePath.dirname(editedFile));
    const readiness = evaluateFeatureTicketReadiness(projectDirectory, ticketFolder, {
      ticketContent: proposedContent,
    });
    if (!readiness.ok) {
      deny(
        formatFeatureTicketReadiness(readiness),
        'Complete the listed intake artifacts, then retry the phase change into define-behavior.',
      );
    }
  }
}

// Implement-entry planning gates (TXRHMD, #480; 7CAMAD) — ALWAYS-ON. The
// Implementation Plan must remain valid, and contracted new-flow features also
// require current Execution Plan authorization. Ordered after
// provenance/readiness so "wrong step" is reported before "plan not ready".
if (isCanonicalTicketEdit) {
  const { priorPhase, proposedPhase, proposedType } = phaseTransitionContext();

  if (proposedType === 'feature' && proposedPhase === 'implement' && priorPhase !== proposedPhase) {
    const ticketDirectory = nodePath.dirname(editedFile);
    if (priorPhase !== 'plan-execution') {
      assertPlanningContractCopy(nodePath.basename(ticketDirectory), 'plan-implementation');
    }
    const verdict = evaluateImplementEntry(ticketDirectory, { projectDirectory });
    if (!verdict.ok) {
      deny(verdict.reason, verdict.remediation);
    }
    if (priorPhase === 'plan-execution') {
      const ticketId = frontmatterScalar(canonicalTicketEditContext().proposedMeta, 'id');
      if (ticketId === undefined) {
        deny(
          'Safeword could not identify the feature ticket for coding authorization.',
          'Restore the ticket frontmatter id, then retry the move to implement.',
        );
      }
      const authorization = evaluateCodingAuthorization(projectDirectory, ticketId);
      if (!authorization.ok) deny(authorization.reason, authorization.remediation);
    }
  }
}

// Review gate (NMSD94, Tier 2). On a ticket.md edit that changes `phase:`, block
// leaving the phase until an independent phase-exit review stamp exists for it.
// The stamp is produced from the shared coordinator's validated result and logged
// via `write-review-stamp.ts --phase`. Enforced unless `reviewGate` excludes this
// exit: absent or `true` covers every phase, a list covers only what it names.
if (isCanonicalTicketEdit) {
  const context = canonicalTicketEditContext();
  const exitedPhase = detectPhaseAdvance(context.priorContent, context.proposedContent);
  const feature = frontmatterFromContent(context.priorContent).type === 'feature';
  const nextPhase = frontmatterFromContent(context.proposedContent).phase;
  const enteringReview =
    feature && exitedPhase === 'define-behavior' && nextPhase === 'scenario-gate';
  const reopeningDraft =
    feature && exitedPhase === 'scenario-gate' && nextPhase === 'define-behavior';
  // Collect both approvals in one phase so changing the ticket cannot stale the first receipt.
  const leavingReview = feature && exitedPhase === 'scenario-gate';
  if (exitedPhase !== undefined && !enteringReview && !reopeningDraft) {
    const ticketFolder = nodePath.basename(nodePath.dirname(editedFile));
    const phases = leavingReview ? ['scenario-gate', 'define-behavior'] : [exitedPhase];
    const readReceipt = createReviewReceiptReader(projectDirectory);
    const ledger = recordedReviewStamps();
    let skippedReview = false;
    for (const phase of phases.filter(reviewGateAppliesTo)) {
      const scope = reviewScope(ticketFolder, 'phase', phase);
      const stamps = verifiedStamps(ledger, projectDirectory, scope, readReceipt);
      if (!gatePhaseAdvance(scope, stamps).ok) {
        deny(
          `Phase "${phase}" has no independent review stamp — advancing is blocked until a fork review of the phase is logged.`,
          `Run safeword review run ${reviewKindForPhase(phase)} on the phase output and record its receipt with write-review-stamp.ts --phase ${phase}.`,
        );
      }
      const satisfying = stamps.findLast(
        item =>
          isSatisfyingCoordinatorReviewStamp(scope, item) || isSatisfyingSkipStamp(scope, item),
      );
      if (satisfying?.skipReason) skippedReview = true;
      if (leavingReview && phase === 'define-behavior' && reviewGateAppliesTo('scenario-gate')) {
        const general = stamps.findLast(
          item =>
            isSatisfyingCoordinatorReviewStamp(scope, item) || isSatisfyingSkipStamp(scope, item),
        );
        if (
          general?.reviewId &&
          !general.skipReason &&
          !specialistClearedBeforeGeneral(
            ledger,
            projectDirectory,
            ticketFolder,
            readReceipt(general.reviewId),
            readReceipt,
          )
        ) {
          deny(
            'Scenario review must clear before general review of the same saved scenarios.',
            'Obtain current specialist approval, then run quality-review on the saved scenario source and ledger before asking for acceptance.',
          );
        }
      }
    }
    if (
      leavingReview &&
      reviewGateAppliesTo('scenario-gate') &&
      !['cursor', 'opencode'].includes(process.env.SAFEWORD_AGENT_RUNTIME ?? '') &&
      !skippedReview &&
      claudeScenarioEvent({
        cwd: projectDirectory,
        hook_event_name: 'ScenarioAcceptanceCheck',
        ticket_path: editedFile,
      }).status !== 'accepted'
    ) {
      deny(
        'Scenario acceptance is required before planning.',
        'Present the current independently reviewed scenarios and record the operator’s acceptance before advancing.',
      );
    }
  }
}
// ---------------------------------------------------------------------------
// blocked_on hard gate (ticket MBGQ89) — ALWAYS-ON. On a ticket.md edit that
// advances phase out of intake, deny while any same-repo blocked_on target is
// not done (override with a substantive reason). Joins the phase-gate family.
// ---------------------------------------------------------------------------

if (isCanonicalTicketEdit) {
  const context = canonicalTicketEditContext();
  const denial = evaluateBlockedOnGate(context.priorContent, context.proposedContent, id => {
    const info = getTicketInfo(projectDirectory, id);
    return { found: info.folder !== undefined, status: info.status };
  });
  if (denial !== undefined) {
    deny(denial.reason, denial.remedy);
  }
}

// ---------------------------------------------------------------------------
// SHA-or-skip annotation gate (ticket J7VBGJ, Rule 1)
// On Edit/Write/MultiEdit of test-definitions.md, any [ ] → [x] transition
// must carry either a SHA (`- [x] RED abc1234`) or `skip: <non-empty reason>`.
// Pre-existing [x] without annotation is silently allowed (forward-looking).
// ---------------------------------------------------------------------------

if (
  nodePath.basename(editedFile) === 'test-definitions.md' &&
  isNamespacePath(editedFile, 'tickets/', projectDirectory)
) {
  if (input.tool_name === 'NotebookEdit') {
    deny(
      'Cannot update the markdown R/G/R ledger through NotebookEdit.',
      'Use Edit, Write, or MultiEdit so Safeword can reconstruct and validate the exact checkbox transition.',
    );
  }
  const transitions = collectNewTransitions(input, editedFile);
  const priorLedgerContent = existsSync(editedFile) ? readFileSync(editedFile, 'utf8') : '';
  const proposedLedgerContent = nextContentAfterEdit(input.tool_input, priorLedgerContent);
  if (transitions.some(transition => transition.editReconstructionFailed === true)) {
    deny(
      'Cannot reconstruct the exact MultiEdit ledger changes.',
      'Use an unambiguous replacement or explicit replace_all so every checkbox transition can be checked.',
    );
  }
  const relabeledEvidence = transitions.find(transition => transition.evidenceModeChanged === true);
  if (relabeledEvidence !== undefined) {
    deny(
      'Cannot retroactively relabel an already-checked RED as manual or live evidence.',
      'Leave the historical RED annotation unchanged. Reopen the scenario with a new unchecked RED row and record the manual/live evidence there.',
    );
  }
  const independentlyGatedGreens = transitions.filter(
    transition =>
      transition.step === 'GREEN' &&
      transition.evidenceMode === undefined &&
      transition.historicalEvidenceRemoved !== true,
  );
  if (independentlyGatedGreens.length > 1) {
    deny(
      'Cannot mark more than one independently reviewed GREEN row in one tool call.',
      'Split the edit so each GREEN transition receives one bounded executable-RED receipt check. This prevents a multi-replacement edit from outliving the host hook timeout.',
    );
  }
  if (
    transitions.filter(
      transition => transition.step === 'VERIFIED' && transition.historicalEvidenceRemoved !== true,
    ).length > 1
  ) {
    deny(
      'Cannot mark more than one VERIFIED row in one tool call.',
      'Check each scenario separately so its independent receipts and current proof are verified at the edit boundary.',
    );
  }
  // A checked row citing a SHA that names no commit was never evidence (a typo,
  // usually). Let it be rewritten in place to a SHA that does name a commit, so
  // a mistyped annotation cannot permanently block closeout (#6987).
  const correctsPhantomSha = (transition: CheckboxTransition): boolean => {
    const prior = classifyAnnotation(transition.priorAnnotation ?? '');
    const next = classifyAnnotation(transition.annotation);
    return (
      prior.kind === 'sha' &&
      isValidSha(prior.value) &&
      resolveCommitSha(projectDirectory, prior.value) === undefined &&
      next.kind === 'sha' &&
      isValidSha(next.value) &&
      resolveCommitSha(projectDirectory, next.value) !== undefined
    );
  };
  for (const transition of transitions) {
    if (transition.historicalEvidenceRemoved === true) {
      if (correctsPhantomSha(transition)) continue;
      deny(
        `Cannot move, rewrite, uncheck, or remove a ${transition.step} row that already carries historical evidence.`,
        `Keep the checked ${transition.step} row and its scenario binding intact. If you are renaming a scenario while checking another row, split those changes into separate edits.`,
      );
    }
    if (transition.step === 'VERIFIED') {
      const parsed = transition.retrospective;
      if (parsed?.kind !== 'claim' || transition.scenario === undefined) {
        deny(
          'Cannot mark VERIFIED without one scenario and two distinct review receipts.',
          'Use the exact `VERIFIED eligibility=<review-id> proof=<review-id>` row after both independent reviews complete.',
        );
      }
      const ticketFolder = nodePath.basename(nodePath.dirname(editedFile));
      const ticketId = ticketFolder.split('-', 1)[0] ?? '';
      const ledger = nodePath.relative(canonicalProjectDirectory, editedFile);
      const scenario = /^Scenario: (.+)$/u.exec(transition.scenario)?.[1];
      if (scenario === undefined) {
        deny(
          'Cannot mark VERIFIED without a standard Scenario heading.',
          'Keep this row under a unique `### Scenario: <title>` heading and retry.',
        );
      }
      const gateDenial = retrospectiveGateDenial(projectDirectory, {
        ticketId,
        scenario,
        ledger,
        eligibilityId: parsed.eligibilityId,
        proofId: parsed.proofId,
      });
      if (gateDenial !== undefined) {
        deny(
          `Cannot mark VERIFIED: ${gateDenial}`,
          'Restore an unchecked VERIFIED row, complete both independent reviews, and rerun the current retrospective proof gate.',
        );
      }
      continue;
    }
    if (transition.annotation === '') {
      deny(
        `Cannot mark "[x] ${transition.step}" without an annotation. Use "${transition.step} <sha>" or "${transition.step} skip: <non-empty reason>".`,
        'Every checkbox transition needs a commit SHA (proof of the work) or a deliberate skip with reason (auditable omission).',
      );
    }
    const kind = classifyAnnotation(transition.annotation);
    if (kind.kind === 'skip' && !isValidSkipReason(kind.reason)) {
      deny(
        `Cannot mark "[x] ${transition.step}" with empty skip reason. Use "skip: <non-empty reason>".`,
        'The text after "skip:" must not be empty or whitespace-only. A real reason is the audit trail.',
      );
    }
    if (kind.kind === 'sha' && !isValidSha(kind.value)) {
      deny(
        `Cannot mark "[x] ${transition.step}" with malformed SHA: ${JSON.stringify(kind.value)}.`,
        `Use "${transition.step} <7-40 hexadecimal commit SHA>" or "${transition.step} skip: <non-empty reason>".`,
      );
    }
    if (kind.kind === 'sha' && resolveCommitSha(projectDirectory, kind.value) === undefined) {
      deny(
        `Cannot mark "[x] ${transition.step}" with ${kind.value}: no commit with that SHA exists in this repository.`,
        `Check the SHA with \`git log --oneline\` and use the commit that holds this ${transition.step} work, or "${transition.step} skip: <non-empty reason>".`,
      );
    }
    if (
      transition.step === 'REFACTOR' &&
      transition.scenario !== undefined &&
      proposedLedgerContent !== undefined &&
      !scenarioHasCheckedStep(proposedLedgerContent, transition.scenario, 'GREEN')
    ) {
      deny(
        'Cannot mark REFACTOR before GREEN records the passing proof.',
        'Leave REFACTOR unchecked. Complete GREEN with its passing test evidence, then record REFACTOR under that same proof.',
      );
    }
    if (transition.step === 'GREEN') {
      const scenario = transition.scenario;
      if (scenario === undefined) {
        deny(
          'Cannot mark GREEN because Safeword could not identify the active scenario for executable RED review.',
          'Leave GREEN unchecked. If a heading was renamed or duplicated, revert that edit; then restore one standard level-2 through level-6 Scenario heading with RED/GREEN/REFACTOR rows and retry.',
        );
        continue;
      }
      // Manual/live is the intentional escape path for behavior that cannot be
      // executable. Both the durable ledger reference and the matching feature
      // tag must be present in the proposed state before GREEN can bypass the
      // executable review route.
      if (
        transition.evidenceMode !== undefined &&
        proposedLedgerContent !== undefined &&
        usesSeparateEvidencePath(proposedLedgerContent, scenario)
      ) {
        continue;
      }
      const ledger = nodePath.relative(canonicalProjectDirectory, editedFile);
      const gateDenial = executableRedGateDenial(scenario, ledger);
      if (gateDenial !== undefined) {
        deny(
          `Cannot mark GREEN without either prior manual/live evidence or a fresh independent executable RED approval. ${gateDenial}`,
          `Run the exact \`safeword review run executable-red --scenario ${JSON.stringify(scenario)} --ledger ${JSON.stringify(ledger)} ...\` request for the current proof, wait for independent approval, then retry this GREEN edit.`,
        );
      }
    }
  }
}

// Never block edits to tooling/meta files — these are not application code.
// (After artifact prerequisite check, which targets files in .safeword-project/)
// Project-relative match, NOT a substring of the absolute path — see isMetaPath.
if (isMetaPath(editedFile, canonicalProjectDirectory)) {
  process.exit(0);
}

// ---------------------------------------------------------------------------
// Shared state read — used by both implement phase gate and LOC gate below.
// ---------------------------------------------------------------------------

const sessionIdentity = resolveQualityStateIdentity(input);
const state = readSessionState(projectDirectory, sessionIdentity);

if (!isTestFile(editedFile) && nodePath.extname(editedFile) !== '.feature') {
  checkFirstEditClassification(projectDirectory, state?.activeTicket ?? undefined);
  if (!state?.activeTicket && enrolledTicketNeedsBinding(projectDirectory)) denyUnboundSmallWork();
}

if (!state) {
  process.exit(0);
}

// ---------------------------------------------------------------------------
// Implement phase gate: features need test-definitions.md before app code (#128)
// Tasks are exempt (per #126 retro — sizing boundary makes tasks lighter).
// Reads ticket state directly from disk (per #124 — no cached phase).
// ---------------------------------------------------------------------------

if (state.activeTicket) {
  const ticketInfo = getTicketInfo(projectDirectory, state.activeTicket);
  const ticketDirectory =
    ticketInfo.folder === undefined
      ? undefined
      : nodePath.join(resolveNamespaceRoot(projectDirectory), 'tickets', ticketInfo.folder);
  if (
    ticketDirectory !== undefined &&
    !isTestFile(editedFile) &&
    nodePath.extname(editedFile) !== '.feature'
  ) {
    const routingDenial = smallWorkRoutingDenial(
      projectDirectory,
      nodePath.join(ticketDirectory, 'ticket.md'),
      state.activeTicket,
      editedFile,
    );
    if (routingDenial !== undefined) deny(routingDenial, undefined, true);
  }
  const isBehaviorDefinitionEdit =
    (ticketInfo.phase === 'define-behavior' || ticketInfo.phase === 'scenario-gate') &&
    nodePath.extname(editedFile) === '.feature';

  if (editedFile) enforceIntakeReview(state.activeTicket, ticketInfo);

  // Planning code freeze (TXRHMD, #480): while a feature plans, application
  // code stays untouched — the plan is the phase's only deliverable. Meta
  // paths (ticket artifacts, impl-plan.md) already exited above. A significant
  // decision may also need to land in the configured durable architecture
  // record before plan review, so that exact project-owned target is allowed.
  if (
    ticketInfo.type === 'feature' &&
    (ticketInfo.phase === 'plan-implementation' || ticketInfo.phase === 'plan-execution')
  ) {
    if (isConfiguredArchitectureRecordEdit(editedFile, projectDirectory)) {
      process.exit(0);
    }
    recordFailure(projectDirectory, input.session_id, `${ticketInfo.phase}-code-freeze`);
    deny(
      `Feature at ${ticketInfo.phase} phase: application code stays untouched while planning. Finish the current plan, advance the ticket to implement, then write code.`,
      ticketInfo.phase === 'plan-implementation'
        ? 'Author impl-plan.md next to ticket.md (scaffold from "\${CLAUDE_PLUGIN_ROOT}"/resources/templates/impl-plan-template.md), then advance to plan-execution.'
        : 'Author and review execution-plan.md next to ticket.md, then set phase: implement to unlock code edits.',
    );
  }

  const executionReviewRecorded =
    ticketInfo.folder !== undefined &&
    parseReviewStamps(
      existsSync(nodePath.join(resolveNamespaceRoot(projectDirectory), 'skill-invocations.log'))
        ? readFileSync(
            nodePath.join(resolveNamespaceRoot(projectDirectory), 'skill-invocations.log'),
            'utf8',
          )
        : '',
    ).some(
      stamp =>
        stamp.scope === `${ticketInfo.folder}:phase@plan-execution` &&
        stamp.skipReason === undefined,
    );
  if (
    ticketInfo.type === 'feature' &&
    ticketInfo.folder !== undefined &&
    ticketDirectory !== undefined &&
    !isBehaviorDefinitionEdit &&
    (executionReviewRecorded || executionPlanContractProvenance(ticketDirectory) !== 'absent')
  ) {
    const authorization = evaluateCodingAuthorization(projectDirectory, state.activeTicket);
    if (!authorization.ok) {
      recordFailure(projectDirectory, input.session_id, 'coding-authorization-denied');
      deny(authorization.reason, authorization.remediation);
    }
    const redAction = firstNamedRedAction(projectDirectory, ticketInfo.folder);
    if (redAction !== undefined && !isTestFile(editedFile)) {
      recordFailure(projectDirectory, input.session_id, 'production-before-named-red');
      deny(
        `Production code cannot precede the current scenario's named RED: ${redAction}`,
        `Run the named RED action first: ${redAction}`,
      );
    }
  }

  if (ticketInfo.type === 'feature' && ticketInfo.phase === 'implement' && ticketInfo.folder) {
    const testDefinitionsPath = nodePath.join(
      resolveNamespaceRoot(projectDirectory),
      'tickets',
      ticketInfo.folder,
      'test-definitions.md',
    );

    if (!existsSync(testDefinitionsPath)) {
      recordFailure(projectDirectory, input.session_id, 'implement-without-test-definitions');
      deny(
        'Feature at implement phase requires test-definitions.md before writing application code. Create test-definitions.md with scenarios first.',
        'Write scenarios (RED/GREEN/REFACTOR checkboxes) before implementation. Tasks are exempt from this gate.',
      );
    }
  }
}

// ---------------------------------------------------------------------------
// LOC gate: blast radius control — commit every ~400 LOC
// ---------------------------------------------------------------------------

// Check if commit happened → gate clears
const currentHead = (() => {
  try {
    return execSync('git rev-parse --short HEAD', {
      cwd: projectDirectory,
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe'],
    }).trim();
  } catch {
    return '';
  }
})();

if (state.lastCommitHash !== currentHead) {
  process.exit(0);
}

if (!state.gate) {
  process.exit(0);
}

// LOC gate stands down during a git merge/rebase/cherry-pick/revert so it can't
// block the edits that resolve the operation (ticket MT27QG).
if (
  state.gate === 'loc' &&
  state.locSinceCommit >= LOC_THRESHOLD &&
  !isGitOperationInProgress(projectDirectory)
) {
  recordFailure(projectDirectory, input.session_id, 'loc-exceeded');
  deny(`${state.locSinceCommit} LOC since last commit (threshold: ${LOC_THRESHOLD}).

Commit your progress before continuing.`);
}

// Remaining gates (tdd:*, phase:*) are reminders via prompt hook, not hard blocks.
// Exception: implement-without-test-definitions gate above (#128). See #109 / #114.
process.exit(0);
