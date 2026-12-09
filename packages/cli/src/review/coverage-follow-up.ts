import type { DeletedContext } from './coverage-deleted-context.js';
import {
  coverageDigest,
  type CoveragePortion,
  type CoverageSubject,
  currentFile,
} from './coverage-inventory.js';
import { MAX_FILE_BYTES, MAX_FILE_COUNT, MAX_PACKET_BYTES } from './packet.js';

export interface PriorReview {
  deletedContext?: DeletedContext[];
  id: string;
  findings: readonly string[];
}

function deletedCount(prior?: PriorReview) {
  return prior?.deletedContext?.length ?? 0;
}

export function coverageProjection(binding: string, subject: CoverageSubject, prior?: PriorReview) {
  const content = JSON.stringify({ change: JSON.parse(subject.content), follow_up: prior });
  const path = `.safeword/state/reviews/coverage/${binding}/${coverageDigest(content)}.json`;
  return { path, content };
}

/** Measure the same serialized projections that dispatch will submit. The UUID has fixed width. */
export function boundedPortions(
  cwd: string,
  binding: string,
  subjects: readonly CoverageSubject[],
  context: string[],
  prior?: PriorReview,
) {
  const contextFiles = context.map(file => currentFile(cwd, file));
  const contextCount = contextFiles.length + deletedCount(prior);
  const envelope = {
    schema_version: 1,
    dispatch_id: '00000000-0000-0000-0000-000000000000',
    kind: 'quality-review',
    logical_files: [],
    ...(contextFiles.length > 0 && { context_files: contextFiles }),
  };
  const overhead = Buffer.byteLength(JSON.stringify(envelope));
  const portions: CoveragePortion[] = [];
  const unsupported: { path: string; reason: string }[] = [];
  let group: CoverageSubject[] = [];
  let bytes = overhead;
  function flush() {
    if (group.length === 0) return;
    const selector = coverageDigest(
      JSON.stringify([prior?.id, ...group.map(subject => subject.identity)]),
    );
    portions.push({ selector, subjects: group });
    group = [];
    bytes = overhead;
  }
  for (const subject of subjects) {
    const projection = coverageProjection(binding, subject, prior);
    const size = Buffer.byteLength(JSON.stringify(projection));
    if (
      contextCount >= MAX_FILE_COUNT ||
      Buffer.byteLength(projection.content) > MAX_FILE_BYTES ||
      overhead + size > MAX_PACKET_BYTES
    ) {
      unsupported.push({
        path: subject.path,
        reason: 'The change and its required context or findings cannot fit in one bounded review',
      });
      continue;
    }
    if (group.length + contextCount >= MAX_FILE_COUNT || bytes + size + 1 > MAX_PACKET_BYTES)
      flush();
    bytes += size + Number(group.length > 0);
    group.push(subject);
  }
  flush();
  return { portions, unsupported };
}
