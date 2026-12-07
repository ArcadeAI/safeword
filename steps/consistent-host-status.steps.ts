import { When } from '@cucumber/cucumber';

When(
  'the builder requests Safeword status',
  { timeout: 60_000 },
  function (this: { requestStatus(): void | Promise<void> }) {
    return this.requestStatus();
  },
);
