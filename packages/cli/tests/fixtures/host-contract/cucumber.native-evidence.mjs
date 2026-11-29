import path from 'node:path';

import { hostContractFeature } from './native-contract-cases.js';

export default {
  paths: [hostContractFeature],
  tags: '@headless-native-evidence',
  import: [
    path.resolve(
      import.meta.dirname,
      '../../../../../steps/consistent-host-trust-recovery.steps.ts',
    ),
    path.resolve(import.meta.dirname, '../../../../../steps/consistent-host-workflow.steps.ts'),
    path.resolve(import.meta.dirname, '../../../../../steps/consistent-host-status.steps.ts'),
    path.resolve(
      import.meta.dirname,
      '../../../../../steps/consistent-host-native-evidence.steps.ts',
    ),
  ],
};
