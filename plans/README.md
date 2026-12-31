# Implementation index

| Order | Plan | Dependency | Status |
| --- | --- | --- | --- |
| 001 | [Ledger foundation](001-ledger-foundation.md) | Workspace migration | Implemented and tested locally |
| 002 | [Verify hosted isolation, upgrades and releases](002-m1-readiness.md) | Setup baseline, owner access, free provider capacity | Local checks passed. Hosted verification pending |

Firebase signup and personal onboarding are implemented in the app. See [local sign-in](../web/README.md#private-workspaces) and [ADR-0006](../docs/adr/0006-authentication.md). Hosted verification is pending.

Live REST handlers depend on verified sessions and transactional replay support.

## Execution order

For #1, establish the setup baseline, then implement the CI upgrade test and owner-only merge controls. Verify hosted previews and recovery before the first empty production release. Routine releases follow passing main CI automatically. Sensitive SQL requires owner review. Firebase sign-in and onboarding are implemented locally. See [local setup](../web/README.md#private-workspaces) and [ADR-0006](../docs/adr/0006-authentication.md). Hosted verification remains pending.

## Considered and rejected

Reviewed 0ba559a. Closed #2 and #3 were consolidated into #1. PR #47 passed CI, which alone cannot establish branch protection. Repeating migrations against a fresh install misses upgrades with existing records. Local-only testing omits hosted isolation. Production fixtures and daily exports of empty user tables were declined.
