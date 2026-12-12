import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import path from 'node:path';

import {
  getInProgressTicketFolders,
  getTicketInfo,
} from '../../templates/hooks/lib/active-ticket.js';
import { resolveNamespaceRoot } from '../../templates/hooks/lib/namespace-root.js';
import { readSessionActiveTicket } from '../../templates/hooks/lib/quality-state.js';
import {
  parseReviewStamps,
  reviewGateAppliesToPhase,
  type ReviewStamp,
} from '../../templates/hooks/lib/review-ledger.js';
import { resolveRunIdentity, type RunIdentity } from '../../templates/hooks/lib/run-identity.js';
import {
  approvalReply,
  hasScenarioStatusCheck,
  scenarioAction,
  type ScenarioEvent,
} from '../../templates/hooks/lib/scenario-handoff.js';
import { appendWorkLogEntry } from '../../templates/hooks/lib/work-log-stamp.js';
import { writeDurableFile } from '../codex-plugin/durable-write.js';
import { collectExecutableFeatureFiles, featureSourceFileName } from '../utils/feature-source.js';
import { parseTicketMetadata } from '../utils/ticket-metadata.js';
import { reviewJobStatus, scenarioDecisionTag, scenarioReviews, withFileLock } from './job.js';
import { scenarioSource } from './planning-role-context.js';

type Action = 'inspect' | 'prepare' | 'stop' | 'reply';
interface Result {
  status:
    'ordinary' | 'review-needed' | 'ready' | 'outstanding' | 'presented' | 'unbound' | 'accepted';
  question?: string;
}
interface Revision {
  source: string;
  ids: string[];
  evidence: string;
  files: Record<string, string>;
}
interface Decision {
  ticket: string;
  owner: string;
  revision: Revision;
  stage: 'prepared' | 'presented' | 'recording' | 'accepted';
  directReply?: boolean;
  logged?: string;
  originalTicket?: string;
}
const hash = (bytes: Buffer | string) => createHash('sha256').update(bytes).digest('hex');
function readOptional(file: string) {
  return existsSync(file) ? readFileSync(file, 'utf8') : undefined;
}
function activeTicket(cwd: string, identity: RunIdentity) {
  const bound = readSessionActiveTicket(cwd, identity);
  if (bound) return bound;
  const folders = getInProgressTicketFolders(cwd);
  return folders.length === 1 && folders[0] ? getTicketInfo(cwd, folders[0]) : undefined;
}
function save(cwd: string, file: string, decision: Decision) {
  const body = JSON.stringify(decision);
  writeDurableFile(file, JSON.stringify({ body, tag: scenarioDecisionTag(cwd, body) }), {
    mode: 0o600,
  });
}
function load(cwd: string, file: string, ticket: string): Decision | undefined {
  const raw = readOptional(file);
  if (!raw) return;
  const { body, tag } = JSON.parse(raw);
  if (typeof body !== 'string' || scenarioDecisionTag(cwd, body) !== tag) return;
  const decision = JSON.parse(body) as Decision;
  return decision.ticket === ticket ? decision : undefined;
}

type Attempt = ReturnType<typeof scenarioReviews>[number];
function stamped(
  cwd: string,
  record: Attempt,
  stamp: ReviewStamp | undefined,
  targets: string[],
  author: string,
) {
  if (!stamp || stamp.skipReason || stamp.reviewId !== record.id || record.state !== 'completed')
    return false;
  const data = reviewJobStatus(cwd, record.id).data as Record<string, unknown> | undefined;
  if (data?.status !== 'approved') return false;
  const provenance = [
    data.review_kind === record.kind,
    stamp.author === author,
    data.author_agent === author,
    stamp.reviewer === data.actual_reviewer,
    stamp.model === undefined || stamp.model === data.reviewer_model,
    stamp.independence === data.independence,
    data.independence === 'cross-agent',
    typeof data.actual_reviewer === 'string',
    data.actual_reviewer !== author,
  ];
  if (provenance.includes(false)) return false;
  return (
    Array.isArray(data.review_targets) &&
    targets.every(target =>
      (data.review_targets as string[]).some(
        p => path.resolve(cwd, p) === path.resolve(cwd, target),
      ),
    )
  );
}

