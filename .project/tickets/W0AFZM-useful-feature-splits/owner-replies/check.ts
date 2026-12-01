// Prepare packets locally. This check never starts a reviewer or invokes a model.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

import { prepareReviewPacket } from '../../../../packages/cli/src/review/packet.js';
import { findFeatureSourcePath } from '../../../../packages/cli/src/utils/feature-source.js';
import { parseTicketMetadata } from '../../../../packages/cli/src/utils/ticket-metadata.js';

const work = process.argv[2];
if (!work) throw new Error('Pass the garden workspace path.');
const ticketRoot = join(work, '.project/tickets');
const tickets = readdirSync(ticketRoot)
  .filter(name => existsSync(join(ticketRoot, name, 'ticket.md')))
  .toSorted();
const text = (path: string) => readFileSync(join(work, path), 'utf8');
const rows = tickets.map(folder => {
  const dir = '.project/tickets/' + folder;
  const ticket = dir + '/ticket.md';
  const metadata = parseTicketMetadata(text(ticket)).metadata;
  const parent = tickets.find(name => name.split('-')[0] === metadata.parent);
  const source = findFeatureSourcePath(work, folder);
  const feature = source && relative(work, source);
  const ledger = dir + '/test-definitions.md';
  const entries = (doc: string, re: RegExp) => [...doc.matchAll(re)].map(m => m[1].trim());
  const scenarios = feature ? entries(text(feature), /^\s*Scenario(?: Outline)?: (.+)$/gm) : [];
  const ledgerText = existsSync(join(work, ledger)) ? text(ledger) : '';
  let packet;
  if (metadata.type === 'feature' && feature) {
    const spec = dir + '/spec.md';
    const context = [
      spec,
      ticket,
      ...(parent ? ['.project/tickets/' + parent + '/spec.md'] : []),
      dir + '/dimensions.md',
      '.project/principles.md',
      '.project/personas.md',
      '.project/surfaces.md',
    ].filter(path => existsSync(join(work, path)));
    try {
      const prepared = prepareReviewPacket(work, 'scenario-gate', [feature], context);
      try {
        packet = {
          ok: true,
          files: prepared.packet.logical_files.map(file => file.path),
          context: prepared.packet.context_files?.map(file => file.path),
        };
      } finally {
        prepared.cleanup();
      }
    } catch (error) {
      packet = { ok: false, error: String(error) };
    }
  }
  return {
    folder,
    id: metadata.id,
    type: metadata.type,
    phase: metadata.phase,
    parent: metadata.parent,
    children: metadata.children,
    feature,
    scenarios,
    ledgerHeadings: entries(ledgerText, /^### Scenario: (.+)$/gm),
    ledgerSources: entries(ledgerText, /Feature source:\s*`([^`]+)`/g),
    packet,
  };
});
console.log(JSON.stringify(rows, null, 2));
