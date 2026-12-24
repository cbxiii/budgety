# Security requirements

**Status:** V1 design requirements, not implemented or verified. The application stores sensitive personal financial records but does not connect to banks, process payments, hold funds, or collect financial institution credentials.

Use [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/) Level 2 as a verification reference. Select and record the ASVS version during technical planning, map applicable controls and justify exclusions. A level reference is not a claim of compliance, banking certification, or assurance. The PRD defines product scope; this checklist establishes minimum engineering controls for public release.

## Control requirements

| ID | Requirement | Required evidence |
|---|---|---|
| SEC-01 | Established authentication provider/library. Verify email, secure account recovery and MFA capability. Never invent password cryptography. If passwords are stored by the chosen solution, use appropriate modern salted adaptive password hashing, not reversible encryption. | Architecture/configuration review; sign-in, verification, recovery, MFA and abuse tests; chosen provider documentation. |
| SEC-02 | Secure sessions: validate on server, prevent token leakage, set appropriate expiry and revocation, secure cookie attributes where used and CSRF defenses for relevant cookie-authenticated state-changing requests. | Session configuration review; expired, revoked, forged and cross-origin request tests. |
| SEC-03 | Deny resource access by default; derive identity from verified session, check ownership for every protected read/write/export, and enforce relationships between owned resources. No cross-user or household sharing. | Integration tests with two users on every protected operation, including nested IDs, batch operations and deletes. |
| SEC-04 | Least privilege for DB, runtime, CI, administrative and provider access. Restrict production access; evaluate database-level policies or equivalent additional protection. Verify any policy against the actual ORM connection/roles. | Role/grant/configuration evidence; unauthorized DB/API checks, review of service accounts. |
| SEC-05 | HTTPS/TLS for client-to-server and protected service connections; encrypted storage and backup configuration, managed keys/secrets and restricted access. No credential or key material in source, logs, client bundle or test fixtures. | Deployment and storage configuration review, secret scanning, access and TLS checks. |
| SEC-06 | Validate all inputs server-side and use safe parameterized database access. Validate date, type, amount bounds, ownership, relationships, and state transitions. Encode untrusted output and prevent injection. | Input boundary tests; dependency/configuration review; financial invariant tests; SQL/script injection negative tests. |
| SEC-07 | Restrict CSV import size/content/rows and parsing resources; validate normalized fields and signs, sanitize untrusted descriptions on display; preview, confirm, deduplicate and bound bulk execution. Avoid permanent storage of original files unless documented and necessary. Protect exported CSV from spreadsheet formula execution without falsifying amounts. | Malformed/oversized input and formula-injection test fixtures, repeat-import tests, export tests, temporary file cleanup evidence. |
| SEC-08 | Protect integrity: atomic transfer-pair writes, idempotent occurrence confirmation/import retries, explicit adjustments, correct effective dates and cents arithmetic. Historical changes must update reports consistently. | Transaction rollback/concurrent operation tests; reproducible financial fixtures and aggregate assertions. |
| SEC-09 | Apply proportionate rate limits and abuse controls to authentication, expensive imports/exports, and relevant APIs; bound resources and expose safe errors. | Rate-limit and resource-limit tests; failure handling and alert review. |
| SEC-10 | Minimize collection, retention and exposure per [classification](data-classification.md). Do not collect bank credentials, full account/card numbers, SSNs or unnecessary PII. Exports and deletion must be authorized and explicit. | Data-flow/field inventory, export and deletion tests, documented retention policy. |
| SEC-11 | Structured security event logging/monitoring: log useful outcome/event metadata; never record raw financial details, credentials, access tokens or sensitive request bodies. Restrict log access and retention. | Log review for sample success/failure paths; monitoring/rate-limit alerts test; redaction policy. |
| SEC-12 | Isolate local, staging/preview and production data, secrets and infrastructure; nonproduction uses fictional data. Isolate pre-registration demo from real workspaces. | Environment/provider config review, demo isolation tests, synthetic data generation checks. |
| SEC-13 | CI dependency/secret scans, tests and review; keep dependencies and runtime patched, track remediation and prevent insecure builds from release. | CI outputs and retained findings, patch/lockfile review, no open critical/high security findings. |
| SEC-14 | Secure export/delete flow: confirm sensitive actions, authorize all contents, prevent unauthorized access to downloads, document retention and backup expiry; revoke access after deletion. | Export ownership/CSV tests, deletion/restore lifecycle test, expiry and access control evidence. |
| SEC-15 | Backup and recovery: restrict/encrypt backups; define RPO/RTO targets, retention and restore procedures; test restore with synthetic data; prevent reintroducing deleted user records during restore. | Restoration exercise with recorded outcome, recovery and deletion handling runbook. |
| SEC-16 | Document incident response: identify, contain, investigate, recover, communicate when appropriate, and remediate security findings; assign responsibility before release. | Runbook, monitoring/alert recipients, at least one simulated incident exercise. |

## Working security decisions

- Auth provider, database/hosting providers, session durations, MFA mode, rate limits, upload bounds, backup/retention periods and incident contacts remain pending. Resolve before real-data release.
- Do not introduce custom cryptography or collect bank credentials.
- Authentication answers who the user is; authorization answers whether they own the resource; encryption protects certain exposure modes but does not replace access control.
- Before advising users on privacy or marketing security claims, verify actual configuration and review the privacy policy. Do not claim “bank-grade” protection without substantiation.

## Sources for implementation review

- [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/)
- [OWASP Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
- [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- [OWASP Cryptographic Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html)
- [OWASP Logging Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)

See [verification checklist](verification-checklist.md) for PR/release evidence. Re-check chosen platform security documentation when selecting providers.