function scenarioStamps(cwd: string, folder: string) {
  const config = readOptional(path.join(cwd, '.safeword/config.json'));
  const generalRequired = reviewGateAppliesToPhase(config, 'define-behavior');
  const stampFile = path.join(resolveNamespaceRoot(cwd), 'skill-invocations.log');
  const stamps = parseReviewStamps(readOptional(stampFile) ?? '');
  const latest = (phase: string) => stamps.findLast(s => s.scope === `${folder}:phase@${phase}`);
  const specialistStamp = latest('scenario-gate');
  const generalStamp = generalRequired ? latest('define-behavior') : undefined;
  return { generalRequired, specialistStamp, generalStamp };
}

function reviewEvidence(cwd: string, ticket: string) {
  const dir = path.dirname(ticket);
  const folder = path.basename(dir);
  const ledger = path.join(dir, 'test-definitions.md');
  const metadata = parseTicketMetadata(readFileSync(path.join(cwd, ticket), 'utf8')).metadata;
  const feature =
    metadata.phase_anchors !== undefined ||
    collectExecutableFeatureFiles(cwd, featureSourceFileName(cwd, folder)).length > 0
      ? scenarioSource(cwd, metadata, dir)
      : ledger;
  const sources = [...new Set([feature, ledger])];
  const history = scenarioReviews(cwd, sources);
  const { generalRequired, specialistStamp, generalStamp } = scenarioStamps(cwd, folder);
  const specialist = history.findLast(job => job.kind === 'scenario-gate');
  const general = history.findLast(job => job.kind === 'quality-review');
  const evidence = hash(
    JSON.stringify([generalRequired, history.map(r => r.integrity), specialistStamp, generalStamp]),
  );
  return {
    feature,
    sources,
    specialist,
    general,
    generalRequired,
    specialistStamp,
    generalStamp,
    evidence,
  };
}

function reviewedFiles(cwd: string, ticket: string, jobs: Attempt[]) {
  const files: Record<string, string> = {};
  const canonicalRoot = realpathSync.native(cwd);
  const canonicalTicket = realpathSync.native(path.resolve(cwd, ticket));
  for (const job of jobs) {
    const dependencies = job.review_identity?.dependencies.map(source => source.path) ?? [];
    const inputs = [...job.targets, ...(job.context ?? []), ...dependencies];
    if (inputs.every(name => realpathSync.native(path.resolve(cwd, name)) !== canonicalTicket))
      throw new Error('The review packet does not identify the active ticket.');
    for (const name of inputs) {
      const absolute = realpathSync.native(path.resolve(cwd, name));
      files[path.relative(canonicalRoot, absolute)] = hash(readFileSync(absolute));
    }
  }
  return files;
}

function reviewPair(proof: ReturnType<typeof reviewEvidence>) {
  const { specialist, general, generalRequired } = proof;
  if (!specialist) return [];
  if (generalRequired) {
    if (!general) return [];
    const ordered = Date.parse(specialist.updated_at) <= Date.parse(general.started_at);
    if (!ordered) return [];
    return [specialist, general];
  }
  // An optional review that was actually opened can still raise an objection.
  if (general && general.started_at >= specialist.started_at) {
    const result = general.result?.data as { status?: string } | undefined;
    if (result?.status !== 'approved') return [];
  }
  return [specialist];
}

function currentRevision(
  cwd: string,
  ticket: string,
  author: string,
  proof: ReturnType<typeof reviewEvidence>,
): Revision | undefined {
  const { feature, general, specialist } = proof;
  const jobs = reviewPair(proof);
  if (jobs.length === 0 || !specialist) return;
  // Snapshot the exact bytes before asking the coordinator to fingerprint these inputs.
  const files = reviewedFiles(cwd, ticket, jobs);
  if (!stamped(cwd, specialist, proof.specialistStamp, [feature], author)) return;
  if (
    proof.generalRequired &&
    general &&
    !stamped(cwd, general, proof.generalStamp, proof.sources, author)
  )
    return;
  return { source: feature, ids: jobs.map(job => job.id), evidence: proof.evidence, files };
}

