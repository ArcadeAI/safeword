import { createHash, randomUUID } from 'node:crypto';
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';

import {
  approvalMarker as markerName,
  approvalRollout,
  compatibilityHistory,
  type LegacyApprovalCandidate,
} from '../../templates/hooks/lib/approval-compatibility.js';
import { type CliResult, createResult, invalidOperand } from '../cli-protocol/result.js';
import { withApprovalTransition } from '../review/approval-ledger.js';
import { inspectLegacyApproval } from '../review/legacy-approval-inventory.js';
import { resolveNamespaceRoot, resolveTicketsDirectory } from '../utils/configured-paths.js';
import { readFrontmatterScalar } from '../utils/frontmatter.js';
import { resolveTicketDirectory } from '../utils/product-plan-contract.js';

const command = 'project activate-approval-compatibility';

function pathsInsideProject(root: string, target: string): void {
  const relative = path.relative(root, target);
  if (relative.startsWith('..') || path.isAbsolute(relative))
    throw new Error('Approval evidence is outside the project.');
  let current = root;
  for (const component of relative.split(path.sep)) {
    current = path.join(current, component);
    if (lstatSync(current, { throwIfNoEntry: false })?.isSymbolicLink())
      throw new Error('Approval evidence has a symbolic link.');
  }
}

function capture(root: string, tickets: string, ledger: string, retired: ReadonlySet<string>) {
  const entries: LegacyApprovalCandidate[] = [];
  const revision = createHash('sha256');
  const ids = new Set<string>();
  const directories = readdirSync(tickets, { withFileTypes: true }).toSorted((a, b) =>
    a.name.localeCompare(b.name, 'en'),
  );
  for (const directory of directories) {
    if (!directory.isDirectory()) continue;
    const id = directory.name.split('-', 1)[0];
    if (!id) continue;
    if (ids.has(id))
      throw new Error('Ticket identity is ambiguous. Reconcile the duplicate before retrying.');
    ids.add(id);
    for (const name of ['ticket.md', 'impl-plan.md']) {
      const file = path.join(tickets, directory.name, name);
      pathsInsideProject(root, file);
      const hash = existsSync(file)
        ? createHash('sha256').update(readFileSync(file)).digest('hex')
        : 'missing';
      revision.update(JSON.stringify([directory.name, name, hash]));
    }
    const entry = inspectLegacyApproval(root, id, ledger);
    if (entry && !retired.has(entry.approvalId)) entries.push(entry);
  }
  return { entries, revision: revision.digest('hex') };
}

function markRollout(marker: string, rollout: string, previous: string | undefined): void {
  const content = `${JSON.stringify({ schema_version: 1, rollout })}\n`;
  if (existsSync(marker)) {
    const existing = JSON.parse(readFileSync(marker, 'utf8'));
    if (existing?.schema_version !== 1 || typeof existing.rollout !== 'string')
      throw new Error(
        'Recover the project activation marker from the recorded rollout before retrying.',
      );
    if (existing.rollout === rollout) return;
    if (existing.rollout !== previous)
      throw new Error(
        'The marker does not match the last inventoried rollout. Recover its evidence before retrying.',
      );
    const temporary = `${marker}.${randomUUID()}.tmp`;
    try {
      writeFileSync(temporary, content, { flag: 'wx', mode: 0o600, flush: true });
      renameSync(temporary, marker);
    } finally {
      rmSync(temporary, { force: true });
    }
    return;
  }
  mkdirSync(path.dirname(marker), { recursive: true });
  writeFileSync(marker, content, { flag: 'wx', mode: 0o600, flush: true });
}

