import 'tsx';

import { buildCucumberConfig } from '../../../../cucumber.mjs';

export default {
  ...buildCucumberConfig(),
  tags: '@credit-complete-reviews.SWM1.R1 or @credit-complete-reviews.SWM1.R2',
};