function matches(cwd: string, ticket: string, saved: Decision, evidence: string) {
  return (
    saved.revision.evidence === evidence &&
    Object.entries(saved.revision.files).every(
      ([name, digest]) =>
        hash(readFileSync(path.join(cwd, name))) === (name === ticket ? saved.logged : digest),
    )
  );
}

interface Handoff {
  cwd: string;
  ticket: string;
  author: string;
  owner: string;
  pendingPath: string;
  decisionPath: string;
}

function recordAcceptance(handoff: Handoff, pending: Decision): Result {
  const { cwd, ticket, decisionPath, author } = handoff;
  const { revision } = pending;
  const file = path.join(cwd, ticket);
  const original = readFileSync(file, 'utf8');
  if (hash(original) !== revision.files[ticket]) return { status: 'unbound' };
  const [specialist, general] = revision.ids;
  const reviewIds = general
    ? `Specialist ${specialist}, general ${general}.`
    : `Specialist ${specialist}.`;
  const updated = appendWorkLogEntry(
    original,
    `- Human decision: operator approved the reviewed scenarios. ${reviewIds}`,
  );
  const intent: Decision = {
    ...pending,
    stage: 'recording',
    logged: hash(updated),
    originalTicket: original,
  };
  // Commit the expected post-image first. A retry can finish either side of the rename.
  save(cwd, decisionPath, intent);
  writeDurableFile(file, updated, {
    mode: statSync(file).mode & 0o777,
    beforeRename: () => {
      const current = currentRevision(cwd, ticket, author, reviewEvidence(cwd, ticket));
      if (JSON.stringify(current) !== JSON.stringify(revision))
        throw new Error('Reviewed files changed before acceptance.');
    },
  });
  save(cwd, decisionPath, { ...intent, stage: 'accepted' });
  return { status: 'accepted' };
}

function acceptedResult(
  handoff: Handoff,
  decision: Decision,
  action: Action,
  text: string,
): Result {
  if (decision.stage === 'recording')
    save(handoff.cwd, handoff.decisionPath, { ...decision, stage: 'accepted' });
  if (action === 'stop') return { status: 'ordinary' };
  if (
    action === 'reply' &&
    approvalReply.test(text) &&
    (decision.owner !== handoff.owner || text !== reply(decision.revision))
  )
    return { status: 'unbound' };
  return { status: 'accepted' };
}

function prepare(handoff: Handoff, revision: Revision, pending?: Decision): Result {
  if (pending?.stage === 'presented' && pending.directReply !== false)
    return { status: 'outstanding' };
  save(handoff.cwd, handoff.pendingPath, {
    ticket: handoff.ticket,
    owner: handoff.owner,
    revision,
    stage: 'prepared',
  });
  return { status: 'ready', question: question(handoff.cwd, revision) };
}

function onCurrentRevision(
  handoff: Handoff,
  pending: Decision | undefined,
  revision: Revision,
  action: Action,
  text: string,
): Result {
  const same =
    pending?.owner === handoff.owner &&
    JSON.stringify(pending.revision) === JSON.stringify(revision);
  if (action === 'prepare') return prepare(handoff, revision, same ? pending : undefined);
  if (!same) return defaultResult(action, text);
  if (action === 'stop') return observePresentation(handoff, pending, text);
  if (pending.stage === 'presented' && isApproval(pending, text))
    return recordAcceptance(handoff, pending);
  return defaultResult(action, text);
}

function isReviewCheck(action: Action): action is 'inspect' | 'prepare' {
  return action === 'inspect' || action === 'prepare';
}

function defaultResult(action: Action, text: string): Result {
  if (isReviewCheck(action)) return { status: 'review-needed' };
  if (action === 'reply' && approvalReply.test(text)) return { status: 'unbound' };
  return { status: 'ordinary' };
}

function isApproval(pending: Decision, text: string) {
  return text === reply(pending.revision) || (pending.directReply === true && directApproval(text));
}

