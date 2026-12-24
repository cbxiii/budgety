# Initial threat model

**Status:** Draft engineering threat model based on approved V1 scope, not a penetration test. Revisit after choosing providers, schema, API and deployment configuration, and whenever architecture changes.

## Assets and actors

Protect financial records (amounts, transactions, balances, categories, budgets, goals and merchant descriptions), identity and session data, secrets/keys, integrity of financial calculations, exports, backups and availability. Relevant actors include unauthenticated visitors, authenticated users (including users trying to access other accounts), demo visitors, operators/developers, compromised sessions/dependencies and external service providers.

## Data flow and trust boundaries

```mermaid
flowchart TD
    USER["User browser / CSV upload"] -->|"Untrusted inputs over HTTPS"| API["Web server / validated request boundary"]
    DEMO["Anonymous demo visitor"] -->|"Fictional workspace only"| API
    API <-->|"Established identity protocol"| IDP["Identity service"]
    API -->|"Owner-scoped domain operations"| DB["Financial database"]
    API -->|"Minimal event metadata"| LOG["Restricted logging and monitoring"]
    DB -->|"Restricted backup/restore"| BACKUP["Encrypted backups"]
    API -->|"Authorized export"| USER
    CI["CI/CD / operator"] -->|"Restricted deployment access"| API
```

Trust boundaries: browser/API, API/identity, API/database, temporary import/export processing, logs/monitoring and backup systems, environment/CI access, demo vs real data. Browser input and imported descriptions are untrusted. Authenticated does not mean authorized for another workspace.

## Threat register

Initial qualitative priorities (critical/high/medium) reflect confidentiality, financial integrity and availability considerations. Refine likelihood, impact, ownership and residual risk after design; all rows are unverified.

| ID | Scenario | Initial priority | Controls / verification |
|---|---|---|---|
| TM-01 | An authenticated user accesses another user's transaction, goal, account, export, or nested resource by identifier. | Critical | Deny-by-default ownership at every operation; scope relationships/queries; two-user negative tests (SEC-03/04/14). |
| TM-02 | Account takeover through credential guessing, session theft, faulty recovery or leaked tokens. | High | Established auth, MFA, rate limits, secure session and recovery, no credentials in logs (SEC-01/02/09/11). |
| TM-03 | Attacker injects SQL, script content or malformed fields through manual input/CSV. | High | Server validation, safe data access, output encoding, CSV limits and formula-safe export (SEC-06/07). |
| TM-04 | Duplicate imports or concurrent confirmation corrupt financial totals or transfer pairs. | High | Preview and deduplication, atomic writes, idempotency and financial invariant tests (SEC-07/08). |
| TM-05 | Misconfigured storage, backups or environment exposes real financial records. | Critical | Restricted roles, encryption, secrets management, isolated environments and recovery tests (SEC-04/05/12/15). |
| TM-06 | Logs, analytics, errors or traces disclose amounts, descriptions, tokens or PII. | High | Minimal metadata, redaction, access restrictions, no raw payloads, inspect failure paths (SEC-05/10/11). |
| TM-07 | Malicious sites cause authenticated state changes or exploit unsafe cross-origin settings. | High | Session/cookie and CSRF and origin controls according to chosen architecture (SEC-02/06). |
| TM-08 | Repeated expensive requests/uploads or large files exhaust storage, CPU or database. | Medium | Rate and upload limits, pagination, bounded execution, progress and safe errors (SEC-07/09). |
| TM-09 | Compromised dependency, repository or deployment credential reaches production. | High | CI review, dependency/secret scan, locked dependencies, restricted roles and operational response (SEC-04/05/13/16). |
| TM-10 | Export links/files or deletion/backup flows unintentionally retain or leak records. | High | Scoped downloads, confirmation, retention and revocation, restore/deletion evidence (SEC-10/14/15). |
| TM-11 | Anonymous demo visitor reaches a real workspace or alters real content. | High | Isolated fictional data, no anonymous financial endpoints, test demo boundaries (SEC-03/12). |
| TM-12 | Misleading educational tip or inaccurate financial report undermines trust. | Medium | Curated review, deterministic conditions, tested metrics and transparent missing states (PRD FR-14/15/16, SEC-08). |

## Update and verification

1. Identify exact endpoints and provider roles when implementation design is drafted.
2. Assign owner and likelihood/impact to each threat; record mitigation and residual risk.
3. Add abuse cases as tests and link evidence by SEC/TM ID.
4. Reassess after release candidate, identity or database changes, new data types, synchronization or sharing features.
5. Do not release with unresolved critical/high security findings. Review other residual risks and document explicit disposition.

Related: [security requirements](security-requirements.md), [classification](data-classification.md), [verification checklist](verification-checklist.md).
