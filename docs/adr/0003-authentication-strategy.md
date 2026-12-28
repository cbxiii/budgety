# ADR-0003: Authentication and authorization strategy

- Date: 2026-12-24
- Status: Accepted strategy; provider selection pending

## Context

The application stores sensitive financial records for private, individual workspaces. It must support verification, recovery, secure session handling and MFA without inventing a custom security system. The developer wants to learn secure application design.

## Alternatives

- Established hosted identity provider: reduces identity operation burden; evaluate cost, retention, availability and configuration.
- Established authentication library: greater application control; additional responsibilities for storage, recovery and infrastructure.
- Custom authentication/cryptography: unnecessary implementation risk; not selected.

## Decision

Adopt an established provider or library; see ADR-0006 for provider selection. Delegate authentication mechanisms where appropriate but enforce user ownership, least privilege and access controls in application servers and protected data operations. Use database-level restrictions where practical and demonstrably verified.

## Consequences

Identity is not resource authorization. Every domain module must scope reads/writes to an authenticated owner. The application is responsible for protecting financial data even if sign-in is managed externally. The selected solution must support email verification/recovery, secure session revocation and MFA, and have an explicit data lifecycle and operational cost.

## Follow-up / verification

- Compare vendors/libraries on supported MFA, session management, privacy, data deletion, security guidance and cost.
- Specify session/recovery policy, authentication and API guard behavior, account deletion and integration configuration.
- Test two-user isolation, expired/revoked sessions, recovery abuse protections, and all protected operations. See [security requirements](../security/security-requirements.md).
