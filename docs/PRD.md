# Product requirements document — Budget App V1

| Field | Value |
|---|---|
| Version | 1.0 |
| Status | Approved product scope; implementation pending |
| Approval date | 2026-12-24 |
| Product name | Budget App (working title) |
| Primary audience | College students and young adults |
| Release | Responsive web application, V1 |

## 1. Summary

Build a personal finance application that helps college students and young adults **track, understand, and improve** their financial habits. Provide accurate financial records, monthly category-based budgets, and contextual financial literacy content without assuming prior expertise or treating users like children.

The application is inspired by the information architecture of comprehensive budgeting products, including Monarch Money, but will have an original, visually distinct interface and branding. The primary differentiator is useful, concise education embedded within ordinary budgeting workflows.

## 2. Problem and audience

Early-career adults and students may have irregular income, various accounts, expenses, savings goals, and limited experience with budgeting terminology. Separate tools and educational resources create friction: a person can see a number without knowing what it represents or what action is available.

**Primary audience:** college students and young adults who are beginning to manage their own finances. A broader audience may be supported later without complicating the first-use experience.

| User need | Product response |
|---|---|
| Organize money across accounts | Manual account registry, opening balances, transaction ledger, balance history |
| Know where money goes | Searchable transactions, categories, cash-flow and spending reports |
| Plan monthly spending | Category-level spending limits, actuals, budget status |
| Build financial habits | Savings goals, upcoming recurring activity, contextual tips |
| Understand unfamiliar concepts | Concise definitions, examples, searchable education library |
| Trust the application | Private accounts, accurate calculations, access controls, export and deletion |

These are discovery hypotheses, not results from user research. Validate them through usability testing.

## 3. Goals and non-goals

### Product goals

- Enable a first-time user to create a useful budget with little setup friction.
- Make account balances, transaction history, net worth, income, spending and limits understandable.
- Provide relevant, nonjudgmental educational material while preserving user autonomy.
- Correctly handle transfers, refunds, adjustments, liabilities and recurring schedules.
- Securely isolate private financial workspaces and provide control over user data.
- Provide a portfolio-quality foundation for a commercial product if pursued later.

### Explicitly out of scope

Automatic bank synchronization; bank credential collection; moving or holding real money; AI financial assistant; individualized investment recommendations; shared or household budgets; multi-currency support; rollover budgets; split transactions; automated recurring detection; customized budgeting methodologies; investment holdings/performance analytics; loan amortization; customized dashboards/reports and financial forecasting; native mobile apps; push/email financial notifications; monetization and subscription billing.

## 4. Experience and design principles

- **Educate without patronizing.** Direct, adult-to-adult language; concise tips, meaningful examples, no guilt or motivational filler.
- **Accuracy first.** Show actual and planned information separately; make adjustments explicit.
- **Privacy by design.** Individual private workspace; no financial record sharing or real bank access.
- **Progressive disclosure.** Show a useful overview; provide deeper details on dedicated pages.
- **Original visual identity.** Familiar sidebar-based architecture with distinct visual treatment, not a reproduction of another product's interface.
- **Accessibility.** Target WCAG 2.2 AA; interactive states and financial indicators must not depend solely on color.

### Navigation

Desktop: persistent sidebar — Overview, Accounts, Transactions, Budget, Goals, Reports, Learn; Settings secondary. Mobile: bottom navigation for common workflows (Home, Activity, Budget, More); remaining pages accessible through the menu. Provide quick access to manual transaction entry.

### Core journeys

1. **First use:** register → verify email → optionally follow setup guidance → create account with opening balance → manually enter/import transactions → create budget → overview. Every nonessential onboarding step can be skipped and resumed.
2. **Daily use:** open overview → add/review/categorize a transaction → see updated account and budget values → dismiss or explore relevant insight.
3. **Monthly review:** select calendar month → compare planned and actual spending → revise limits → copy limits forward without carrying balances.
4. **Goal review:** create target → optionally link account → allocate/review contributions → see progress; no money is moved.
5. **Privacy:** settings → export financial records or request account deletion with confirmation.
6. **Demo:** explore a workspace with fictional records before registration, isolated from real user data.

