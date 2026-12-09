import { spawnSync } from 'node:child_process';
import { readFileSync, writeSync } from 'node:fs';
import path from 'node:path';

import { resolveNamespaceRoot } from '../../templates/hooks/lib/namespace-root.js';
import { parseReviewStamps } from '../../templates/hooks/lib/review-ledger.js';
import { verifiedStamps } from '../../templates/hooks/lib/verify-stamp-claims.js';
import type { CommandInvocation } from '../cli-protocol/handler.js';
import { shellQuote } from '../cli-protocol/replay-command.js';
import { createResult } from '../cli-protocol/result.js';
import {
  packagedCliPath,
  projectRuntimeEnvironment,
  runProjectRuntime,
} from '../commands/project-runtime.js';
import { resolveTicketDirectory } from '../utils/product-plan-contract.js';
import { currentAttempts, includeWithdrawnSubjects, submitCoverage } from './coverage-attempt.js';
import { boundedPortions } from './coverage-follow-up.js';
import { coverageDigest, coverageInventory } from './coverage-inventory.js';
import {
  type Attempts,
  coverageStatus,
  currentSubjectMatcher,
  type Inventory,
} from './coverage-status.js';
type Status = ReturnType<typeof coverageStatus>;
type Subject = Inventory['subjects'][number];

export function verifyCoverage(invocation: CommandInvocation, ticket: string) {
  const dir = resolveTicketDirectory(invocation.cwd, ticket);
  if (!dir) throw new Error('Missing implementation ticket');
  const folder = path.basename(dir);
  const ledger = path.join(resolveNamespaceRoot(invocation.cwd), 'skill-invocations.log');
  const scope = `${folder}:phase@implement`;
  const stamps = parseReviewStamps(readFileSync(ledger, 'utf8')).filter(
    stamp => stamp.coverageId === invocation.options.preview && stamp.coverageId !== undefined,
  );
  const verified = verifiedStamps(stamps, invocation.cwd, scope).length > 0;
  return createResult({ state: verified ? 'healthy' : 'action_required', data: { verified } });
}

async function finishStamp(inventory: Inventory, ticket: string, status: Status, report: string) {
  const route = status.routes[0];
  if (typeof route?.author !== 'string' || typeof route.reviewer !== 'string')
    throw new Error('Cannot identify the reviewers for the complete set');
  if (status.routes.some(item => item.author !== route.author || item.reviewer !== route.reviewer))
    throw new Error(
      'The contributing reviews use different routes; the stamp requires one shared author and reviewer',
    );
  const folder = inventory.ticketFolder;
  const verify = () => {
    const check = spawnSync(
      'bun',
      [
        packagedCliPath(),
        'review',
        'coverage',
        'verify',
        '--ticket',
        ticket,
        '--preview',
        status.identity,
        '--json',
      ],
      {
        cwd: inventory.cwd,
        env: projectRuntimeEnvironment(inventory.cwd),
        timeout: 15_000,
        encoding: 'utf8',
      },
    );
    return check.status === 0 && JSON.parse(check.stdout).data?.verified === true;
  };
  if (!verify()) {
    const written = await runProjectRuntime(inventory.cwd, 'write-review-stamp', [
      '--phase',
      'implement',
      '--ticket',
      folder,
      '--author-agent',
      route.author,
      '--reviewer-agent',
      route.reviewer,
      '--independence',
      'cross-agent',
      '--coverage',
    ]);
    if (!written.ok) return written;
    if (!verify()) throw new Error('The fresh implementation gate could not verify the stamp');
  }
  return createResult({ state: 'healthy', data: { ...status, report } });
}

function nextPortion(inventory: Inventory, attempts: Attempts, status: Status) {
  const eligible = new Set(
    status.held
      .filter(row => row.requests.length === 0 && !row.missingContext)
      .map(row => row.identity),
  );
  const first = status.held.find(row => eligible.has(row.identity));
  if (!first) return { context: [], portion: undefined };
  const matches = currentSubjectMatcher(inventory);
  const contexts = (subject: Subject) =>
    [
      ...new Set(
        attempts
          .filter(entry => entry.attempt.subjects.some(prior => matches(subject, prior)))
          .flatMap(entry => entry.attempt.context),
      ),
    ].toSorted((a, b) => a.localeCompare(b, 'en'));
  const firstSubject = inventory.subjects.find(subject => subject.identity === first.identity);
  if (!firstSubject) return { context: [], portion: undefined };
  const context = contexts(firstSubject);
  const grouped = inventory.subjects.filter(
    subject =>
      eligible.has(subject.identity) &&
      JSON.stringify(contexts(subject)) === JSON.stringify(context),
  );
  return {
    context,
    portion: boundedPortions(inventory.cwd, inventory.binding, grouped, context).portions[0],
  };
}

