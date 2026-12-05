// Safeword: the review-receipt decision core (ticket PB1GMZ). Pure, no I/O —
// write-review-stamp.ts collects the receipt by asking the CLI about the review
// and calls this to decide whether the stamp may be written.
//
// A stamp is a claim. `independence: cross-agent` claims a second agent
// reviewed this work; the agent making that claim is the one the review exists
// to check, so the claim needs a witness the agent did not write. The
// coordinator already keeps one: an integrity-signed job record whose status
// command revalidates the reviewed sources and reports `stale` when they moved.
// This core requires that witness for stamps that claim a coordinator verdict,
// and stays out of the way of stamps that claim nothing (self-review, skips).
//
// `.js` specifier (bun resolves it to the .ts source) so tsc accepts this module
// when the test suite pulls it into the typecheck graph — the tested-lib rule.

import nodePath from 'node:path';

import type { GateVerdict } from './review-ledger.js';

/** What a stamp asserts, from the flags write-review-stamp.ts was given. */
export interface StampClaim {
  /** Present when the stamp reports a coordinator-assessed independence level. */
  readonly independence?: string;
  /** A deliberate, logged skip asserts no review happened at all. */
  readonly skip?: boolean;
  /** Artifact stamps name the reviewed file (`impl-plan` → `impl-plan.md`). */
  readonly artifact?: string;
  /** Phase stamps name the exited phase, which matches the review kind. */
  readonly phase?: string;
  /**
   * The ticket the stamp is being written for. Every stamp is ticket-scoped, so
   * the cited review has to have covered THIS ticket: without it, a fresh
   * approval for ticket A witnesses the same artifact name or phase on ticket B.
   */
  readonly ticketFolder: string;
  /** Project root used to resolve the coordinator's repo-relative targets. */
  readonly projectDirectory: string;
  /** Exact configured ticket directory this stamp is about. */
  readonly ticketDirectory: string;
  /** Intake's real output: features have a spec; lighter tickets use ticket.md. */
  readonly intakeArtifact?: 'spec.md' | 'ticket.md';
  /** Repo-relative files changed by the current branch/worktree. */
  readonly implementationFiles?: readonly string[];
  /** Scenario source declared by this ticket, which may live outside its folder. */
  readonly scenarioArtifact?: string;
  /** Author runtime the stamp reports, when it reports one. */
  readonly authorAgent?: string;
  /** Actual reviewer runtime the stamp reports, when it reports one. */
  readonly reviewerAgent?: string;
}

/** The fields `review status <id> --json` reports about a review. */
export interface ReviewReceipt {
  readonly reviewId?: string;
  readonly startedAt?: string;
  readonly completedAt?: string;
  readonly status?: string;
  readonly kind?: string;
  readonly targets?: readonly string[];
  /** Exact generated files excluded by authenticated, current coordinator scope. */
  readonly excludedTargets?: readonly string[];
  readonly independence?: string;
  readonly authorAgent?: string;
  readonly actualReviewer?: string;
  /** Model explicitly pinned on the coordinator route, when one was pinned. */
  readonly reviewerModel?: string;
}

/**
 * The review kind that witnesses a given phase exit.
 *
 * Three exits have a specialist reviewer whose rubric is generated from the same
 * skill that authors the artifact, so the kind and the phase name coincide.
 * Every other exit is witnessed by the general `quality-review`.
 *
 * Before this mapping existed the check was `receipt.kind === claim.phase`,
 * which quietly made five exits unsatisfiable: a stamp for `intake`,
 * `define-behavior`, `implement`, `verify` or `done` could never cite a matching
 * review. The gate still blocked, but only an uncited stamp or a logged skip
 * could clear it — which is not the independent review the gate exists to
 * require (ticket KHL52X).
 *
 * Adding a specialist kind later narrows this fallback rather than widening it.
 */
export function reviewKindForPhase(phase: string): string {
  return phase === 'scenario-gate' || phase === 'plan-implementation' || phase === 'plan-execution'
    ? phase
    : 'quality-review';
}

/** Levels that assert a coordinator ran and returned a verdict. */
const COORDINATOR_CLAIMS = new Set(['cross-agent', 'reduced', 'degraded']);

/** Whether a stamp asserts a coordinator ran — the claims that need a witness. */
export function claimsCoordinatorVerdict(independence?: string): boolean {
  return independence !== undefined && COORDINATOR_CLAIMS.has(independence);
}

