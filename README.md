# Budget App

An original budgeting and financial literacy application for college students and young adults.

**Status:** V1 product discovery approved on 2026-12-24; foundation implementation is in progress.

## Start here

- [Product requirements (PRD)](docs/PRD.md) — authoritative product scope, requirements, acceptance criteria, release gates.
- [Domain glossary](docs/GLOSSARY.md) — financial vocabulary and calculation semantics.
- [Architecture](docs/architecture.md) — proposed technical boundaries, environments, and implementation approach.
- [Architecture decisions](docs/adr/README.md) — accepted decisions and pending choices.
- [Security requirements](docs/security/security-requirements.md) — implementation and release controls.
- [Threat model](docs/security/threat-model.md) — initial risks, trust boundaries, and mitigations.
- [Data classification](docs/security/data-classification.md) — handling, retention, and exposure limits.
- [Verification checklist](docs/security/verification-checklist.md) — release evidence and security checks.

The PRD is the source of truth for product behavior. Changes to approved scope or financial semantics require an explicit product decision; changes to architecture should be recorded in an ADR. The working name is not final branding.

## Implementation

The Next.js application lives in [`web/`](web/README.md). Local setup, PostgreSQL migrations, and the current API contract are documented there and under [`docs/api/`](docs/api/v1.md). Provider-specific deployment and authentication decisions remain pending as recorded in the ADRs.

The application is under active implementation and has not been security-certified or approved for real financial data.