## 5. Functional requirements

All requirements below belong to the approved V1 scope. P0/P1 priority describes implementation sequence and importance, not permission to remove approved features. The release gate requires the approved scope.

| ID | Priority | Requirement / user story | Acceptance criteria |
|---|---|---|---|
| FR-01 | P0 | As a user, I can register, sign in, verify my email and recover account access. | Secure sessions, recovery and optional MFA support; sign-out invalidates the relevant session; protected routes require identity; all users have separate private workspaces. |
| FR-02 | P0 | As a new user, I can receive setup guidance without a mandatory questionnaire. | Guided steps cover adding an account, recording/importing transactions, building a budget and viewing overview. Steps can be skipped and revisited; empty states explain a meaningful next action. |
| FR-03 | P0 | As a user, I can create, view, update and archive multiple accounts. | Checking, savings, cash, investment, credit card and loan supported. Record account type, display name and opening balance; distinguish assets/liabilities. Archive only after reconciliation; block new activity on archived accounts while retaining history. |
| FR-04 | P0 | As a user, I can maintain accurate account balances. | Normal tracked-account balances derive from opening balance and posted entries. Investments/loans support manual balance updates recorded as adjustments. Reconciliation records explicit adjustment; never silently overwrite ledger history. |
| FR-05 | P0 | As a user, I can record and correct transactions. | Manual income, expense, refund, transfer and adjustment supported according to section 6; required account, date, amount and appropriate category validated. Editing/deleting historical entries recomputes affected reports and balances. |
| FR-06 | P0 | As a user, I can efficiently find and categorize transactions. | Central list supports merchant/description search, filters for date/account/category/type, sorting by date/amount, editing, deletion, creation and bulk categorization. All operations respect ownership; transfer pairs remain consistent. |
| FR-07 | P0 | As a user, I can import transaction CSVs from different institutions. | Upload → map fields (date, amount, description; target account and optional category) → preview → validate → review duplicates → confirm. Normalize sign conventions through mapping/preview. Flag errors, do not silently skip; only confirmed valid rows are committed. Similar legitimate purchases may be retained with explicit duplicate override. |
| FR-08 | P0 | As a user, I can organize transactions into useful categories. | Default categories and one level of category groups; user-defined categories and groups; income/expense classification is distinct from transfer/adjustment behavior. A normal transaction has one category. Preserve history when category definitions change. |
| FR-09 | P0 | As a user, I can plan monthly spending. | A budget is scoped to a calendar month in the user's time zone, with optional expected income and editable category limits. Starter template provides categories but no assumed income or limits. Show actual spending, remaining limit and utilization per category. |
| FR-10 | P0 | As a user, I can manage my budget as the month changes. | Show excess spending without blocking entry; allow revised limits and relevant tips; copy prior spending limits to next month if requested, but reset actual usage. Show unallocated planned income separately from actual remaining budget. |
| FR-11 | P0 | As a user, I can see my financial position at a glance. | Overview shows net worth, income/expenses, cash flow, budget progress, recent transactions, goal progress, upcoming recurring activity and relevant insights when data exists. Clear time period and empty states. No user-reorderable widgets in V1. |
| FR-12 | P1 | As a user, I can track savings goals. | Target amount, optional date, optional linked account, manual allocations/contributions and progress. Allocations never create assets, income or expenses. Warn if allocations exceed available linked account balance; no automatic fund movement. |
| FR-13 | P1 | As a user, I can define recurring income and expenses. | Create, edit, pause or stop a schedule. Upcoming items remain scheduled until the user confirms occurrence; no automatic account balance impact. Confirmation creates/associates one actual transaction, never multiple for the same occurrence. |
| FR-14 | P1 | As a user, I can understand spending and changes over time. | Reporting exposes net worth, cash flow, spending breakdown, budget vs actual, cash-flow savings rate and balance history. Show covered period and currency, and distinguish unavailable estimates from zero. Historical corrections update relevant reports. |
| FR-15 | P0 | As a user, I can receive concise educational insights when relevant. | Curated deterministic triggers (e.g. 90% of category limit); topic, message, condition, priority, dismissal behavior, frequency, optional linked article. Avoid repeated interruptions. Tips are dismissible, relevant, general and actionable; no AI-generated or individualized investment advice. |
| FR-16 | P1 | As a user, I can learn at my own pace. | Searchable Learn page organized around budgeting, saving/emergency funds, credit/cards, debt management, investing fundamentals, and goal setting. Articles concise, reviewed for accuracy, and use understandable terms and examples. |
| FR-17 | P1 | As a user, I can see actionable in-app notices. | Budget threshold and upcoming recurring notices are nonintrusive, with relevant context; combine or suppress redundant notices and tips. No push/email financial notifications in V1. |
| FR-18 | P0 | As a user, I can own my financial data. | Authorized CSV export and confirmed account deletion; restrict exports to requesting workspace, document retention and backup expiration, block access after deletion, and verify deletion process. |
| FR-19 | P1 | As a prospective user, I can explore the product without registration. | Demo uses fictional data and cannot access or affect real workspaces. Clearly label fictional data; isolate any demo changes from production user records. |
| FR-20 | P0 | As a user of desktop or mobile, I can use all core workflows. | Responsive layouts, persistent desktop sidebar, mobile primary navigation, secondary pages accessible, accessible forms and charts, no unintended horizontal overflow. |
| FR-21 | P0 | As a user, I can trust that my financial workspace is private. | Every protected request validates identity and ownership; no collaboration or sharing; cross-user read/write/export attempts denied and tested; see security requirements. |

