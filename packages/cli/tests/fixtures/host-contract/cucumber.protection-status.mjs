import path from 'node:path';

import { hostContractFeature } from './native-contract-cases.js';

export default {
  paths: [hostContractFeature],
  tags: '@headless-protection-status',
  import: [
    path.resolve(import.meta.dirname, '../../../../../steps/consistent-host-status.steps.ts'),
    path.resolve(
      import.meta.dirname,
      '../../../../../steps/consistent-host-protection-status.steps.ts',
    ),
  ],
};
