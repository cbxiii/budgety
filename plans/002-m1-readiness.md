# Plan 002 — Verify hosted isolation, database upgrades and release controls

## Implementation status

The final automatic release policy supersedes the earlier per-deployment approval proposal. See [ADR 0005](../docs/adr/0005-environments.md) and the [release runbook](../docs/releases.md). The owner merges routine changes. Production deployment follows passing main CI automatically. Sensitive SQL pauses for owner review.

| Deliverable | Evidence and remaining work |
| --- | --- |
| Fresh install, upgrade and comparison | PostgreSQL 17 local checks passed including manual drift and altered ledger fixtures. Run the populated upgrade in Actions. |
| GitHub authority | Main protection, four environments and owner review for sensitive changes configured. Exercise a red/green PR and agent denial. |
| Hosted isolation | Workflows prepared. Provision Vercel and Neon, verify private access, billing, role separation, PR branches and cleanup. |
| Recovery and production | Rehearse fictional restore, record results and verify the empty production deployment and rollback. Keep registration closed. |

Close issue #1 only after the hosted checklist passes. Keep authentication and user admission separately gated.
