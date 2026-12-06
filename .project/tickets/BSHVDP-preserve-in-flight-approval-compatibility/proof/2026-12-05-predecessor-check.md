# G1C9PP predecessor on #9101

The immutable candidate is `0d41cedf98a8ef4de32f3dd16cebe612e590ec25`,
based on #9101 at `57549891fcc2d0a40f4fc4fc2c58a2c4f28bbd04`.
It carries the original `648bf222d` regression, the G1C9PP repair and the
November 22 public Execution and Delivery Checklist cases. The three-way port
retains the disputed-finding admission check before returning approval.

The changed-requirements case failed on #9101 alone and passed on the
candidate. A fresh passing review of unchanged plan bytes after a change to
accepted requirements still requires renewed human approval. The public
withdrawal-and-renewal test passed at both readers.

The six-suite joint run passed 121 of 125 tests. The adjacent execution
prerequisite and approval-ledger suites passed all 30 tests. Typecheck and the
five generated-surface checks passed.

Three checklist failures repeated in a focused serial run. The installed
boundary records a digest-only approval for an implementing feature. The two
service cases also write digest-only approvals. None supplies an activation
inventory. Retain the installed boundary as the in-flight regression and test
omitted inventory separately. The second service case also requires an
unrelated human dependency to stay pending after design approval.

Concurrent identical approval failed once in the joint run and passed in the
serial rerun. Repeating the unchanged simultaneous public CLI calls in separate
disposable projects reproduced seven refusals in twelve runs. A diagnostic
copy of the CLI observed two refusals in twelve runs, both in the ledger lock's
basis validation. The second writer reported that it could no longer find a
current authenticated implementation review after receiving the same approval
answer. Preserve the in-lock changed-requirements check when repairing the
interleaving. A single passing retry does not establish convergence.