## 6. Financial rules and reporting invariants

Financial terminology must match [GLOSSARY.md](GLOSSARY.md). These rules supersede UI assumptions.

1. Support USD only. Persist monetary values as integer cents; do not compute money with binary floating point. Convert/format only at presentation boundaries; define rounding for derived percentages.
2. Dates represent an effective local calendar date. Budgets cover the calendar month in the user's configured time zone. Planned occurrence dates are not posted transaction dates.
3. Treat user-visible account balances as asset values or liability amounts owed. Normalize signed net contributions consistently in backend calculations: assets contribute positively and debt owed negatively. A tracked balance equals opening balance plus relevant posted ledger changes. Changes from manual balance updates go through an explicit adjustment.
4. Income and expenses affect cash flow; refunds reduce the original expense category's net spending and are not income. Transfers across tracked accounts create linked entries committed/edited/deleted atomically. Credit-card payments are transfers, not second expenses. Adjustments and transfers do not count as income or spending.
5. Goals track earmarked contributions separately from account assets. Multiple allocations against a linked account may trigger an over-allocation warning; never sum goal targets/contributions into net worth.
6. Recurring schedules are plans, not facts. Confirmation is idempotent per occurrence and is required before a scheduled item affects balances or reports.
7. Current and historical metrics use posted entries, effective dates, and applicable opening balances. Historical corrections recompute affected balances and reports. Archived accounts preserve history.
8. Spending exceeding a limit is a valid financial state, not a validation error. Monthly actuals reset, while limits may be copied forward.

| Metric | Definition / qualification |
|---|---|
| Net worth | Sum(asset values) − sum(liabilities owed) |
| Net cash flow | Actual income − net expenses (exclude internal transfers and adjustments) |
| Category remaining | Category spending limit − net eligible actual spending |
| Total budget remaining | Sum planned category limits − sum corresponding actual spending |
| Unallocated planned income | Expected income − sum category spending limits; N/A without expected income |
| Budget utilization | Net eligible actual spending / limit × 100; N/A for zero or unset limit |
| Cash-flow savings rate | Net cash flow / actual income × 100; N/A when actual income is zero or nonpositive. A cash-flow metric, not the amount transferred into savings. |
| Goal progress | Allocated contributions / positive target amount × 100; may exceed 100%; goal progress never creates an asset. |
| Spending breakdown | Net expenses grouped by categories in selected period |

