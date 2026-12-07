# Keep existing Cursor CLI guards during enrollment

On 2026-11-29 the user was offered two rollout choices in the 2ENRH5 chat: keep the current guard until a replacement is confirmed, or stop a direct-load session that has no enrollment. After the recommendation to keep the current guard, the user replied “Go. Keep going on everything that doesnt need me at a computer”.

The first prototype silently skipped the existing guard when the profile setting or enrollment was absent. A private CLI run reproduced the change in an unenrolled sibling checkout sharing the enrolled profile. This made a protected write possible. Independent review rejected that cutover.

The adopted transition extends the [shared host contracts decision](../../architecture-decisions/shared-host-contracts.md). The same installed binding continues to serve. Enrollment writes no hook registration and adds no second call to the shared handler. Successful startup records an observation for one project and session. A receipt proves that observation only. Competing registrations cannot earn an exclusive-authority claim from registration or enrollment alone. This CLI slice never retires a binding. A future direct-load migration requires independently verified replacement coverage at the same boundary. The existing IDE migration remains a separate decision.

The alternative of stopping sessions on missing enrollment was rejected because it would interrupt previously allowed work. The ordinary installer continues to install project hooks. No customer CLI enrollment command is added.
