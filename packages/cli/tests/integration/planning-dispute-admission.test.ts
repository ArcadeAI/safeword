import { createHash } from 'node:crypto';
import { appendFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import nodePath from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';
import { parse } from 'yaml';

import {
  createExecutionPlanDeliveryDefinition,
  normalizedExecutionPlanDigest,
  parseDeliveryPlanContract,
} from '../../src/execution-plan/delivery-checklist.js';
import {
  formatReviewStamp,
  hashArtifact,
  reviewScope,
} from '../../templates/hooks/lib/review-ledger.js';
import { EXECUTION_PLAN_SAMPLES } from '../fixtures/execution-plan-samples.js';
import { createConfiguredProject, createTemporaryDirectory, runCli } from '../helpers.js';
import { writePlanningInventories } from '../planning-fixtures.js';
import {
  cleanupTrustedReviewerDirectories,
  createTrustedReviewerDirectory,
  REVIEWER_CAPABILITIES,
} from '../review-fixtures.js';

const roots: string[] = [];
const ticketId = 'PEN123';
const folder = `.project/tickets/${ticketId}-portable-question`;
const suggestion = 'The plan omits the accepted current-approval check.';
const reason = 'The plan already preserves the accepted current-approval check.';

afterEach(() => {
  for (const root of roots) rmSync(root, { recursive: true, force: true });
  roots.length = 0;
  cleanupTrustedReviewerDirectories();
});

async function createReviewedProject(
  genericFreshPass = false,
  explicitResolution: boolean | 'different' = false,
  execution = false,
  author: 'codex' | 'claude' = 'codex',
) {
  const root = createTemporaryDirectory();
  const authorityRoot = createTemporaryDirectory();
  roots.push(root, authorityRoot);
  await createConfiguredProject(root);
  writePlanningInventories(root);
  if (author === 'claude') {
    const path = nodePath.join(root, '.safeword/config.json');
    const config = JSON.parse(readFileSync(path, 'utf8'));
    writeFileSync(
      path,
      JSON.stringify({
        ...config,
        crossAgentReviewRoutes: { claude: [{ reviewer: 'claude' }] },
      }),
    );
  }
  mkdirSync(nodePath.join(root, folder), { recursive: true });
  const ticketPath = nodePath.join(root, folder, 'ticket.md');
  writeFileSync(
    ticketPath,
    `---\nid: ${ticketId}\ntype: feature\nproduct_plan_contract: v1\nphase: ${execution ? 'plan-execution' : 'plan-implementation'}\nphase_anchors:\n  - scenario-gate: features/approval.feature\nscope:\n  - preserve current approval\nout_of_scope:\n  - optional audit export\n---\n`,
  );
  writeFileSync(
    nodePath.join(root, folder, 'spec.md'),
    `# Product Plan

## Product Bet

- **Expected outcome:** Builder can trust current approval.
- **Persona outcome inventory:** Builder receives current approval.
- **Known facts:** Approval is authenticated.
- **Assumptions:** Review remains available.
- **Unresolved product decisions:** none
- **Success threshold:** Current approval advances.
- **Project non-goals:** No optional audit export.

## Jobs To Be Done

### approval.BU1 — Trust approval

**Persona:** Builder (BU)

#### approval.BU1.R1 — Preserve approval

Only current approval advances.

## Shape

### M1 — Current approval

- **Outcome:** Review is current.
- **Non-goals:** Optional audit export.

## Surfaces

Affected:
- Safeword CLI
`,
  );
  const implementationPath = nodePath.join(root, folder, 'impl-plan.md');
  writeFileSync(
    implementationPath,
    '# Implementation Plan\n\n**Status:** planned\n\n## Approach\n\nPreserve current approval.\n\n## Decisions\n\nPreserve the coordinator.\n\n## Design alignment\n\nskip: no shared architecture change\n\n## Architecture applicability\n\nskip: no durable architecture records apply\n\n## Data applicability\n\nskip: no product data is stored\n\n## Known deviations\n\nskip: none\n\n## Assessment triggers\n\nRevisit if authority is lost.\n',
  );
  const planPath = execution
    ? nodePath.join(root, folder, 'execution-plan.md')
    : implementationPath;
  if (execution) {
    const sample = EXECUTION_PLAN_SAMPLES.find(candidate => candidate.id === 'one-coherent-change');
    if (sample === undefined) throw new Error('Missing one-change Execution Plan fixture');
    writeFileSync(
      planPath,
      `${sample.execution_plan}\n## Decisions\n\nPreserve the coordinator.\n`,
    );
  }
  mkdirSync(nodePath.join(root, 'features'), { recursive: true });
  writeFileSync(
    nodePath.join(root, 'features/approval.feature'),
    'Feature: Preserve approval\n  Scenario: Current approval\n    Given current evidence\n',
  );
  const reviewer = createTrustedReviewerDirectory('safeword-pending-question-');
  const reviewerInvocations = nodePath.join(authorityRoot, 'reviewer-invocations.log');
  const executionRecord = nodePath.join(authorityRoot, 'execution-review-record.json');
  writeFileSync(
    nodePath.join(reviewer, 'claude'),
    String.raw`#!${process.execPath}
if (process.argv.includes('--version')) { console.log('claude 1.0.0'); process.exit(0); }
if (process.argv.includes('--help')) { console.log(${JSON.stringify(REVIEWER_CAPABILITIES.claude)}); process.exit(0); }
require('node:fs').appendFileSync(${JSON.stringify(reviewerInvocations)}, 'review\n');
let input = ''; process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => { input += chunk; });
process.stdin.on('end', () => {
  const packet = JSON.parse(input.trim().split('\n').pop());
  const freshPass = ${genericFreshPass} && require('node:fs').readFileSync(${JSON.stringify(reviewerInvocations)}, 'utf8').trim().split('\n').length > 1;
  console.log(JSON.stringify({ structured_output: {
    schema_version: 1, dispatch_id: packet.dispatch_id, reviewer_agent: 'claude',
    evidence_records: { schema_version: 1, records: [] },
    verdict: freshPass ? 'approve' : 'request_changes', summary: 'The accepted boundary remains intact.',
    findings: freshPass ? [] : [{ severity: 'error', message: ${JSON.stringify(suggestion)} }],
    ...(${execution} ? { planning_destination: 'plan-execution',
      execution_plan_record: freshPass ? JSON.parse(require('node:fs').readFileSync(${JSON.stringify(executionRecord)}, 'utf8')) : null } : {}),
    ...(${JSON.stringify(explicitResolution)} ? { finding_resolutions: freshPass ? (packet.pending_corrections ?? []).map(finding => ({ review_id: finding.review_id, finding_fingerprint: ${explicitResolution === 'different'} ? 'a'.repeat(64) : finding.finding_fingerprint, judgment: 'addressed', reason: 'The corrected decision checks current exact-plan approval before advancement.' })) : [] } : {}),
  } }));
});
`,
    { mode: 0o755 },
  );
  const run = (args: string[], timeout?: number) =>
    runCli([...args, '--cwd', root, '--json', '--no-input'], {
      cwd: root,
      timeout,
      env: {
        PATH: `${reviewer}:/usr/bin:/bin`,
        SAFEWORD_AGENT_RUNTIME: author,
        SAFEWORD_REVIEW_KEY_ROOT: authorityRoot,
      },
    });
  const reviewPlan = () =>
    run([
      'review',
      'run',
      execution ? 'plan-execution' : 'plan-implementation',
      `${folder}/${nodePath.basename(planPath)}`,
      '--context',
      ...(execution ? [`${folder}/impl-plan.md`] : []),
      `${folder}/spec.md`,
      'features/approval.feature',
    ]);
  const review = await reviewPlan();
  expect(review.exitCode, `${review.stdout}\n${review.stderr}`).toBe(2);
  const reviewed = JSON.parse(review.stdout).data;
  expect(reviewed.status).toBe('changes_requested');
  return {
    authorityRoot,
    ticketPath,
    planPath,
    run,
    reviewPlan,
    executionRecord,
    reviewerInvocations,
    reviewId: reviewed.review_id as string,
  };
}

async function recordBlocker(
  project: Awaited<ReturnType<typeof createReviewedProject>>,
  ticket = ticketId,
) {
  const result = await project.run([
    'ticket',
    'record-review-disposition',
    ticket,
    project.reviewId,
    '1',
    '--dispute-class',
    'correctness',
    '--reason',
    reason,
    '--evidence',
    'Only current approval advances.',
  ]);
  expect(result.exitCode, result.stdout).toBe(2);
  expect(JSON.parse(result.stdout).data.disposition).toBe('unresolved-blocking');
  return JSON.parse(result.stdout);
}

async function createCorrectedDisputedPlan(
  genericFreshPass = false,
  explicitResolution: boolean | 'different' = false,
  execution = false,
  author: 'codex' | 'claude' = 'codex',
) {
  const project = await createReviewedProject(
    genericFreshPass,
    explicitResolution,
    execution,
    author,
  );
  await recordBlocker(project, nodePath.basename(folder));
  const before = 'Preserve the coordinator.';
  const after =
    'Preserve the coordinator. Authenticate that approval covers the current plan bytes before advancement.';
  const record = {
    version: 1,
    review_id: project.reviewId,
    finding_fingerprint: createHash('sha256')
      .update(JSON.stringify({ severity: 'error', message: suggestion }))
      .digest('hex'),
    decision: 'Decisions',
    before,
    after,
  };
  const changedPlan = `${readFileSync(project.planPath, 'utf8').replace(before, () => after)}\n## Review corrections\n\n\`\`\`json\n${JSON.stringify(record)}\n\`\`\`\n`;
  writeFileSync(project.planPath, changedPlan);
  return { project, record, changedPlan };
}

describe('disputed planning review admission', () => {
  it.each([false, true])(
    'requires explicit resolution at the Execution Plan gate (addressed: %s)',
    async addressed => {
      const { project, changedPlan } = await createCorrectedDisputedPlan(true, addressed, true);
      const parsed = parseDeliveryPlanContract(changedPlan);
      if (!parsed.ok) throw new Error(parsed.message);
      writeFileSync(
        project.executionRecord,
        JSON.stringify({
          slicing_decision: 'one_pull_request',
          rationale: 'One coherent approval change.',
          slices: [
            {
              name: 'Complete delivery',
              purpose: 'Preserve reviewed approval.',
              boundary: 'The reviewed delivery boundary.',
              prerequisites: [],
              proof: 'The real CLI test passes.',
              completion_signal: 'The command retains current approval.',
              relies_on_unmerged_successor: false,
            },
          ],
          obligation_owners: [{ obligation: 'Accepted behavior', slices: ['Complete delivery'] }],
          decision_statuses: [{ decision: 'Preserve the coordinator', status: 'unchanged' }],
          accepted_scenarios_covered: true,
          accepted_approach_preserved: true,
          normalized_plan_digest: normalizedExecutionPlanDigest(changedPlan),
          delivery_definition: createExecutionPlanDeliveryDefinition(parsed, false),
        }),
      );
      const review = await project.reviewPlan();
      const fresh = JSON.parse(review.stdout).data;
      expect(review.exitCode, JSON.stringify(fresh.review_routes ?? fresh.status)).toBe(0);
      expect(fresh.status, JSON.stringify(fresh.reviewer_output?.findings)).toBe('approved');
      expect(fresh.review_id).not.toBe(project.reviewId);
      const scope = reviewScope(nodePath.basename(folder), 'phase', 'plan-execution');
      const stamp = formatReviewStamp(
        scope,
        undefined,
        fresh.reviewer_model,
        'codex',
        'claude',
        'cross-agent',
        fresh.review_id,
      );
      appendFileSync(
        nodePath.resolve(project.ticketPath, '../../../skill-invocations.log'),
        `2026-11-21T15:00:00.000Z fixture ${stamp}\n`,
      );
      const ticketBefore = readFileSync(project.ticketPath, 'utf8');
      const admission = await project.run(['ticket', 'execution-prerequisite', ticketId], 5000);
      const response = JSON.parse(admission.stdout);
      expect(response.data.execution_plan_artifact.receipt).toBe('valid');
      const checklistIssues = response.findings.filter((finding: { code: string }) =>
        ['rejected_execution_plan_review', 'missing_admitted_delivery_checklist'].includes(
          finding.code,
        ),
      );
      if (addressed) expect(checklistIssues, admission.stdout).toEqual([]);
      else {
        expect(checklistIssues, admission.stdout).toEqual([
          expect.objectContaining({
            code: 'rejected_execution_plan_review',
            message: expect.stringContaining(suggestion),
          }),
        ]);
      }
      expect(readFileSync(project.ticketPath, 'utf8')).toBe(ticketBefore);
    },
  );

  it('allows a second ticket to advance while the first ticket remains blocked', async () => {
    const project = await createReviewedProject(true);
    await recordBlocker(project);
    const blockedTicket = readFileSync(project.ticketPath, 'utf8');
    const otherId = 'PEN456';
    const other = folder.replace(ticketId, () => otherId);
    const otherDirectory = nodePath.resolve(project.ticketPath, '../../', nodePath.basename(other));
    mkdirSync(otherDirectory);
    const originalTicket = parse(blockedTicket.split('---', 2)[1] ?? '');
    writeFileSync(
      nodePath.join(otherDirectory, 'ticket.md'),
      `---\nid: ${otherId}\ntype: feature\nproduct_plan_contract: v1\nphase: plan-implementation\nphase_anchors:\n  - scenario-gate: features/approval.feature\nscope:\n  - preserve current approval\nout_of_scope:\n  - optional audit export\n---\n`,
    );
    const plan = readFileSync(project.planPath, 'utf8');
    writeFileSync(nodePath.join(otherDirectory, 'impl-plan.md'), plan);
    const originalSpec = nodePath.join(nodePath.dirname(project.planPath), 'spec.md');
    writeFileSync(nodePath.join(otherDirectory, 'spec.md'), readFileSync(originalSpec, 'utf8'));
    const reviewed = await project.run([
      'review',
      'run',
      'plan-implementation',
      `${other}/impl-plan.md`,
      '--context',
      `${other}/spec.md`,
      'features/approval.feature',
    ]);
    expect(reviewed.exitCode, reviewed.stdout).toBe(0);
    const fresh = JSON.parse(reviewed.stdout).data;
    expect(fresh.status).toBe('approved');
    expect(fresh.review_id).not.toBe(project.reviewId);
    const scopes = [
      reviewScope(nodePath.basename(other), 'impl-plan', hashArtifact(plan)),
      reviewScope(nodePath.basename(other), 'phase', 'plan-implementation'),
    ];
    appendFileSync(
      nodePath.resolve(project.ticketPath, '../../../skill-invocations.log'),
      scopes
        .map(
          scope =>
            `2026-11-21T15:00:00.000Z fixture ${formatReviewStamp(scope, undefined, fresh.reviewer_model, 'codex', 'claude', 'cross-agent', fresh.review_id)}\n`,
        )
        .join(''),
    );
    const admitted = await project.run(['ticket', 'approve-plan', otherId], 5000);
    expect(admitted.exitCode, admitted.stdout).toBe(0);
    const otherTicket = parse(
      readFileSync(nodePath.join(otherDirectory, 'ticket.md'), 'utf8').split('---', 2)[1] ?? '',
    );
    expect(otherTicket.phase).toBe('plan-execution');
    const refused = await project.run(['ticket', 'approve-plan', ticketId], 5000);
    expect(refused.exitCode, refused.stdout).toBe(2);
    expect(JSON.parse(refused.stdout).state).toBe('action_required');
    expect(originalTicket.review_dispositions).toEqual([
      expect.objectContaining({
        ticket_id: ticketId,
        disposition: 'unresolved-blocking',
        review_id: project.reviewId,
        reason,
        evidence: 'Only current approval advances.',
        finding_message: suggestion,
      }),
    ]);
    expect(readFileSync(project.ticketPath, 'utf8')).toBe(blockedTicket);
  });

  it('refuses unchanged blocking redispatch after the dispute is recorded', async () => {
    const project = await createReviewedProject();

    await recordBlocker(project);

    const ticketBefore = readFileSync(project.ticketPath, 'utf8');
    const planBefore = readFileSync(project.planPath, 'utf8');
    const duplicate = await recordBlocker(project);
    expect(duplicate.changed).toBe(false);
    expect(duplicate.effects.files).toEqual([]);
    const callsBefore = readFileSync(project.reviewerInvocations, 'utf8');
    const attempted = await project.reviewPlan();
    expect(attempted.timedOut).toBe(false);
    expect(
      readFileSync(project.reviewerInvocations, 'utf8'),
      `missing unchanged-dispute retry refusal: ${attempted.stdout}\n${attempted.stderr}`,
    ).toBe(callsBefore);
    expect(attempted.exitCode).toBe(2);
    const response = JSON.parse(attempted.stdout);
    expect(response.state).toBe('action_required');
    expect(response.data.status).toBe('blocked');
    expect(response.data.finding).toBe(suggestion);
    expect(response.data.origin_agent).toBe('claude');
    expect(response.data.action_owner).toBe('author');
    expect(response.data.author_agent).toBe('codex');
    expect(response.data.action).toBe(
      'Correct the plan or review basis before requesting a fresh review.',
    );
    expect(readFileSync(project.ticketPath, 'utf8')).toBe(ticketBefore);
    expect(readFileSync(project.planPath, 'utf8')).toBe(planBefore);
    const original = await project.run(['review', 'status', project.reviewId]);
    expect(JSON.parse(original.stdout).data.status).toBe('changes_requested');
    expect(parse(ticketBefore.split('---', 2)[1] ?? '')).not.toHaveProperty('design_approval');
  });

  it.each(['presentation-only', 'unrelated'] as const)(
    'rejects %s plan edits without correction evidence',
    async change => {
      const project = await createReviewedProject();
      await recordBlocker(project);
      const ticketBefore = readFileSync(project.ticketPath, 'utf8');
      const originalPlan = readFileSync(project.planPath, 'utf8');
      const changedPlan =
        change === 'presentation-only'
          ? originalPlan.replace('**Status:** planned', '**Status:**   planned')
          : `${originalPlan}\n## Unrelated note\n\nA separate ticket tracks website colors.\n`;
      expect(changedPlan).not.toBe(originalPlan);
      writeFileSync(project.planPath, changedPlan);
      const callsBefore = readFileSync(project.reviewerInvocations, 'utf8');
      const attempted = await project.reviewPlan();
      expect(attempted.timedOut).toBe(false);
      expect(
        readFileSync(project.reviewerInvocations, 'utf8'),
        `missing correction-evidence refusal: ${attempted.stdout}\n${attempted.stderr}`,
      ).toBe(callsBefore);
      expect(attempted.exitCode).toBe(2);
      const response = JSON.parse(attempted.stdout);
      expect(response.state).toBe('action_required');
      expect(response.data.status).toBe('blocked');
      expect(response.data.finding).toBe(suggestion);
      expect(response.data.origin_agent).toBe('claude');
      expect(response.data.action_owner).toBe('author');
      expect(response.data.author_agent).toBe('codex');
      expect(response.data.action).toBe(
        'Correct the plan or review basis before requesting a fresh review.',
      );
      expect(readFileSync(project.ticketPath, 'utf8')).toBe(ticketBefore);
      expect(readFileSync(project.planPath, 'utf8')).toBe(changedPlan);
      expect(parse(ticketBefore.split('---', 2)[1] ?? '')).not.toHaveProperty('design_approval');
    },
  );
  it('dispatches a cited decision correction for fresh evaluation without granting approval', async () => {
    const project = await createReviewedProject();
    await recordBlocker(project);
    const ticketBefore = readFileSync(project.ticketPath, 'utf8');
    const plan = readFileSync(project.planPath, 'utf8');
    const before = 'Preserve the coordinator.';
    const after =
      'Preserve the coordinator. Authenticate that approval covers the current plan bytes before advancement.';
    const record = {
      version: 1,
      review_id: project.reviewId,
      finding_fingerprint: createHash('sha256')
        .update(JSON.stringify({ severity: 'error', message: suggestion }))
        .digest('hex'),
      decision: 'Decisions',
      before,
      after,
    };
    writeFileSync(
      project.planPath,
      `${plan.replace(before, () => after)}\n## Review corrections\n\n\`\`\`json\n${JSON.stringify(record)}\n\`\`\`\n`,
    );
    const callsBefore = readFileSync(project.reviewerInvocations, 'utf8');
    const result = await project.reviewPlan();
    expect(result.timedOut).toBe(false);
    expect(readFileSync(project.reviewerInvocations, 'utf8')).toBe(`${callsBefore}review\n`);
    const data = JSON.parse(result.stdout).data;
    expect(result.exitCode, result.stdout).toBe(2);
    expect(data.status).toBe('changes_requested');
    expect(data.review_id).not.toBe(project.reviewId);
    expect(readFileSync(project.ticketPath, 'utf8')).toBe(ticketBefore);
    expect(parse(ticketBefore.split('---', 2)[1] ?? '')).not.toHaveProperty('design_approval');
  });
  it('refuses unrelated added context for a recorded blocker', async () => {
    const project = await createReviewedProject();
    await recordBlocker(project);
    const extra = nodePath.join(nodePath.dirname(project.planPath), 'unrelated.md');
    writeFileSync(extra, 'A separate ticket tracks website colors.\n');
    const callsBefore = readFileSync(project.reviewerInvocations, 'utf8');
    const result = await project.run([
      'review',
      'run',
      'plan-implementation',
      `${folder}/impl-plan.md`,
      '--context',
      `${folder}/spec.md`,
      'features/approval.feature',
      `${folder}/unrelated.md`,
    ]);
    expect(result.exitCode, result.stdout).toBe(2);
    expect(JSON.parse(result.stdout).data.status).toBe('blocked');
    expect(readFileSync(project.reviewerInvocations, 'utf8')).toBe(callsBefore);
  });

  it.each([false, 'different'] as const)(
    'refuses admission without resolution of the exact disputed finding (%s)',
    async response => {
      const { project, changedPlan } = await createCorrectedDisputedPlan(true, response);
      const reviewed = await project.reviewPlan();
      expect(reviewed.exitCode, reviewed.stdout).toBe(0);
      const fresh = JSON.parse(reviewed.stdout).data;
      expect(fresh.status).toBe('approved');
      expect(fresh.independence).toBe('cross-agent');
      expect(fresh.actual_reviewer).toBe('claude');
      expect(fresh.review_id).not.toBe(project.reviewId);
      // Reuse the existing admission fixture's stamp setup, citing only the actual
      // authenticated fresh job. The public approval gate must still validate it.
      const scopes = [
        reviewScope(nodePath.basename(folder), 'impl-plan', hashArtifact(changedPlan)),
        reviewScope(nodePath.basename(folder), 'phase', 'plan-implementation'),
      ];
      writeFileSync(
        nodePath.resolve(project.ticketPath, '../../../skill-invocations.log'),
        scopes
          .map(
            scope =>
              `2026-11-19T15:00:00.000Z fixture ${formatReviewStamp(scope, undefined, fresh.reviewer_model, 'codex', 'claude', 'cross-agent', fresh.review_id)}\n`,
          )
          .join(''),
      );
      const pendingBefore = parse(
        readFileSync(project.ticketPath, 'utf8').split('---', 2)[1] ?? '',
      );
      expect(pendingBefore.phase).toBe('plan-implementation');
      expect(pendingBefore.review_dispositions[0].disposition).toBe('unresolved-blocking');
      const admitted = await project.run(['ticket', 'approve-plan', ticketId], 5000);
      expect(admitted.timedOut).toBe(false);
      expect(
        admitted.exitCode,
        `generic fresh pass cleared an unresolved blocker: ${admitted.stdout}\n${admitted.stderr}`,
      ).toBe(2);
      expect(JSON.parse(admitted.stdout).state).toBe('action_required');
      expect(admitted.stdout).toContain(suggestion);
      const saved = parse(readFileSync(project.ticketPath, 'utf8').split('---', 2)[1] ?? '');
      expect(saved.phase).toBe('plan-implementation');
      expect(saved.review_dispositions[0].disposition).toBe('unresolved-blocking');
      expect(saved).not.toHaveProperty('design_approval');

      const invocationsBeforeRetry = readFileSync(project.reviewerInvocations, 'utf8');
      const retry = await project.reviewPlan();
      expect(readFileSync(project.reviewerInvocations, 'utf8')).toBe(invocationsBeforeRetry);
      expect(retry.exitCode, retry.stdout).toBe(2);
      expect(retry.stdout).toContain(suggestion);
    },
  );
  it.each(['codex', 'claude'] as const)(
    'admits an explicit authenticated correction judgment for %s under current policy',
    async author => {
      const { project, record, changedPlan } = await createCorrectedDisputedPlan(
        true,
        true,
        false,
        author,
      );
      const reviewed = await project.reviewPlan();
      expect(reviewed.exitCode, reviewed.stdout).toBe(0);
      const fresh = JSON.parse(reviewed.stdout).data;
      expect(fresh.independence).toBe(author === 'claude' ? 'reduced' : 'cross-agent');
      expect(fresh.reviewer_output.finding_resolutions).toEqual([
        {
          review_id: project.reviewId,
          finding_fingerprint: record.finding_fingerprint,
          judgment: 'addressed',
          reason: 'The corrected decision checks current exact-plan approval before advancement.',
        },
      ]);
      const scopes = [
        reviewScope(nodePath.basename(folder), 'impl-plan', hashArtifact(changedPlan)),
        reviewScope(nodePath.basename(folder), 'phase', 'plan-implementation'),
      ];
      writeFileSync(
        nodePath.resolve(project.ticketPath, '../../../skill-invocations.log'),
        scopes
          .map(
            scope =>
              `2026-11-19T15:00:00.000Z fixture ${formatReviewStamp(scope, undefined, fresh.reviewer_model, author, 'claude', fresh.independence, fresh.review_id)}\n`,
          )
          .join(''),
      );
      const pendingBefore = parse(
        readFileSync(project.ticketPath, 'utf8').split('---', 2)[1] ?? '',
      );
      expect(pendingBefore.phase).toBe('plan-implementation');
      expect(pendingBefore.review_dispositions[0].disposition).toBe('unresolved-blocking');
      const admitted = await project.run(['ticket', 'approve-plan', ticketId], 5000);
      expect(admitted.timedOut).toBe(false);

      expect(admitted.exitCode, admitted.stdout).toBe(0);
      expect(JSON.parse(admitted.stdout).state).toBe('changed');
      const saved = parse(readFileSync(project.ticketPath, 'utf8').split('---', 2)[1] ?? '');
      expect(saved.phase).toBe('plan-execution');
      expect(saved.review_dispositions[0].disposition).toBe('unresolved-blocking');
    },
  );
  it('keeps a corrected disputed plan unapproved without a fresh verdict', async () => {
    const { project } = await createCorrectedDisputedPlan();
    const result = await project.run(['ticket', 'approve-plan', ticketId], 5000);
    expect(result.timedOut).toBe(false);
    expect(result.exitCode, result.stdout).toBe(2);
    expect(JSON.parse(result.stdout).state).toBe('action_required');
    const saved = parse(readFileSync(project.ticketPath, 'utf8').split('---', 2)[1] ?? '');
    expect(saved.phase).toBe('plan-implementation');
    expect(saved.review_dispositions[0].disposition).toBe('unresolved-blocking');
    expect(saved).not.toHaveProperty('design_approval');
  });
});