/**
 * Rebuild the claim a ledger stamp is making from its scope key, so the read
 * path can hold a written stamp to the same standard the write path applied.
 * `reviewScope` builds `<ticketFolder>:<artifact>@<hash>`, with `phase` as the
 * artifact and the phase name as the hash. The caller supplies the resolved
 * project/ticket path alongside provenance. Returns undefined for a scope that
 * does not parse — an unreadable claim is not a satisfied one.
 */
export function claimFromScope(
  scope: string,
  context: Omit<StampClaim, 'ticketFolder' | 'artifact' | 'phase'>,
): StampClaim | undefined {
  const separator = scope.indexOf(':');
  const at = scope.lastIndexOf('@');
  if (separator <= 0 || at <= separator + 1) return undefined;

  const ticketFolder = scope.slice(0, separator);
  const artifact = scope.slice(separator + 1, at);
  const tail = scope.slice(at + 1);
  if (ticketFolder === '' || artifact === '' || tail === '') return undefined;

  return artifact === 'phase'
    ? { ...context, ticketFolder, phase: tail }
    : { ...context, ticketFolder, artifact };
}

/** Resolve a recorded target without reinterpreting legal POSIX filename characters. */
function resolveTarget(target: string, projectDirectory: string): string | undefined {
  if (nodePath.sep !== '\\' && target.includes('\\')) return undefined;
  return nodePath.resolve(projectDirectory, target);
}

/** Whether a reviewed target is contained by this exact configured ticket directory. */
function relativeTicketTarget(target: string, claim: StampClaim): string | undefined {
  const resolvedTarget = resolveTarget(target, claim.projectDirectory);
  if (resolvedTarget === undefined) return undefined;
  const relative = nodePath.relative(claim.ticketDirectory, resolvedTarget);
  if (
    relative === '' ||
    relative === '..' ||
    relative.startsWith(`..${nodePath.sep}`) ||
    nodePath.isAbsolute(relative)
  )
    return undefined;
  return relative;
}

/**
 * An artifact stamp needs the reviewed file to be THIS ticket's copy, so the
 * ticket folder has to be the file's own parent directory — not merely present
 * somewhere along the path.
 */
function coversArtifact(targets: readonly string[], claim: StampClaim, artifact: string): boolean {
  return targets.some(target => relativeTicketTarget(target, claim) === `${artifact}.md`);
}

/** Whether an exact file or reviewed parent directory covers a changed file. */
function targetCoversFile(target: string, file: string, projectDirectory: string): boolean {
  const resolvedTarget = resolveTarget(target, projectDirectory);
  const resolvedFile = resolveTarget(file, projectDirectory);
  if (resolvedTarget === undefined || resolvedFile === undefined) return false;
  const relative = nodePath.relative(resolvedTarget, resolvedFile);
  return (
    relative === '' ||
    (relative !== '..' &&
      !relative.startsWith(`..${nodePath.sep}`) &&
      !nodePath.isAbsolute(relative))
  );
}

/** Whether the receipt covered the artifact produced by this workflow phase. */
function coversPhase(
  targets: readonly string[],
  claim: StampClaim,
  phase: string,
  excludedTargets: readonly string[] = [],
): boolean {
  const ticketTargets = targets
    .map(target => relativeTicketTarget(target, claim))
    .filter((target): target is string => target !== undefined);

  if (phase === 'intake')
    return claim.intakeArtifact !== undefined && ticketTargets.includes(claim.intakeArtifact);
  if (phase === 'define-behavior' || phase === 'scenario-gate') {
    const declaredScenario =
      claim.scenarioArtifact === undefined
        ? undefined
        : resolveTarget(claim.scenarioArtifact, claim.projectDirectory);
    if (declaredScenario !== undefined)
      return targets.some(
        target => resolveTarget(target, claim.projectDirectory) === declaredScenario,
      );
    return ticketTargets.some(
      target => target === 'test-definitions.md' || target.endsWith('.feature'),
    );
  }
  if (phase === 'plan-implementation') return ticketTargets.includes('impl-plan.md');
  if (phase === 'plan-execution') return ticketTargets.includes('execution-plan.md');
  if (phase === 'verify') return ticketTargets.includes('verify.md');
  if (phase === 'done') return ticketTargets.includes('ticket.md');
  if (phase === 'implement') {
    // Without a current Git change set there is no independent evidence that
    // a reviewed file is the implementation this phase produced.
    const changed = implementationChanges(claim, excludedTargets);
    if (changed.length === 0) return false;
    return uncoveredFiles(changed, targets, claim.projectDirectory).length === 0;
  }
  return false;
}

