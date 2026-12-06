import { appendFileSync, realpathSync } from 'node:fs';
import path from 'node:path';

const program = process.argv[1];
if (program && path.basename(program) === 'before-shell-execution.ts') {
  appendFileSync(
    path.join(process.cwd(), '.host-contract/decisions'),
    `${realpathSync(program)}\n`,
  );
}
