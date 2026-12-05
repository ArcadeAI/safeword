#!/usr/bin/env bun
// Safeword: Quality Gates - PostToolUse observer
// Counts LOC via git diff --stat HEAD, detects phase changes, and updates
// per-session quality state. Fires on Edit|Write|MultiEdit|NotebookEdit|Bash

import { execFileSync, execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import nodePath from 'node:path';

import { isGitOperationInProgress } from './lib/git-operation.ts';
import { ensureTransientStateIgnore } from './lib/project-state.ts';
import { finalizeReadinessReceipt } from './lib/pr-readiness-guard.ts';
import { getQualityMessage } from './lib/quality.ts';
import {
  awaitsIntakeApproval,
  getStateFilePath,
  featureSwitchHint,
  stateStorageKey,
  LOC_THRESHOLD,
  projectMetaPaths,
  type QualityState,
  resolveQualityStateIdentity,
} from './lib/quality-state.ts';
import { getTicketInfo } from './lib/active-ticket.ts';
import { shouldReviewPhase } from './lib/review-trigger.ts';
import { promoteSmallWorkAfterTicketEdit } from './lib/small-work-admission.ts';
import { isTicketCloseEdit } from './lib/ticket-close.ts';
import {
  hasSafewordProjectMarker,
  isNamespacePath,
  NAMESPACE_ROOT_DEFAULT,
  NAMESPACE_ROOT_LEGACY,
  canonicalPathForGate,
  configuredNamespaceRelativePath,
  resolveNamespaceRoot,
} from './lib/namespace-root.ts';
import {
  canonicalEditTarget,
  isEditTool,
  recordSessionProject,
  resolveLaunchDirectory,
  resolveToolProjectDirectory,
} from './lib/project-directory.ts';
import { installCrashCapture } from './lib/self-report.ts';

const crashCapture = installCrashCapture('post-tool-quality');

interface HookInput {
  session_id?: string;
  cwd?: string;
  tool_name?: string;
  tool_input?: {
    file_path?: string;
    notebook_path?: string;
    old_string?: string;
    new_string?: string;
    content?: string;
    edits?: Array<{ old_string?: string; new_string?: string }>;
  };
}

const launchProjectDirectory = resolveLaunchDirectory();

// Read hook input from stdin
let input: HookInput;
try {
  input = await Bun.stdin.json();
} catch {
  process.exit(0);
}

const editedFile = input.tool_input?.file_path ?? input.tool_input?.notebook_path ?? '';
// Real path of the edit target, as pre-tool-quality gates it: an alias (e.g. a
// symlink into a worktree's ticket folder) is owned and recognized by where it
// lands. Learnings tracking keeps the host spelling, which Stop matches against
// git status paths.
const canonicalEditedFile = canonicalEditTarget(launchProjectDirectory, editedFile, input.cwd);
// Same resolution as pre-tool-quality: state and the readiness receipt land in
// the enrolled worktree the session is working in, which is where the
// PR-readiness gate reads them (not the launch checkout).
const projectDirectory = resolveToolProjectDirectory(launchProjectDirectory, {
  tool: input.tool_name ?? '',
  editedFile,
  cwd: input.cwd,
});

// Profile plugins may run in any repository. Project state is only meaningful
// after explicit Safeword enrollment; observing a tool must never enroll one.
if (!hasSafewordProjectMarker(projectDirectory)) {
  process.exit(0);
}
crashCapture.setProject(projectDirectory);

// Stop and other session-level hooks have no edited file and a cwd that follows
// `cd`; they find this session's state through the tree its last edit landed in.
if (isEditTool(input.tool_name ?? '') && editedFile !== '') {
  recordSessionProject(input.session_id, projectDirectory);
}

// Stop resolves the same identity, so both hooks address one binding even when
// Codex Desktop omits session_id (#5633).
const stateFile = getStateFilePath(projectDirectory, resolveQualityStateIdentity(input));

// Load or create state
function loadState(): QualityState {
  if (existsSync(stateFile)) {
    try {
      return JSON.parse(readFileSync(stateFile, 'utf8'));
    } catch {
      // Corrupted file — reinitialize
    }
  }
  return {
    locSinceCommit: 0,
    lastCommitHash: '',
    activeTicket: null,
    gate: null,
    recentFailures: [],
    incrementedPatterns: [],
  };
}

function saveState(state: QualityState): void {
  if (!existsSync(stateFile)) {
    ensureTransientStateIgnore(
      projectDirectory,
      nodePath.basename(stateFile),
      '/quality-state-*.json',
    );
  }
  writeFileSync(stateFile, JSON.stringify(state, null, 2));
}

function getHeadHash(): string {
  try {
    return execSync('git rev-parse --short HEAD', {
      cwd: projectDirectory,
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe'],
    }).trim();
  } catch {
    return '';
  }
}

function countLoc(): number {
  try {
    // execFileSync (no shell): pathspecs are args, so no shell-quoting needed
    // (`:!path`, not the shell-escaped `':!path'`).
    const excludes = projectMetaPaths(projectDirectory).map(p => `:!${p}`);
    const diffStat = execFileSync('git', ['diff', '--stat', 'HEAD', '--', '.', ...excludes], {
      cwd: projectDirectory,
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    const insMatch = diffStat.match(/(\d+) insertions?\(\+\)/);
    const delMatch = diffStat.match(/(\d+) deletions?\(-\)/);
    return parseInt(insMatch?.[1] ?? '0') + parseInt(delMatch?.[1] ?? '0');
  } catch {
    return 0;
  }
}

// --- Main ---

const state = loadState();
const previousTicket = state.activeTicket;
const currentHead = getHeadHash();

// If no commits yet, skip enforcement
if (!currentHead) {
  process.exit(0);
}

// Check if commit happened (gate clears)
const headChanged = state.lastCommitHash !== currentHead;
if (headChanged) {
  state.locSinceCommit = 0;
  state.lastCommitHash = currentHead;
  state.gate = null;
  if (
    state.readinessReceiptPending === true &&
    state.recentCompletedTicket &&
    finalizeReadinessReceipt(projectDirectory, state.recentCompletedTicket)
  ) {
    state.readinessReceiptPending = false;
  }
}

// Count LOC
state.locSinceCommit = countLoc();

// LOC gate (only hard gate remaining — blast radius control). Stands down while
// a git merge/rebase/cherry-pick/revert is in progress: those incoming lines are
// not agent edits and must not block conflict resolution (ticket MT27QG).
if (state.gate === 'loc' && state.locSinceCommit < LOC_THRESHOLD) {
  state.gate = null;
}
if (state.locSinceCommit >= LOC_THRESHOLD && !isGitOperationInProgress(projectDirectory)) {
  state.gate = 'loc';
}

// Quality review surfaced as additionalContext when a phase boundary is crossed.
// Implement-step TDD reviews still happen as internal self-checks, but quiet
// implement mode keeps ordinary RED/GREEN/REFACTOR progress out of chat.
let reviewMessage: string | null = null;

// `<namespace root>/tickets/<folder>/…` → absolute path of that folder's
// ticket.md. The regex covers the default and legacy roots; a configured
// `paths.projectRoot` falls through to configuredRootTicketFile. A file not
// nested inside a ticket folder (e.g. `tickets/foo.md`) yields undefined, and
// `tickets/completed/<f>/…` resolves to the absent `tickets/completed/ticket.md`.
const escapedNamespaceRoots = [NAMESPACE_ROOT_DEFAULT, NAMESPACE_ROOT_LEGACY]
  .map(root => root.replaceAll('.', String.raw`\.`))
  .join('|');
const TICKET_FOLDER_PATTERN = new RegExp(`(?:^|/)(?:${escapedNamespaceRoots})/tickets/[^/]+/`);

function boundTicketFileForArtifact(filePath: string): string | undefined {
  const match = TICKET_FOLDER_PATTERN.exec(filePath);
  if (!match) return configuredRootTicketFile(filePath);
  const ticketFile = `${filePath.slice(0, match.index + match[0].length)}ticket.md`;
  return ticketFile.startsWith('/') ? ticketFile : nodePath.join(projectDirectory, ticketFile);
}

// Same mapping for a configured `paths.projectRoot`: the regex above only
// knows the default and legacy roots.
function configuredRootTicketFile(filePath: string): string | undefined {
  const relative = configuredNamespaceRelativePath(filePath, projectDirectory);
  const folder = /^tickets\/[^/]+\//.exec(relative ?? '')?.[0];
  if (folder === undefined) return undefined;
  return nodePath.join(resolveNamespaceRoot(projectDirectory), folder, 'ticket.md');
}

// One `field: value` line from ticket.md frontmatter (same shape getTicketInfo
// parses in lib/active-ticket.ts).
function frontmatterField(content: string, field: string): string | undefined {
  return content.match(new RegExp(`^${field}:\\s*(\\S+)`, 'm'))?.[1];
}

function ticketStatusAtHead(ticketFile: string): string | undefined {
  // Both sides canonical: ticketFile comes from the canonical edit path, and
  // macOS aliases `/var` to `/private/var`.
  const relativePath = nodePath.relative(
    canonicalPathForGate(projectDirectory),
    canonicalPathForGate(ticketFile),
  );
  if (relativePath === '..' || relativePath.startsWith(`..${nodePath.sep}`)) return undefined;
  try {
    const content = execFileSync(
      'git',
      ['show', `HEAD:${relativePath.split(nodePath.sep).join('/')}`],
      {
        cwd: projectDirectory,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      },
    );
    return frontmatterField(content, 'status');
  } catch {
    return undefined;
  }
}

function completedTicketIdForVerifyArtifact(filePath: string): string | undefined {
  if (
    !isNamespacePath(filePath, 'tickets/', projectDirectory) ||
    nodePath.basename(filePath) !== 'verify.md'
  ) {
    return undefined;
  }
  const ticketFile = boundTicketFileForArtifact(filePath);
  if (ticketFile === undefined || !existsSync(ticketFile)) return undefined;
  const content = readFileSync(ticketFile, 'utf8');
  return frontmatterField(content, 'status') === 'done'
    ? frontmatterField(content, 'id')
    : undefined;
}

// Active ticket binding (phase/TDD step no longer cached — derived at read time)
// Exact-basename match (#673): a suffix check would let decoys like
// `sub-ticket.md` shadow the folder's canonical ticket.md and bind to a
// stray/absent id instead of falling through to the artifact branch.
if (
  isNamespacePath(canonicalEditedFile, 'tickets/', projectDirectory) &&
  nodePath.basename(canonicalEditedFile) === 'ticket.md'
) {
  const fullPath = canonicalEditedFile.startsWith('/')
    ? canonicalEditedFile
    : nodePath.join(projectDirectory, canonicalEditedFile);
  if (existsSync(fullPath)) {
    let content = readFileSync(fullPath, 'utf8');

    // Track active ticket
    const ticketId = frontmatterField(content, 'id');
    const wasActiveTicket = ticketId !== undefined && state.activeTicket === ticketId;
    if (ticketId !== undefined) {
      state.activeTicket = ticketId;
    }

    // Auto-clear binding when ticket reaches done or backlog
    const ticketStatus = frontmatterField(content, 'status');
    if (
      ticketStatus !== undefined &&
      ticketStatus !== 'done' &&
      ticketId !== undefined &&
      state.recentCompletedTicket === ticketId
    ) {
      delete state.recentCompletedTicket;
      state.readinessReceiptPending = false;
    }
    if (ticketStatus === 'done' || ticketStatus === 'backlog') {
      if (ticketStatus === 'done' && ticketId !== undefined) {
        const previousStatus = ticketStatusAtHead(fullPath);
        const completedSinceHead = previousStatus !== undefined && previousStatus !== 'done';
        state.recentCompletedTicket = ticketId;
        // A closing edit may be the first ticket event observed in a resumed
        // session. Arm the receipt from the durable done state itself rather
        // than requiring a prior in-memory binding. The committed ticket must
        // actually be unfinished so merely observing an old done ticket cannot
        // bless an unrelated HEAD.
        if (wasActiveTicket || completedSinceHead) state.readinessReceiptPending = true;
        // A real close owes Stop's done gate, which can no longer find the
        // ticket through activeTicket (#5546). It fails closed: only positive
        // evidence that the ticket was already done rules a close out.
        const realClose = isTicketCloseEdit(content, input.tool_input);
        const owed = state.doneGateOwedTickets ?? [];
        if (realClose && !owed.includes(ticketId)) {
          state.doneGateOwedTickets = [...owed, ticketId];
        }
      }
      state.activeTicket = null;
    }

    const ticketPath = nodePath.relative(
      canonicalPathForGate(nodePath.join(resolveNamespaceRoot(projectDirectory), 'tickets')),
      fullPath,
    );
    if (
      ticketStatus === 'in_progress' &&
      ticketId !== undefined &&
      ticketPath.split(nodePath.sep).length === 2 &&
      !ticketPath.startsWith(`..${nodePath.sep}`) &&
      isEditTool(input.tool_name ?? '') &&
      !isGitOperationInProgress(projectDirectory)
    ) {
      reviewMessage = promoteSmallWorkAfterTicketEdit(projectDirectory, fullPath, ticketId) ?? null;
      if (reviewMessage !== null) content = readFileSync(fullPath, 'utf8');
    }

    // Per-phase review (enter-semantics, deduped). Fires on the first edit that
    // brings the ticket into an un-reviewed phase — autonomous-safe, since it
    // does not wait for a Stop. The Stop backstop covers non-edit phase bumps.
    const phase = frontmatterField(content, 'phase');
    if (shouldReviewPhase(phase, state.lastReviewedPhase)) {
      reviewMessage = [reviewMessage, getQualityMessage(phase)].filter(Boolean).join('\n\n');
      state.lastReviewedPhase = phase;
    }
  }
} else if (
  isNamespacePath(canonicalEditedFile, 'tickets/', projectDirectory) &&
  canonicalEditedFile.endsWith('.md')
) {
  // Broadened binding write-site (#630): a session resuming an in_progress
  // ticket usually edits its artifacts (spec.md, test-definitions.md, …)
  // without touching ticket.md, so artifact edits must also bind — otherwise
  // write-review-stamp.ts sees no session ticket and hard-fails whenever more
  // than one ticket is in_progress. The folder's ticket.md carries the id.
  // Binding demands status: in_progress — the full vocabulary (done, cancelled,
  // superseded, wontfix, blocked, …) must neither bind nor steal the binding;
  // an explicit non-active status only clears a binding to that same ticket, so
  // annotating an archived ticket cannot unbind the session from its real one.
  // Epics never bind (the stamp helper's in_progress scan excludes them). The
  // per-phase review trigger deliberately stays ticket.md-scoped.
  const ticketFile = boundTicketFileForArtifact(canonicalEditedFile);
  if (ticketFile !== undefined && existsSync(ticketFile)) {
    const content = readFileSync(ticketFile, 'utf8');
    const id = frontmatterField(content, 'id');
    const status = frontmatterField(content, 'status');
    const type = frontmatterField(content, 'type');
    if (id !== undefined) {
      if (status === 'in_progress') {
        if (type !== 'epic') state.activeTicket = id;
      } else if (status !== undefined && state.activeTicket === id) {
        state.activeTicket = null;
      }
    }
  }
}

// Re-running verification on an already-closed ticket deliberately refreshes
// the exact current HEAD without requiring a follow-up commit. A later unrelated
// commit remains stale because only this explicit verification edit may refresh.
const completedVerifyTicket = completedTicketIdForVerifyArtifact(canonicalEditedFile);
const receiptTicket =
  state.recentCompletedTicket ?? (state.activeTicket === null ? completedVerifyTicket : undefined);
if (
  receiptTicket &&
  completedVerifyTicket === receiptTicket &&
  (state.activeTicket === null || state.activeTicket === receiptTicket) &&
  finalizeReadinessReceipt(projectDirectory, receiptTicket)
) {
  state.recentCompletedTicket = receiptTicket;
  state.readinessReceiptPending = false;
}

// Novel-claim nudge: append the edited learnings file to the per-session
// pending set. Per-fingerprint dedup — if we've already armed for this file
// this session (whether pending or acknowledged), don't re-arm. Monotonic
// append-only state replaces the prior single-bit boolean (ticket 4N5Y28).
if (
  isNamespacePath(canonicalEditedFile, 'learnings/', projectDirectory) &&
  editedFile.endsWith('.md')
) {
  state.learningsNudgesPending ??= [];
  state.learningsNudgesAcknowledged ??= [];
  const alreadyArmed =
    state.learningsNudgesPending.includes(editedFile) ||
    state.learningsNudgesAcknowledged.includes(editedFile);
  if (!alreadyArmed) {
    state.learningsNudgesPending.push(editedFile);
  }
}

saveState(state);

if (
  state.activeTicket &&
  previousTicket !== state.activeTicket &&
  awaitsIntakeApproval(projectDirectory, getTicketInfo(projectDirectory, state.activeTicket))
) {
  const key = stateStorageKey(resolveQualityStateIdentity(input));
  const context = featureSwitchHint(state.activeTicket, key);
  reviewMessage = [reviewMessage, context].filter(Boolean).join('\n\n');
}

if (reviewMessage) {
  console.log(
    JSON.stringify({
      hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: reviewMessage },
    }),
  );
}
process.exit(0);