/** Changed implementation files outside the ticket folder and coordinator exclusions. */
function implementationChanges(claim: StampClaim, excludedTargets: readonly string[]): string[] {
  if (claim.implementationFiles === undefined) return [];
  const excluded = new Set(
    excludedTargets
      .map(target => resolveTarget(target, claim.projectDirectory))
      .filter((target): target is string => target !== undefined),
  );
  return claim.implementationFiles.filter(target => {
    const resolved = resolveTarget(target, claim.projectDirectory);
    return (
      relativeTicketTarget(target, claim) === undefined &&
      (resolved === undefined || !excluded.has(resolved))
    );
  });
}

/** The changed files no review target covers. */
function uncoveredFiles(
  files: readonly string[],
  targets: readonly string[],
  projectDirectory: string,
): string[] {
  return files.filter(
    file => !targets.some(target => targetCoversFile(target, file, projectDirectory)),
  );
}

/** For an implement rejection, the changed files the review must still cover. */
function uncoveredSuffix(
  claim: StampClaim,
  targets: readonly string[],
  excluded?: readonly string[],
): string {
  if (claim.phase !== 'implement') return '';
  const missing = uncoveredFiles(
    implementationChanges(claim, excluded ?? []),
    targets,
    claim.projectDirectory,
  );
  return missing.length === 0 ? '' : `; not reviewed: ${missing.join(', ')}`;
}

/**
 * Whether a stamp may be written. Rejections name what to do next, because the
 * agent reading them is mid-workflow and the alternative to a clear instruction
 * is a plausible-looking workaround.
 */
export function receiptGateVerdict(claim: StampClaim, receipt?: ReviewReceipt): GateVerdict {
  if (claim.skip === true) return { ok: true };
  if (claim.independence === undefined || !COORDINATOR_CLAIMS.has(claim.independence))
    return { ok: true };

  if (receipt?.reviewId === undefined)
    return {
      ok: false,
      reason:
        `a stamp claiming "independence: ${claim.independence}" must cite the review that produced it — ` +
        'pass --review-id <review_id from the coordinator result>',
    };

  if (receipt.status !== 'approved')
    return {
      ok: false,
      reason:
        receipt.status === 'stale'
          ? `review ${receipt.reviewId} is stale — its sources changed after the review; rerun it against the current sources`
          : `review ${receipt.reviewId} did not approve (status: ${receipt.status ?? 'unknown'})`,
    };

  // A stamp reports the coordinator's provenance verdict; the receipt is where
  // that verdict actually lives. Compared here, a degraded same-agent review
  // cannot be written up as cross-agent. Absent fields fail closed: an
  // unwitnessed claim is exactly what this gate exists to refuse.
  if (receipt.independence !== claim.independence)
    return {
      ok: false,
      reason: `review ${receipt.reviewId} recorded "independence: ${receipt.independence ?? 'none recorded'}", not the "${claim.independence}" the stamp claims`,
    };

  const provenance = [
    ['author', claim.authorAgent, receipt.authorAgent],
    ['reviewer', claim.reviewerAgent, receipt.actualReviewer],
  ] as const;
  for (const [field, claimed, recorded] of provenance) {
    if (claimed !== undefined && recorded !== claimed)
      return {
        ok: false,
        reason: `review ${receipt.reviewId} recorded "${field}: ${recorded ?? 'none recorded'}", not the "${claimed}" the stamp claims`,
      };
  }

  const targets = receipt.targets ?? [];

  if (claim.phase !== undefined) {
    const requiredKind = reviewKindForPhase(claim.phase);
    if (receipt.kind !== requiredKind)
      return {
        ok: false,
        reason: `review ${receipt.reviewId} is a "${receipt.kind ?? 'unknown'}" review, but the "${claim.phase}" exit needs a "${requiredKind}" review`,
      };
    if (!coversPhase(targets, claim, claim.phase, receipt.excludedTargets))
      return {
        ok: false,
        reason: `review ${receipt.reviewId} did not cover the work produced by the "${claim.phase}" phase in ${claim.ticketFolder} — it covered ${targets.join(', ') || 'nothing'}${uncoveredSuffix(claim, targets, receipt.excludedTargets)}`,
      };
  }

  if (claim.artifact !== undefined && !coversArtifact(targets, claim, claim.artifact))
    return {
      ok: false,
      reason: `review ${receipt.reviewId} did not review ${claim.ticketFolder}/${claim.artifact}.md — it covered ${targets.join(', ') || 'nothing'}`,
    };

  return { ok: true };
}
