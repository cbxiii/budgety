# Domain glossary

**Status:** V1 discovery decisions, approved 2026-12-24. Use this language consistently in the PRD, API, database, UI and tests. The names below describe domain concepts, not a final schema.

## Ownership and accounts

| Term | Meaning |
|---|---|
| User | Authenticated individual who owns exactly their own private financial workspace in V1. |
| Workspace | Logical boundary for one user's financial data; no sharing or household collaboration. |
| Financial account | User-created representation of an external account or cash holding; not a connected bank account. |
| Asset | Account value owned by the user, such as cash, checking, savings or investment account value. |
| Liability | Amount the user owes, such as a credit card balance or loan. |
| Opening balance | Initial value at an effective date from which recorded balance changes are calculated. |
| Ledger | Collection of posted financial entries and their effects on tracked account balances. |
| Balance | Account value or amount owed as of a selected date, derived from opening balance and eligible posted changes. |
| Reconciliation | Comparing recorded and observed balances, and explicitly recording any necessary difference. |
| Balance adjustment | Recorded difference correcting or manually updating balance; excluded from cash-flow/spending totals. |
| Account archival | Closure of an account to new activity after reconciliation; old records remain for historical reports. |
| Identity | A Firebase project and UID, distinct from a financial account. |
| Firebase account | A registered identity. Verification confirms control of the email address. |
| Owner | The verified identity authorized to access a private workspace. |

## Transaction concepts

| Term | Meaning |
|---|---|
| Transaction | Recorded financial activity with an amount, effective date, account and type; may have merchant/description/category as applicable. |
| Posted entry | Actual recorded financial activity that impacts the relevant ledger; distinguished from a scheduled occurrence. |
| Income | Actual inflow counted as income in cash-flow reports. |
| Expense | Actual spending in an expense category; includes applicable fees/interest, not transfer principal. |
| Refund | Reversal of expense counted against the relevant expense category, not as income. |
| Transfer | Movement between tracked accounts, represented by two linked entries with no incremental income/spending. |
| Transfer pair | The two linked entries representing opposite effects on two accounts; managed atomically. |
| Merchant / description | Human-readable counterparty or context for a transaction. |
| Category | Single classification of ordinary income or expense; user-editable. |
| Category group | One level of grouping containing related categories; no deeper nesting in V1. |
| Import batch | A CSV import session with mapping, preview, validation, duplicate review and explicit confirmation. |
| Potential duplicate | Imported entry matching relevant account/date/amount/description characteristics; requires review, not unconditional deletion. |
| Recurring schedule | User-defined plan for regular future income or expenses. |
| Scheduled occurrence | One anticipated item from a recurring schedule, not actual activity until confirmed. |
| Effective date | User-local calendar date used to determine the accounting period and historical reporting. |

## Budgets, goals and metrics

| Term | Meaning |
|---|---|
| Budget period | Calendar month using the user's configured time zone. |
| Monthly budget | Plan for one period comprising optional expected income and category spending limits. |
| Budget item | Category limit within one budget period. |
| Planned income | Expected income input, not actual income received. |
| Planned spending | Sum of category limits for a budget period. |
| Actual income | Sum of eligible posted income in the selected period. |
| Actual spending | Net eligible posted expenses after applicable refunds. |
| Budget remaining | Planned spending minus corresponding actual spending; may be negative. |
| Unallocated planned income | Expected income minus planned spending; unavailable when expected income is unset. |
| Budget utilization | Actual net category spending divided by its limit, expressed as a percentage; undefined for zero/unset limit. |
| Overspending | Actual spending greater than a category limit, a valid state requiring no hard block. |
| Net worth | Total assets minus total liabilities at a selected date. |
| Net cash flow | Actual income minus net expenses during a selected period; excludes transfers and adjustments. |
| Cash-flow savings rate | Net cash flow divided by actual income; undefined for nonpositive income. Not a measurement of money deposited to savings. |
| Financial goal | User-defined target amount, optional date and optional associated account. |
| Goal contribution / allocation | Amount designated toward a goal; tracked separately and does not create financial activity or additional assets. |
| Goal progress | Allocated contributions divided by a positive target, expressed as a percentage. |

## Education and delivery

| Term | Meaning |
|---|---|
| Contextual tip | Curated brief educational insight triggered by relevant user context; dismissible and frequency-limited. |
| Tip rule | Structured, deterministic condition plus content, topic, priority, frequency, dismissal behavior and optional article link. |
| Article | Curated, searchable learning resource covering an approved financial-literacy topic. |
| In-app notice | Nonintrusive reminder of relevant budget threshold or upcoming activity; no external push/email notification in V1. |
| V1 | The approved first public release scope in the PRD; P0/P1 establish priority, not scope reduction. |

## Conceptual relationships

- User owns accounts, transactions through accounts, categories, monthly budgets, goals, recurring schedules, import batches and tip dismissal states.
- Account has dated opening balance and zero or more posted entries; a transfer pair links two of those entries across different owned accounts.
- Budget contains category-specific items; category belongs to at most one level of grouping.
- Goal has zero or more allocations and optional account association; allocation never changes account balance on its own.
- Recurring schedule produces dated occurrences; confirmation associates actual activity once per occurrence.
- Curated article and tip rule are product content, not shared access to any individual user's financial records.

See the [PRD calculation definitions and unresolved details](PRD.md#6-financial-rules-and-reporting-invariants). Avoid using “balance,” “savings,” “remaining” or “income” without a qualifier if they could be confused in a particular interface.

### Ledger terminology

- A posting records one transaction. A transfer owns two entries with opposite signed net-worth changes and one shared date.
- A linked refund inherits the purchase category and reduces spending on its own effective date. An unlinked refund has an explicit expense category.
- Rebaselining explicitly replaces the opening date and opening amount before recording earlier history.
- A revision identifies a record version. Financial changes invalidate an account's previous reconciliation for archive purposes.

## Deployment terms

- **Migration history** records which versioned SQL changes ran, in order, with their checksums.
- **Schema drift** means the live structure differs from the structure reconstructed from applied migrations.
- **Shared preview** is the private fictional workspace tracking main.
- **PR branch** is a disposable PostgreSQL copy of shared preview used to try a schema change.
- **Release** promotes a specific verified main commit to the production URL.