function directApproval(text: string): boolean {
  return /^(?:yes|yep|yeah|go(?: ahead)?|do it|approved?|ok(?:ay)?)[.!]*$/iu.test(text.trim());
}

function observePresentation(handoff: Handoff, pending: Decision, text: string): Result {
  if (pending.directReply === false || text.trim() !== question(handoff.cwd, pending.revision))
    return { status: 'ordinary' };
  save(handoff.cwd, handoff.pendingPath, { ...pending, stage: 'presented', directReply: true });
  return { status: 'presented' };
}

function observeTurn(
  handoff: Handoff,
  pending: Decision | undefined,
  action: Action,
  text: string,
) {
  if (isReviewCheck(action)) return true;
  // Consume the next turn before checking review currency. Restoring old files
  // later must not make a displaced question answerable again.
  if (
    pending &&
    pending.directReply !== false &&
    (pending.directReply || pending.stage === 'prepared')
  )
    save(handoff.cwd, handoff.pendingPath, { ...pending, directReply: false });
  if (action === 'stop') return pending !== undefined;
  return approvalReply.test(text) || (pending?.directReply && directApproval(text));
}

function transition(handoff: Handoff, action: Action, text: string): Result {
  const { cwd, ticket, pendingPath, decisionPath, author } = handoff;
  const pending = load(cwd, pendingPath, ticket);
  if (!observeTurn(handoff, pending, action, text)) return { status: 'ordinary' };
  const decision = load(cwd, decisionPath, ticket);
  const proof = reviewEvidence(cwd, ticket);
  if (decision?.logged && matches(cwd, ticket, decision, proof.evidence))
    return acceptedResult(handoff, decision, action, text);
  const revision = currentRevision(cwd, ticket, author, proof);
  if (!revision) return defaultResult(action, text);
  if (action === 'inspect') return { status: 'ordinary' };
  return onCurrentRevision(handoff, pending, revision, action, text);
}

function reply(revision: Revision) {
  return `Approve scenarios ${revision.ids.at(-1)}`;
}
function question(cwd: string, revision: Revision) {
  const headings = readFileSync(path.resolve(cwd, revision.source), 'utf8')
    .split('\n')
    .map(line => line.trim())
    .filter(line => /^(?:Feature|Scenario(?: Outline)?):\s+\S/u.test(line))
    .map(line => line.slice(line.indexOf(':') + 1).trim())
    .slice(0, 4);
  const subject = headings.length > 0 ? headings.join(' · ') : revision.source;
  return [
    '**CONFIDENT** — Independent review cleared the saved scenarios.',
    `**Decided:** ${subject}. The reviewed examples are in \`${revision.source}\`.`,
    '**Open:** human: approve the reviewed scenarios or request a change.',
    '**Next:** Choice: approve these reviewed scenarios for planning or request a change. Recommendation: approve if the examples cover the intended behavior. Reason: independent review cleared this revision. Impact: approval lets planning start. Reply: Yes.',
  ].join('\n\n');
}

/** Check an accepted decision for the edited ticket without creating a request. */
function acceptedScenarioDecision(cwd: string, target: string | undefined): boolean {
  if (!target) return false;
  try {
    const root = realpathSync.native(cwd);
    const ticket = path.relative(root, realpathSync.native(path.resolve(root, target)));
    const namespace = resolveNamespaceRoot(root);
    const canonicalTickets = realpathSync.native(path.join(namespace, 'tickets'));
    const ticketsRoot = path.relative(root, canonicalTickets);
    if (path.basename(ticket) !== 'ticket.md' || path.dirname(path.dirname(ticket)) !== ticketsRoot)
      return false;
    const file = path.join(root, '.safeword/state/scenario-handoff', hash(ticket), 'decision.json');
    const decision = load(root, file, ticket);
    if (!decision?.logged || !['recording', 'accepted'].includes(decision.stage)) return false;
    return matches(root, ticket, decision, reviewEvidence(root, ticket).evidence);
  } catch {
    return false;
  }
}

