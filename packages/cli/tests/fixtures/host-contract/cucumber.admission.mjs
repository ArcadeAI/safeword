import path from 'node:path';

import { hostContractFeature } from './native-contract-cases.js';

export default {
  paths: [hostContractFeature],
  tags: '@headless-admission',
  import: [
    path.resolve(import.meta.dirname, '../../../../../steps/consistent-host-lifecycle.steps.ts'),
    path.resolve(import.meta.dirname, '../../../../../steps/consistent-host-status.steps.ts'),
    path.resolve(import.meta.dirname, '../../../../../steps/consistent-host-admission.steps.ts'),
  ],
};
