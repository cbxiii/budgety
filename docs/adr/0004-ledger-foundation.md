# ADR-0004: Ledger persistence and corrections

- Date: 2026-12-25
- Status: Accepted, resolves the physical ledger choices in ADR-0002

## Context and decision

A card payment must be editable as one transaction and visible in both accounts. Use one transaction with two opposing entries, instead of two independently addressed transactions. Store signed net-worth contributions in PostgreSQL bigint cents and effective dates as DATE. Reverse the sign for liability display. Calculate balances from opening values and postings. Require explicit rebaselining for earlier history.

Use workspace-qualified foreign keys and take the owner workspace row lock before reading revisions. This serializes more work than separate account locks, but also covers changes to linked refunds, categories and account lifecycle in a consistent order. Revisit lock contention with measured workloads. All writers must use the application boundary to enforce entry counts and matching amounts.

## Consequences

Refunds reduce spending when received. Optional links propagate category changes and restrict purchase deletion. Archived categories preserve references. Reconciliation adjustments are protected. Reopening is required before financial corrections on archived accounts. Changes to either transfer leg require both accounts to be active.

Run the disposable ledger suite and OpenAPI checks documented in plans/001-ledger-foundation.md. Follow ADR-0003 before exposing financial routes.