export function activateApprovalCompatibility(cwd: string, rollout = approvalRollout): CliResult {
  try {
    const root = realpathSync(cwd);
    const tickets = resolveTicketsDirectory(root);
    const ledgerPath = path.join(resolveNamespaceRoot(root), 'skill-invocations.log');
    const marker = path.join(root, markerName);
    for (const target of [
      tickets,
      ledgerPath,
      `${ledgerPath}.approval-lock`,
      `${ledgerPath}.approval-fence`,
      marker,
    ])
      pathsInsideProject(root, target);
    return withApprovalTransition(ledgerPath, (ledger, append, assertOwned) => {
      const history = compatibilityHistory(ledger);
      const existing = history.find(
        event => event.kind === 'approval-inventory:v1' && event.rollout === rollout,
      );
      const markerExisted = existsSync(marker);
      const latestInventory = history.findLast(event => event.kind === 'approval-inventory:v1');
      if (existing && existing !== latestInventory)
        throw new Error('This version predates the most recent compatibility rollout.');
      markRollout(marker, rollout, latestInventory?.rollout);
      if (existing?.kind === 'approval-inventory:v1')
        return activationResult(rollout, existing.entries, markerExisted ? [] : [markerName]);
      const retired = new Set(
        history.flatMap(event =>
          event.kind === 'approval-retirement:v1' ? [event.approvalId] : [],
        ),
      );
      const snapshot = capture(root, tickets, ledger, retired);
      const recheck = capture(root, tickets, ledger, retired);
      if (JSON.stringify(snapshot) !== JSON.stringify(recheck))
        throw new Error('Ticket evidence changed. Activation requires a fresh capture.');
      assertOwned();
      append({ kind: 'approval-inventory:v1', rollout, entries: snapshot.entries });
      return activationResult(rollout, snapshot.entries, [
        ...(markerExisted ? [] : [markerName]),
        path.relative(root, ledgerPath),
      ]);
    });
  } catch (error) {
    return createResult({
      state: 'action_required',
      findings: [
        {
          code: 'APPROVAL_ACTIVATION_PENDING',
          severity: 'warning',
          message: error instanceof Error ? error.message : 'Approval activation is pending.',
        },
      ],
      recovery: [
        {
          description: 'Recheck the project and retry activation.',
          command: `safeword ${command}`,
          requiresHuman: false,
        },
      ],
      data: { command, status: 'pending', grants_authority: false },
    });
  }
}

function activationResult(
  rollout: string,
  entries: readonly LegacyApprovalCandidate[],
  files: readonly string[],
): CliResult {
  return createResult({
    state: files.length > 0 ? 'changed' : 'healthy',
    changed: files.length > 0,
    effects: { files: files.map(target => ({ kind: 'update', target })) },
    data: {
      command,
      status: 'inventoried',
      rollout,
      tickets: entries.map(entry => entry.ticket),
      grants_authority: false,
    },
  });
}

const returnCommand = 'ticket return-to-planning';
const planningPhases = new Set(['scenario-gate', 'plan-implementation', 'plan-execution']);

function replacePhase(
  ticketPath: string,
  original: string,
  destination: string,
  assertOwned: () => void,
) {
  const replacement = original.replace(
    /^(---\r?\n[\s\S]*?^phase:)[^\r\n]+/mu,
    (_, prefix: string) => `${prefix} ${destination}`,
  );
  if (readFrontmatterScalar(replacement, 'phase') !== destination)
    throw new Error('Cannot reconstruct the ticket phase.');
  const temporary = `${ticketPath}.${randomUUID()}.tmp`;
  try {
    writeFileSync(temporary, replacement, {
      flag: 'wx',
      mode: statSync(ticketPath).mode & 0o777,
      flush: true,
    });
    assertOwned();
    if (readFileSync(ticketPath, 'utf8') !== original)
      throw new Error('Ticket changed before the phase update.');
    renameSync(temporary, ticketPath);
  } finally {
    rmSync(temporary, { force: true });
  }
}

