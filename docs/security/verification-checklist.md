# Security and correctness verification checklist

**Status:** All items pending; documentation does not constitute implementation or a security assessment.

Use this file to record test evidence as work progresses. For each checked item, attach a PR, CI run, configuration review, redacted test output, or release artifact; include commit/version, environment, date, reviewer and finding disposition. Never attach real customer records or credentials. Map relevant ASVS Level 2 requirements after pinning a specific ASVS version and document non-applicable controls.

## M1 — Identity, accounts and environment

- [ ] SEC-01/02: chosen auth solution and configuration reviewed; register/verify/recover/sign-out, MFA, expired/revoked session, malformed identity and CSRF behavior tested.
- [ ] SEC-03/04: two test users; attempt direct read, list, create-for-another-owner, edit, delete and nested-resource access across accounts. Verify restricted DB/service roles.
- [ ] SEC-05: verify TLS and encrypted database/backup settings, managed secrets; scan source/CI/client bundle for secrets.
- [ ] SEC-10/12: classify schema fields; no prohibited collection; local/staging/prod isolation with fake data.
- [ ] SEC-13: automated dependency/secret scanning, typecheck, tests and review checks run in CI.

## M2 — Transactions, imports and budgets

- [ ] SEC-03/06: validate owned resource references (account, category, transfer destination, budget) and quantities; deny all two-user negative scenarios across routes.
- [ ] SEC-06: invalid date, currency, enum, numeric overflow/precision and malicious input tests; safe error responses.
- [ ] SEC-07/09: malformed/oversized and repeat CSV uploads, duplicated legitimate rows, conflicting sign formats, unsafe descriptions, import preview/confirmation, cleanup and resource bounds.
- [ ] SEC-08: integer cents exactness; balance from opening + posted entries; asset/liability net worth; explicit adjustment excluded from cash flow.
- [ ] SEC-08: $100 credit-card payment contributes $0 spending and $0 net worth change; test atomic creation/edit/deletion and failed partial transfer.
- [ ] SEC-08: $100 expense + $30 refund results in $70 net spending; refund does not inflate income.
- [ ] SEC-08: month boundaries/time zones, no rollover, historical edits/deletes, overspending and zero/unset limits tested.
- [ ] SEC-11: inspect success/error/rejected input logs; verify no raw financial details, tokens, PII or CSV contents.

## M3 — Goals, recurrence, reports, education

- [ ] SEC-03: two-user ownership tests cover all goals, allocations, recurrence, reports and tip state endpoints.
- [ ] SEC-08: future recurring occurrence has zero posted effect; confirm twice/concurrently yields one actual entry; editing or stopping schedules preserves past activity.
- [ ] SEC-08: savings allocations do not create income, expenses or assets; linked account over-allocation warning verified.
- [ ] SEC-08: derived metrics match reference fixtures; rate denominators nonpositive/zero yield N/A as applicable; historical reports update consistently.
- [ ] PRD FR-15–17: reviewed tips are deterministic, dismissible and do not repeat beyond configured frequency; no individualized investment advice; no external financial notifications.
- [ ] SEC-09/11: rate limits, protected endpoints, and alerts reviewed against realistic load.

## M4 — Release verification

- [ ] SEC-03/12: signed-out visitors cannot access workspaces and fictional records remain isolated.
- [ ] SEC-10/14: authorized export has expected data, excludes others' data, protects against spreadsheet formula execution; test expiry and direct download access.
- [ ] SEC-10/14/15: account deletion blocks access and revokes sessions; retention and backup purge policy documented; restore procedure does not reintroduce deleted users.
- [ ] SEC-15: encrypted backup/restore test with synthetic data meets documented recovery expectations; runbook and access review completed.
- [ ] SEC-13: all applicable ASVS controls mapped to evidence or justified exclusions; scans and review complete; no unresolved critical/high security findings.
- [ ] SEC-16: simulated incident, responsible contacts, containment, recovery, appropriate communications and remediation documented.
- [ ] NFR-02: accessibility tests include keyboard, screen reader, contrast, labels, non-color financial indicators and mobile layout.
- [ ] NFR-03–05: record actual dashboard/API results and 10,000-transaction scenario under documented test conditions; imports communicate progress.
- [ ] PRD release gate: all approved scope tested, education accuracy reviewed, usability outcomes recorded; unresolved risks and release decision documented.

## Evidence template

| Control / requirement | Evidence link or reference | Version / environment | Result | Reviewer / date | Finding / disposition |
|---|---|---|---|---|---|
| SEC-03 | Pending | Pending | Not tested | Pending | Pending |

See [security requirements](security-requirements.md), [threat model](threat-model.md), [classification](data-classification.md), and [PRD](../PRD.md). A checkbox should be checked only after actual verification.

## Issue #1 hosted evidence still required

For each entry capture UTC, reviewer, exact revision and a redacted run or configuration link. See [runbook](../releases.md).

- [ ] Failed and corrected release gate, rejected agent merge and stale approval.
- [ ] Private save and reload, anonymous denial, separate schema PR, no fork secrets and branch cleanup.
- [ ] Verify TLS, encryption at rest, separate roles and hosts, billing controls, production seed denial and identity isolation.
- [ ] Weekly reset and isolated restore with matching counts, owner links and balances. Record elapsed recovery time and branch removal.
- [ ] Empty production rebuild, successful automated promotion, blocked drift, sensitive review and compatible rollback.
- [ ] Approve remaining retention periods and verify provider settings before real users.
