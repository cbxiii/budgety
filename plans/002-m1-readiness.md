# Plan 002 — Verify hosted isolation, database upgrades and release controls

## Implementation status

V1 development uses local PostgreSQL and required PR checks. See [ADR 0005](../docs/adr/0005-environments.md) and the [release runbook](../docs/releases.md). The owner merges routine changes. Sensitive SQL pauses for owner review.

| Deliverable | Evidence and remaining work |
| --- | --- |
| Fresh install, upgrade and comparison | PostgreSQL 17 local checks passed including manual drift and altered ledger fixtures. Run the populated upgrade in Actions. |
| GitHub authority | Main protection, four environments and owner review for sensitive changes configured. Exercise a red/green PR and agent denial. |
| Hosted isolation | Both Neon projects are provisioned. At the end of V1, verify the protected main preview using the [launch checklist](../docs/setup-resume.md). |
| Recovery and production | Rehearse fictional restore and record results. Defer production deployment and rollback verification until after V1. Keep registration closed. |

Close issue #1 only after the hosted checklist passes. Keep authentication and user admission separately gated.