// Ordinary review polling must deliver its findings, including open product questions.
function isFinalStatusCheck(cwd: string, folder: string | undefined, event: ScenarioEvent) {
  if (!folder) return false;
  try {
    const { generalRequired, generalStamp, specialistStamp } = scenarioStamps(cwd, folder);
    const stamp = generalRequired ? generalStamp : specialistStamp;
    return Boolean(
      stamp?.reviewId && !stamp.skipReason && hasScenarioStatusCheck(event, stamp.reviewId),
    );
  } catch {
    // An unreadable ledger cannot identify a final probe. Keep the ordinary review hold.
    return false;
  }
}

export function nativeScenarioEvent(
  cwd: string,
  event: ScenarioEvent,
  host: 'codex' | 'claude',
): { status?: string; context?: string } {
  const action = scenarioAction(cwd, event);
  if (action === 'check')
    return { status: acceptedScenarioDecision(cwd, event.ticket_path) ? 'accepted' : 'unbound' };
  if (!action) return {};
  const identity = resolveRunIdentity(event, { runtime: host, env: {} });
  if (isReviewCheck(action)) return prepareEvent(cwd, event, identity, action);
  return eventContext(
    scenarioHandoff(
      cwd,
      identity,
      action,
      action === 'stop' ? event.last_assistant_message : event.prompt,
    ),
  );
}

function prepareEvent(
  cwd: string,
  event: ScenarioEvent,
  identity: RunIdentity,
  action: 'inspect' | 'prepare',
) {
  const ticket = activeTicket(cwd, identity);
  if (ticket?.phase !== 'scenario-gate') return {};
  const finalProbe = isFinalStatusCheck(cwd, ticket.folder, event);
  if (action === 'inspect' && !finalProbe) return {};
  const result = scenarioHandoff(cwd, identity, action);
  if (result.status === 'review-needed' && finalProbe)
    return {
      status: 'withheld',
      context:
        'Scenario approval is waiting for current, stamped independent review of the saved revision. Check the review records and reviewed files before requesting signoff. A genuine product question can go to the operator separately.',
    };
  return action === 'inspect' ? {} : eventContext(result);
}

function eventContext(result: Result) {
  const contexts = {
    ready: `Present this as your entire final message so the user's next reply answers this question. End with this exact block:\n\n${result.question ?? ''}`,
    'review-needed':
      'Scenario approval is waiting for current, stamped independent review of the saved revision. Withhold signoff in chat and question tools. Continue review or ask the specific unresolved product question.',
    accepted:
      'The operator already accepted this exact reviewed set. The native work log records the reviews current at consent. Reuse that decision without another question or log edit.',
    outstanding:
      'This session already presented the current scenario request. Wait for the operator’s decision.',
    ordinary: undefined,
    presented: undefined,
    unbound: undefined,
  };
  return { status: result.status, context: contexts[result.status] };
}

export function scenarioHandoff(
  cwd: string,
  identity: RunIdentity,
  action: Action,
  text = '',
): Result {
  const fallback = defaultResult(action, text);
  try {
    if (!identity.sessionKey) return fallback;
    const ticket = activeTicket(cwd, identity);
    if (ticket?.status !== 'in_progress' || ticket.phase !== 'scenario-gate' || !ticket.folder)
      return fallback;
    const target = path.relative(
      cwd,
      path.join(resolveNamespaceRoot(cwd), 'tickets', ticket.folder, 'ticket.md'),
    );
    const dir = path.join(cwd, '.safeword/state/scenario-handoff', hash(target));
    if (!isReviewCheck(action) && !existsSync(dir)) return fallback;
    mkdirSync(dir, { recursive: true });
    const owner = JSON.stringify([identity.runtime, identity.sessionKey]);
    const handoff = {
      cwd,
      ticket: target,
      author: identity.runtime,
      owner,
      pendingPath: path.join(dir, `${hash(owner)}.json`),
      decisionPath: path.join(dir, 'decision.json'),
    };
    return withFileLock(path.join(dir, 'handoff.lock'), () => transition(handoff, action, text));
  } catch {
    return fallback;
  }
}