Examples required in verification: USD cents accuracy; $100 purchase + $30 refund = $70 net spending; $100 tracked credit-card payment changes both accounts but adds $0 spending and $0 net worth; $50 balance adjustment changes balance, not spending; confirming a recurring occurrence twice must not produce two expenses; two users cannot access each other's records.

Implementation details requiring refinement before related work: imported transaction sign conventions and historical opening dates; unpaired imported transfers and refund linkage/date semantics; category archive/reclassification behavior; handling partially imported data in historical reports; closing account history; exact CSV format and export coverage; goal contribution withdrawal and allocation changes. Preserve approved semantics while resolving these in technical specifications, not as silent changes.

## 7. Education and editorial requirements

- Six approved themes: budgeting, savings/emergency funds, credit and credit cards, debt management, investing fundamentals, and goal setting.
- Use adult-to-adult, neutral, concise language. Explain unfamiliar terms at the point of use; use concrete examples; avoid jargon, filler, judgment and coercion.
- Prefer curated general education; do not position the product as a financial advisor, make individualized investment recommendations, promise outcomes, or provide AI-generated advice.
- Content reviewed for accuracy and dated/reviewable; record source links for material factual claims. Separate curated content from user financial records and calculation logic.
- Contextual tips follow configurable deterministic rules, have dismissal and repetition controls, and are visible only when meaningful. Example: a category nearing its threshold can prompt review of remaining planned expenses, at most once per category per month (illustrative rule).
- In-app notices are optional to act on; no blocking entry or repetitive alerts. Use a resource link for deeper learning without requiring users to read a lesson.

## 8. Nonfunctional requirements

| ID | Requirement | Verification |
|---|---|---|
| NFR-01 | Security and privacy reference: OWASP ASVS Level 2; HTTPS, encrypted storage, managed secrets, secure sessions, account ownership, input/file validation, and safe logging. | [Security requirements](security/security-requirements.md), mapped applicable controls and evidence; not a certification. |
| NFR-02 | Accessibility target WCAG 2.2 AA. | Keyboard and screen-reader workflows, meaningful labels, focus behavior, contrast and non-color-dependent indicators; automated and manual checks. |
| NFR-03 | Dashboard usable within 2.5 s under documented MVP test conditions. | Establish test definition and device/network baseline, record results. |
| NFR-04 | Standard API request latency p95 ≤ 500 ms under defined MVP load. | Define endpoints, representative load/data and production-like environment, capture percentiles; treat bulk jobs separately. |
| NFR-05 | Transaction management usable for accounts totaling 10,000 transactions per user. | Representative fixture, pagination/filter testing and measured UI responsiveness; imports show progress. |
| NFR-06 | Reliable, auditable data operations. | Atomic multi-entry operations; idempotency for recurring confirmation/import retries; reproducible financial test fixtures; error recovery and tested restore procedures. |
| NFR-07 | Environments and operating cost. | Isolated local, preview/staging and production; synthetic test data only; early operating cost target $0–25/month, contingent on chosen services and traffic. |
| NFR-08 | Maintainability. | Modular monolith, TypeScript end-to-end, documented REST contracts, domain logic separated from UI/API, reviewable migrations, CI checks. |

## 9. Success metrics and validation

Initial targets are hypotheses for usability testing, not established benchmarks or guarantees. Recruit representative students/young adults; record sample size and methods. Prefer minimal, consented metrics and no financial payloads in analytics.

