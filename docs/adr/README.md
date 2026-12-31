# Architectural decision records

Use concise records for consequential choices. Accepted records describe the current intended direction; proposed records identify unresolved decisions. A record does not establish that implementation or verification has occurred.

| ID | Decision | Status |
|---|---|---|
| [0001](0001-application-architecture.md) | Modular monolith, Next.js/TypeScript, REST and PostgreSQL | Accepted |
| [0002](0002-financial-data-model.md) | Posted financial entries, integer cents and explicit domain invariants | Accepted (see 0004) |
| [0003](0003-authentication-strategy.md) | Established identity solution; application-level resource authorization | Accepted strategy; see 0006 |
| [0004](0004-ledger-foundation.md) | Ledger persistence and corrections | Accepted |
| [0005](0005-environments.md) | Hosting, preview isolation and release authority | Accepted, verification pending |
| [0006](0006-authentication.md) | Firebase Authentication and private sessions | Accepted for personal V1 |

Future decisions: retention/backup policy, detailed CSV/import design, content publishing, API contracts and schema choices. Do not silently revise an accepted decision: add a superseding record with context, alternatives, decision and consequences.

Template:

```markdown
# ADR-NNNN: Title
- Date:
- Status: Proposed | Accepted | Superseded
## Context
## Alternatives
## Decision
## Consequences
## Follow-up / verification
```
