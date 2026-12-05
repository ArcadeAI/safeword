// Rebuild intake's semantic projection, including only the persona and surface
// definitions used by this plan. Ticket workflow metadata can move after review.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { isDeepStrictEqual } from 'node:util';

import { prepareReviewPacket } from '../../../packages/cli/src/review/packet.ts';
import { createPlanningReviewIdentity } from '../../../packages/cli/src/review/planning-context-identity.ts';

const [seed, receipt] = process.argv.slice(2);
const record = JSON.parse(readFileSync(resolve(seed, receipt), 'utf8'));
const prepared = prepareReviewPacket(seed, 'quality-review', record.targets, [], {
  planningContractUse: 'currency',
});
try {
  const identity = createPlanningReviewIdentity(prepared.packet);
  if (
    !identity ||
    !isDeepStrictEqual(identity.dependencies, record.review_identity.dependencies) ||
    !isDeepStrictEqual(identity.targets, record.review_identity.targets) ||
    !isDeepStrictEqual(identity.absences, record.review_identity.absences)
  ) {
    throw new Error('Frozen project context differs from the independently approved intake inputs');
  }
} finally {
  prepared.cleanup();
}