function publishProgress(text: string) {
  const bytes = Buffer.from(text);
  for (let offset = 0; offset < bytes.length;) {
    const written = writeSync(2, bytes, offset, bytes.length - offset);
    if (!written) throw new Error('Unable to display review progress');
    offset += written;
  }
}

function progressReport(inventory: Inventory, status: Status) {
  const waiting =
    status.unsupported.length === 0 &&
    status.held.length > 0 &&
    status.held.every(row => row.waiting);
  const report = [
    `${inventory.files.length - status.uncovered.length} files approved, ${status.uncovered.length} outstanding`,
    ...status.held.map(row => `${row.path}: ${row.reason}`),
    ...status.unsupported.map(row => `${row.path}: ${row.reason}`),
    ...(waiting
      ? ['No action is needed from you. Safeword is waiting for the original review.']
      : []),
  ].join('\n');
  return { waiting, report };
}

function outstandingReport(
  status: Status,
  report: string,
  reportIdentity: string,
  ticket: string,
  continueAfterDisplay = false,
) {
  return createResult({
    state: 'action_required',
    data: { ...status, report, report_identity: reportIdentity },
    nextActions: continueAfterDisplay
      ? [
          {
            command: `safeword review coverage finish --ticket ${shellQuote(ticket)} --json --preview ${reportIdentity}`,
            mutates: true,
            requiresHuman: false,
          },
        ]
      : [],
    findings: [
      {
        code: 'COVERAGE_OUTSTANDING',
        severity: 'warning',
        message: report,
        detail: continueAfterDisplay
          ? 'Show the full report in an intermediate message now. Then run the listed finish action in this turn using the same executable. The report is progress, and the action needs no user reply.'
          : 'Show the full report, including the outstanding files and their reasons.',
      },
    ],
  });
}

function nextFinishStep(
  invocation: CommandInvocation,
  inventory: Inventory,
  attempts: Attempts,
  status: Status,
  progress: { previous: string | undefined; reportIdentity: string },
) {
  if (status.identity === progress.previous || invocation.offline || status.unsupported.length > 0)
    return { kind: 'hold' } as const;
  const { portion, context } = nextPortion(inventory, attempts, status);
  if (!portion) return { kind: 'hold' } as const;
  if (invocation.json && invocation.options.preview !== progress.reportIdentity)
    return { kind: 'display' } as const;
  return { kind: 'submit', portion, context } as const;
}

export async function finishCoverage(invocation: CommandInvocation, ticket: string) {
  let previous: string | undefined;
  for (;;) {
    const current = coverageInventory(invocation.cwd, ticket);
    const attempts = currentAttempts(current.cwd, current.owner);
    const inventory = includeWithdrawnSubjects(current, attempts, []);
    const status = coverageStatus(inventory, attempts, currentSubjectMatcher(inventory));
    const { waiting, report } = progressReport(inventory, status);
    const reportIdentity = coverageDigest(JSON.stringify([status.identity, report]));
    if (!invocation.json) publishProgress(`${report}\n`);
    if (status.status === 'complete') return finishStamp(inventory, ticket, status, report);
    if (waiting) {
      const handoff = [
        '**CONFIDENT** — Checked the saved review.',
        `**Decided:** ${report}`,
        '**Open:** none.',
        '**Next:** Action: Wait. Object: The original reviewer’s result.',
      ].join('\n\n');
      return createResult({
        state: 'action_required',
        data: { ...status, report, handoff },
        findings: [{ code: 'COVERAGE_WAITING', severity: 'info', message: report }],
      });
    }
    const step = nextFinishStep(invocation, inventory, attempts, status, {
      previous,
      reportIdentity,
    });
    if (step.kind !== 'submit')
      return outstandingReport(status, report, reportIdentity, ticket, step.kind === 'display');
    const { portion, context } = step;
    if (coverageInventory(inventory.cwd, ticket).identity !== current.identity) continue;
    previous = status.identity;
    const result = await submitCoverage(inventory, portion, context);
    if ((result.data as { status?: string } | undefined)?.status !== 'approved') return result;
  }
}
