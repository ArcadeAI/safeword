import { AsyncLocalStorage } from 'node:async_hooks';

interface ReviewScope {
  beforeSubmission?: (reviewer: string) => void;
  excludedTargets?: readonly string[];
}

const reviewScope = new AsyncLocalStorage<ReviewScope>();

export function withReviewScope<T>(
  run: () => Promise<T>,
  beforeSubmission?: (reviewer: string) => void,
): Promise<{ result: T; scope: ReviewScope }> {
  const scope: ReviewScope = { beforeSubmission };
  return reviewScope.run(scope, async () => ({ result: await run(), scope }));
}

export function recordFinalizedScope(excludedTargets: readonly string[]): void {
  const scope = reviewScope.getStore();
  if (scope !== undefined) scope.excludedTargets = [...excludedTargets];
}

export function beforeReviewerSubmission(reviewer: string): void {
  reviewScope.getStore()?.beforeSubmission?.(reviewer);
}