function returnTicket(root: string, ticket: string) {
  const directory = resolveTicketDirectory(root, ticket);
  if (!directory) throw new Error('Ticket does not resolve.');
  const ticketPath = path.join(directory, 'ticket.md');
  pathsInsideProject(root, ticketPath);
  const original = readFileSync(ticketPath, 'utf8');
  if (
    readFrontmatterScalar(original, 'id') !== ticket ||
    readFrontmatterScalar(original, 'type') !== 'feature'
  )
    throw new Error('A feature ticket with a matching identity is required.');
  const phase = readFrontmatterScalar(original, 'phase');
  if (!['in_progress', 'blocked'].includes(readFrontmatterScalar(original, 'status') ?? ''))
    throw new Error('Return requires an open feature.');
  return { ticketPath, original, phase };
}

export function returnToPlanning(cwd: string, ticket: string, requested: string): CliResult {
  if (!/^[a-zA-Z0-9]+$/u.test(ticket)) return invalidOperand(returnCommand, 'Supply a ticket ID.');
  if (!planningPhases.has(requested))
    return invalidOperand(
      returnCommand,
      'Choose scenario-gate, plan-implementation or plan-execution.',
    );
  let retired = false;
  try {
    const root = realpathSync(cwd);
    const ledgerPath = path.join(resolveNamespaceRoot(root), 'skill-invocations.log');
    pathsInsideProject(root, ledgerPath);
    for (const suffix of ['.approval-lock', '.approval-fence'])
      pathsInsideProject(root, ledgerPath + suffix);
    // eslint-disable-next-line complexity -- The locked transition distinguishes pending activation, first retirement and recovery.
    return withApprovalTransition(ledgerPath, (ledger, append, assertOwned) => {
      const { ticketPath, original, phase } = returnTicket(root, ticket);
      const history = compatibilityHistory(ledger);
      const inventory = history.findLast(event => event.kind === 'approval-inventory:v1');
      const marker = path.join(root, markerName);
      pathsInsideProject(root, marker);
      if (existsSync(marker) && !inventory)
        throw new Error('Retry activation before returning this ticket.');
      const entry =
        inventory?.kind === 'approval-inventory:v1'
          ? inventory.entries.find(row => row.ticket === ticket)
          : undefined;
      const previous = history.findLast(
        event => event.kind === 'approval-retirement:v1' && event.approvalId === entry?.approvalId,
      );
      const destination = requested === 'plan-execution' ? 'plan-implementation' : requested;
      if (previous?.kind === 'approval-retirement:v1' && previous.destination !== destination)
        throw new Error(`Retry the recorded planning destination ${previous.destination}.`);
      if (phase === destination && previous?.kind === 'approval-retirement:v1')
        return createResult({
          state: 'healthy',
          data: { command: returnCommand, status: 'returned', destination },
        });
      if (phase !== 'implement' && phase !== 'verify')
        throw new Error('Return requires an implementing or verifying feature.');
      if (entry && !previous)
        append({
          kind: 'approval-retirement:v1',
          ticket,
          approvalId: entry.approvalId,
          rollout: inventory?.rollout ?? approvalRollout,
          destination,
        });
      retired = !!entry;
      replacePhase(ticketPath, original, destination, assertOwned);
      return createResult({
        state: 'changed',
        changed: true,
        effects: {
          files: [
            ...(entry && !previous
              ? [{ kind: 'update', target: path.relative(root, ledgerPath) }]
              : []),
            { kind: 'update', target: path.relative(root, ticketPath) },
          ],
        },
        data: { command: returnCommand, status: 'returned', destination, grants_authority: false },
      });
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'Approval transition unavailable.';
    return createResult({
      state: 'action_required',
      findings: [
        {
          code: 'APPROVAL_RETURN_PENDING',
          severity: 'warning',
          message: retired
            ? `Retirement recorded. Ticket phase update outstanding. ${reason}`
            : reason,
        },
      ],
      recovery: [
        {
          description: 'Retry the recorded return.',
          command: `safeword ${returnCommand} ${ticket} --phase ${requested}`,
          requiresHuman: false,
        },
      ],
      data: { command: returnCommand, status: 'pending', retirement_recorded: retired },
    });
  }
}
