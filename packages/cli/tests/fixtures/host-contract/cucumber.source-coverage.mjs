import path from 'node:path';

import { hostContractFeature } from './native-contract-cases.js';

export default {
  paths: [hostContractFeature],
  name: ['^A newly shipped component cannot disappear from coverage$'],
  import: [
    path.resolve(
      import.meta.dirname,
      '../../../../../steps/consistent-host-source-coverage.steps.ts',
    ),
  ],
};