| Metric | Target | Definition / method |
|---|---|---|
| First budget | < 5 min | Median or individual task times documented; start after identity/setup prerequisites; report setup time separately. |
| Onboarding completion | ≥ 80% | Participating new users reach a first usable financial overview; record skipped optional steps separately. |
| Manual transaction entry | < 30 s | Typical task time with an existing account and category. |
| Dashboard comprehension | ≥ 80% | Participants correctly interpret key metrics using a predefined task/rubric. |
| Educational usefulness | ≥ 70% | Participants report contextual tips helpful on a predefined survey. |
| Financial correctness | 100% | All defined critical arithmetic, ledger and ownership scenarios pass automated tests. |

## 10. Milestones and delivery

| Milestone | Scope | Exit evidence |
|---|---|---|
| M1 Foundation | Project structure, auth, authorization, database, accounts, CI and security baseline (FR-01, 03, 04, 21; initial NFR-01/07/08) | Isolated environments, migrations, authentication and ownership tests, account/reconciliation tests, initial threat model |
| M2 Core budgeting | Transactions, CSV, categories, budget and onboarding workflow (FR-02, 05–10) | Stable ledger rules, import review and duplicate handling, budget calculations, first useful overview path |
| M3 Insights and education | Overview, reports, goals, recurring, tips, Learn and notifications (FR-11–17) | End-to-end workflows, validated reports, content review, reliable recurring and allocations |
| M4 Release readiness | Data rights, demo, responsive/accessibility refinement, load, security and usability verification (FR-18–20 plus all NFRs) | Completion of the release gate; deployable release and documented recovery |

Data rights, accessibility and security should be designed from M1; M4 is the verification/finalization milestone, not when these constraints first apply. Estimate issue size and duration after technical refinement; no fixed release date is approved.

### Release gate (definition of done)

- [ ] Every approved functional requirement and acceptance criterion verified; no unapproved scope removals.
- [ ] All critical financial calculation, transaction consistency and historical correction tests pass.
- [ ] Authentication, cross-user isolation, export and deletion tested; all applicable security controls mapped to evidence.
- [ ] No unresolved critical/high security findings; exceptions for other findings documented, approved and tracked.
- [ ] Backup restore and deletion/retention procedures tested with synthetic data.
- [ ] Responsive and accessibility targets verified; performance targets measured under documented conditions.
- [ ] Educational content reviewed for accuracy/tone; demo fictional and isolated.
- [ ] Usability validation results recorded against target metrics; shortcomings reviewed with a documented release decision.
- [ ] Deploy, rollback, recovery and incident response procedures documented.
- [ ] CI and code review completed; release scope/status communicated.

## 11. Dependencies, risks and outstanding decisions

| Risk / dependency | Response |
|---|---|
| Wrong accounting model causes inaccurate financial totals | Ledger invariants, atomic transfers, explicit adjustments, test cases, review before UI aggregation |
| Sensitive information leak | No bank credentials, scoped authorization, encrypted transport/storage, minimal logs, ASVS-informed verification |
| CSV heterogeneity/duplicates | Flexible mapping, validation preview and explicit review |
| Feature scope too large for solo development | Milestones, explicit non-goals, issue estimates before schedule commitment |
| Education becomes distracting or inaccurate | Curated reviewed content, deterministic triggers, suppression and dismissal |
| Cost and provider security assumptions | Evaluate hosting/auth/database services, cost and data controls before public use |

Pending decisions: final brand, auth provider and MFA/session configuration, hosting and managed database provider, backup/deletion retention durations, precise endpoint contracts and database schema, specific CSV limits/formats and repeat-import behavior, performance test setup and usability sample, education content sources and review workflow. These are implementation/validation decisions rather than permission to change approved behavior. Record material choices in ADRs.

## 12. References and related documents

- [Glossary](GLOSSARY.md) and [architecture](architecture.md)
- [Architecture decisions](adr/README.md)
- [Security requirements](security/security-requirements.md), [threat model](security/threat-model.md), [data classification](security/data-classification.md), [verification checklist](security/verification-checklist.md)
- [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/) — verification reference
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) — accessibility target
