# Data classification and handling

**Status:** Initial V1 policy direction; exact retention, deletion and backup windows must be approved before real-data release.

## Classification

| Class | Examples | Handling |
|---|---|---|
| Public | Approved educational articles, public product copy, fictional demo data | Review for accuracy and unintended private references; demo data explicitly marked fictional. |
| Internal | Architecture docs, non-sensitive aggregate test results, operational procedures | Share only as appropriate; omit secrets and real user records. |
| Confidential | User email, internal IDs tied to people, financial account display names/types, amounts/balances, transaction dates/category/merchant/description, budgets, goals, schedules, tip-dismissal state, user exports, CSV upload contents | Access only to authorized owner and strictly necessary restricted processes/operators; encryption in transit/storage; restricted retention; no raw records in logs/analytics/nonproduction. |
| Restricted | Auth tokens, session secrets, service credentials, encryption keys, password material if handled by the identity solution, DB credentials and production backups | Managed secret storage or established provider, least privilege and access auditing; never expose in UI, source, logs, analytics, fixtures or support artifacts. Backup contents inherit confidentiality/restrictions. |
| Prohibited collection | Bank login credentials, full bank account/card numbers, Social Security numbers, unnecessary personal information | Not required by V1; never request or intentionally persist. If user-provided descriptions/CSV contain unexpected sensitive fields, minimize selected fields, warn users and do not retain unused columns/raw files by default. |

## Lifecycle

| Data | Collection / processing | Retention direction |
|---|---|---|
| Profile & identity | Minimum identity attributes for sign-in and ownership; credential handling delegated where appropriate | While account active; deletion revokes access and triggers documented identity/data cleanup. |
| Financial records | Needed to display balances, monthly reports and goals; account-specific access | Retain while active and useful to user; preserve historical data on account archive; delete on authorized account deletion. |
| CSV originals and previews | Parse only required fields, validate and preview; treat input as untrusted | Prefer transient originals/preview artifacts; discard on completion/expiration. Persist only necessary normalized data and import metadata. |
| Export | User-requested CSV of authorized financial data, prevent unauthorized sharing through the application | Generate on demand; temporary downloads should expire; document coverage and lifetime. |
| Tip state and basic telemetry | Minimal rule state; necessary security event metadata | No financial payloads in metrics or telemetry; set purpose-specific retention and access controls. |
| Backups | Restricted recovery copies of production data | Define encrypted backup retention and expiration; document eventual purge of deleted records and restoration deletion safeguards. |
| Test/demo | Synthetic records, no credentials or personal data | Separate from production; retire unneeded test data. |

## Deletion/export expectations

- Confirm deletion, remove authorized workspace access and owned records through a tested process, revoke sessions, and coordinate identity-provider cleanup.
- Clearly disclose any delayed deletion from backups or required retention before launch; define exact duration, responsible party and restoration handling. Avoid promising instant irreversible erasure if recovery backups remain.
- Exports contain only the user's authorized data; define included datasets/formats, apply CSV safety, and ensure temporary download handling is restricted.
- Record a minimal non-sensitive operational event for lifecycle actions; avoid retaining the deleted user's financial content in audit logs.

## Open lifecycle decisions before release

Choose providers; verify storage regions and encryption/access configuration; define retention periods for active/suspended/deleted accounts, backups, temporary imports/exports, logs and telemetry; document restore and deletion handling; review privacy notices, operational access and legal obligations applicable to actual deployment. These are prerequisites, not assertions of regulatory compliance.
