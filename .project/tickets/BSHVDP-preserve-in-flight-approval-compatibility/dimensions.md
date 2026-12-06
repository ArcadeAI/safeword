# Approval compatibility dimensions

| Dimension | Cases |
| --- | --- |
| Rollout eligibility | Accepted implementation in inventory, identical approval outside inventory, mismatched accepted plan |
| Return | Uninterrupted, Implementation Planning, Execution Planning request, Scenario Review |
| Recovery | Retirement write fails, phase write fails after retirement, stale ticket save, activation retry |
| Approval reader | Execution prerequisite, Delivery Checklist |
| Entry path | CLI return, refused direct return or opaque save with unchanged ticket and approval plus CLI recovery action |

The load-bearing example is an inventoried ticket that returns to planning with unchanged plan bytes. Interrupt after retirement, restore the pre-return ticket contents, and check both approval readers. The uninterrupted control must remain eligible and the otherwise identical non-inventoried control must remain pending.

The accepted boundary and retained review evidence are in the [YCFFNC compatibility draft](../YCFFNC-migrate-planning-guidance-without-disrupting-features/approval-compatibility-draft.md). The failed checklist run and its independent RED review remain historical evidence. They do not establish this ticket's RED.
