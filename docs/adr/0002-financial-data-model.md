# ADR-0002: Financial data model

- Date: 2026-12-24
- Status: Accepted direction; physical data model pending

## Context

Users manually track accounts and import transactions. Incorrect balances, duplicate transfers, and planned entries incorrectly treated as actual are unacceptable. Currency scope is USD only.

## Alternatives

- Mutable stored account balances only: simple but weak traceability and error recovery.
- Explicit opening balances and posted entries, with linked transfers and adjustments: traceable and recalculable.
- Full general-purpose accounting engine: greater flexibility and complexity beyond V1 needs.

## Decision

Use integer cents and effective calendar dates; represent asset/liability accounts, opening balances, posted entries, refund classification, linked atomic transfers and explicit balance adjustments. Tracked account balances and historical reports derive from these records. Investments/loans support manual value updates as explicit adjustments. Recurring occurrences and savings allocations are distinct from actual financial transactions. Monthly spending limits and expected income are distinct from actual activity.

Follow PRD section 6 and the glossary for formulas and invariants.

## Consequences

Balances can be reconciled and historical corrections recomputed. Transfers need atomic create/edit/delete and explicit account ownership checks; expenses, refunds, transfers and adjustments require consistent aggregation. Reports have to handle missing or zero denominator data honestly. Recalculation may require indexing or measured optimization at scale, but correctness precedes optimization.

## Follow-up / verification

- Specify physical schema, signed amount conventions, effective dates and opening balance handling.
- Resolve import pairing/signs, repeated imports, refund timing/linkage, account closure, category lifecycle and goal adjustment behavior.
- Test arithmetic in cents, $100 payment and $30 refund examples, atomic failure, recurring confirmation idempotence, historical corrections and user isolation.
