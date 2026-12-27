# V1 architecture

**Status:** Approved high-level direction, proposed implementation design. No application currently exists. Product behavior is governed by [PRD.md](PRD.md).

## Stack and deployment model

| Layer | Direction |
|---|---|
| App / language | Next.js, React, TypeScript |
| UI | Tailwind CSS, shadcn/ui, original component styling |
| API | Documented REST contracts, server-side validation |
| Domain logic | TypeScript modules independent of React and HTTP request handlers |
| Persistence | PostgreSQL, Prisma migrations/data access |
| Validation | Zod request/import validation; domain checks on server |
| Identity | Established authentication provider/library; exact choice open |
| Tests | Vitest, Playwright, integration tests against isolated test database |
| CI/CD | GitHub Actions, reviewable changes, isolated environments |
| Infrastructure | Managed hosting/database, preliminary $0–25 monthly target; providers open |

See [ADR index](adr/README.md). Provider-specific features, versions, costs and configurations require verification before selection.

## Logical architecture

```mermaid
flowchart TD
    CLIENT["Responsive web client"] -->|"HTTPS"| API["REST API / Next.js server"]
    API --> AUTH["Identity provider / session verification"]
    API --> BOUNDARY["Authorization + validation + service boundary"]
    BOUNDARY --> DOMAIN["Financial and education domain services"]
    DOMAIN --> DAL["Prisma / scoped data access"]
    DAL --> DB["PostgreSQL"]
    DOMAIN --> CONTENT["Curated educational content / deterministic rules"]
```

The identity provider supplies authenticated identity; server-side authorization determines access to data. Do not trust a client-supplied workspace/user ID as proof of ownership. API responses expose only necessary fields. No service, credential, or permission that can access real bank accounts belongs in V1.

## Suggested module boundaries

| Module | Responsibility | Key data contracts |
|---|---|---|
| Identity and workspace | Identity mapping, account lifecycle, export/delete orchestration | User, Workspace |
| Accounts | Account registry, opening balance, reconciliation, archival | Account, BalanceAdjustment |
| Transactions | Posted entries, refunds, linked atomic transfers, query/filter/edit | Transaction, TransferPair |
| Categories | Default/user categories and one-level groups, historical references | Category, CategoryGroup |
| Imports | CSV mapping, normalization, validation, duplicate review/confirm | ImportBatch, ImportRow |
| Budgets | Calendar period, expected income, limits, consumption | Budget, BudgetItem |
| Goals | Targets, linked account, allocations, warnings | Goal, GoalContribution |
| Recurrence | Schedule, pending occurrence, confirmation/idempotence | Schedule, Occurrence |
| Reports | Derived financial metrics, date-granular history and breakdowns | Report read models |
| Education and notices | Reviewed content, rules, priority, dismissals, searchable library | Article, TipRule, UserTipState |
| Shared infrastructure | Auth guard, money/date abstractions, error handling, observability | Scoped repositories, configuration |

Module names are suggestions; a normalized physical schema and precise fields are deferred. Prefer domain APIs and shared money/date semantics instead of duplicated calculations in UI or reports. Avoid creating microservices, an event bus, or a separate data warehouse merely to split responsibilities.

### API design conventions (proposed)

- Versioned REST namespace (e.g. /api/v1); define request/response and errors in an API specification before endpoint implementation.
- Server obtains owner identity from validated session; verifies authorization at resource and nested relationship level.
- Validate types, enums, monetary bounds, local dates, normalized inputs, ownership relationships and financial invariants. Reject malformed operations without partial writes.
- Use paginated and filtered server-side transaction queries for the 10,000-transaction target; plan indexes on user/account/date/category as justified by queries.
- Treat transfer create/update/delete and recurring confirmation as atomic database operations. Explicitly design idempotency for imports and confirmation, and concurrency handling for edits.
- Record trace/correlation IDs without exposing sensitive request content. Error messages should explain recoverable client errors without revealing secrets or internal stack traces.
- API and UI must share the glossary definitions, not calculate independent versions of financial metrics.

### Data model approach

Store USD amounts in integer cents with explicit safe bounds/overflow checks; define signed values or debit/credit representation consistently in the technical schema. Account identity and owner relationship are mandatory. Derive balances from an opening amount and effective posted entries; use adjustments for reconciliation and manual values. Do not represent expected recurring items or goal allocations as posted transactions.

Historical report accuracy may require explicit dates/balance snapshots or recomputation. Choose after correctness fixtures and performance profiling. If cached or precomputed balances are introduced, document invalidation, reconstruction and concurrency safeguards. Financial history is not deleted by account archiving.

## Development and testing

- Local: synthetic seed data, isolated DB, no production secrets.
- Preview/staging: representative fake records, integration and performance tests, separate identity/database credentials. Do not copy real records to nonproduction.
- Production: restricted access, HTTPS, managed secrets and monitored deployments; backups and deletion policy documented and exercised.
- CI: lockfile-based dependency installation, format/lint/typecheck, Vitest financial/unit and integration suites, Playwright core flows/accessibility checks, dependency/secret scanning, build, deployment gates.
- Security: applied authorization checks on every protected request and user-owned record, least privilege and additional database-layer protections where appropriate and verified. See [security requirements](security/security-requirements.md) and [verification checklist](security/verification-checklist.md).

### Performance verification plan

Measure dashboard usable time ≤ 2.5 s and normal API p95 ≤ 500 ms under agreed test conditions. Define workload, concurrency, network/device and representative dataset before benchmarking. Test 10,000 transactions per user; verify filters/pagination and large import progress. Separate bulk-operation targets from ordinary API latency. Profile and optimize evidence-based bottlenecks rather than prematurely caching financial data.

## Pending technical decisions

1. Authentication provider/library and MFA/recovery/session options (ADR-0003).
2. [Vercel and Neon verification](adr/0005-environments.md), encryption/backup options, environment isolation, cost/quotas and monitoring.
3. Schema, API contracts, signed amount/date semantics, refund link and historical account behavior.
4. Import format/limits, sign mapping, duplicate matching, retention, idempotent retries, transfer pairing.
5. Background work approach for large imports/export and deletion; avoid unnecessary queues unless needed.
6. Exact backup/restore, deletion/expiry windows, incident handling and least privilege.
7. Content maintenance workflow, telemetry scope, performance and usability test setup.

Provider choices and unresolved details require follow-up ADRs or technical specs before implementation. The PRD remains authoritative; do not independently redefine product scope.
