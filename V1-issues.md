# Budget App V1

## 1. Set up the application and database

M1 · Size M · NFR-08 · Dependencies -

Organize the Next.js TypeScript app around independent domain modules.

- [ ] Run PostgreSQL locally with Prisma migrations and fictional seeds
- [ ] Document versioned REST schemas and errors before adding routes
- [ ] Smoke-test a fresh install and repeatable migration

## 2. Isolate development, preview and production

M1 · Size M · NFR-07 · Dependencies 1

Choose hosting and database services in an ADR against the $0–25 monthly target.

- [ ] Separate credentials, storage and identity settings with synthetic nonproduction data
- [ ] Verify least privilege, TLS, encrypted storage and backups
- [ ] Classify fields and document retention owners

## 3. Gate releases with continuous integration

M1 · Size M · NFR-08 · Dependencies 1

Catch regressions before deployment.

- [ ] Install from lockfile and run formatting, lint, types and build
- [ ] Run Vitest unit and database tests plus Playwright workflow and accessibility checks as added
- [ ] Scan secrets and dependencies and verify a failed check blocks release

## 4. Register, verify and recover an account

M1 · Size L · FR-01 · Dependencies 1

Choose an established identity solution and record the choice in an ADR.

- [ ] Provide registration, email verification and sign-in with a private workspace
- [ ] Support secure recovery and optional MFA
- [ ] Test invalid or reused recovery links and throttle repeated attempts

## 5. Protect routes and revoke sessions

M1 · Size M · FR-01 · Dependencies 4

Validate identity on the server for pages and API calls.

- [ ] Document expiry and revocation and configure secure cookies and CSRF protection where applicable
- [ ] Invalidate the session on sign-out
- [ ] Test expired, forged, revoked and cross-origin requests

## 6. Enforce workspace ownership on every data operation

M1 · Size M · FR-21 · Dependencies 5

Make owner checks reusable across domain modules.

- [ ] Derive identity from the session and scope queries and nested references by default
- [ ] Verify database restrictions using the runtime role
- [ ] Provide two-user tests for lists, direct access, writes and deletes for each module to extend

## 7. Validate API inputs and monitor failures safely

M1 · Size M · NFR-01 · Dependencies 1

Provide shared request handling for versioned endpoints.

- [ ] Use Zod, parameterized queries and safe output encoding with boundary tests
- [ ] Bound request costs and test throttling and recoverable errors
- [ ] Verify trace IDs and alerts exclude credentials, financial values and request bodies

## 8. Standardize USD amounts and local dates

M1 · Size M · FR-04 · Dependencies 1

Give every module the same money and date rules.

- [ ] Parse and store bounded integer cents and document percentage rounding
- [ ] Save a user time zone and test local month boundaries
- [ ] Test asset and debt signs, invalid dates and exact cent arithmetic

## 9. Build responsive navigation and quick entry

M1 · Size M · FR-20 · Dependencies 1

Make core pages reachable on phones and desktops.

- [ ] Use an original persistent sidebar with all seven primary pages and secondary Settings
- [ ] Provide Home, Activity, Budget and More on mobile with quick transaction access
- [ ] Check focus, keyboard operation and narrow layouts

## 10. Manage accounts and dated opening balances

M1 · Size L · FR-03 · Dependencies 6,7,8,9

Create, list, inspect and edit multiple accounts.

- [ ] Support checking, savings, cash, investment, credit card and loan with display names
- [ ] Show assets and amounts owed distinctly and derive balances from openings plus posted entries
- [ ] Test historical opening dates and foreign account IDs

## 11. Reconcile balances and archive accounts

M1 · Size M · FR-04/03 · Dependencies 10

Let users correct discrepancies while retaining account history.

- [ ] Record dated adjustments including manual investment and loan updates
- [ ] Require reconciliation before archive and reject new activity afterward
- [ ] Verify a $50 adjustment changes balance only and archived history remains available

## 12. Organize categories and groups

M2 · Size M · FR-08 · Dependencies 6,7,9

Start each workspace with defaults and allow custom categories and groups.

- [ ] Support one grouping level and distinguish income and expense categories
- [ ] Define archive and reclassification rules that preserve past records
- [ ] Test invalid nesting and cross-workspace references

## 13. Record and correct income and expenses

M2 · Size L · FR-05 · Dependencies 10,12

Connect quick entry to a form for creating, editing and deleting posted activity.

- [ ] Validate owned active account, effective date, amount and one compatible category
- [ ] Expose explicit adjustments through the ledger and keep them outside cash flow
- [ ] Test backdated changes against current and historical balances

## 14. Apply refunds to the original spending category

M2 · Size M · FR-05 · Dependencies 13

Document linkage and effective-date rules for refunds.

- [ ] Support entering and correcting partial refunds without increasing income
- [ ] Test a $100 purchase with a $30 refund yields $70 spending
- [ ] Verify a later-month refund and edits to the original purchase

## 15. Keep transfers and card payments in sync

M2 · Size L · FR-05 · Dependencies 13

Manage both sides of a transfer as a single action.

- [ ] Create, edit and delete linked entries atomically across distinct owned active accounts
- [ ] Simulate a failed second write and verify rollback
- [ ] Verify a $100 card payment changes both balances with zero spending and zero net worth change

## 16. Search and filter transaction history

M2 · Size M · FR-06 · Dependencies 13

Build a central activity list with server-side pagination.

- [ ] Search merchant or description and combine date, account, category and type filters
- [ ] Sort by amount or date with stable page boundaries
- [ ] Open create, edit and delete actions and refresh results after changes

## 17. Categorize selected transactions together

M2 · Size M · FR-06 · Dependencies 16

Let users review a selection and apply a category in one action.

- [ ] Validate ownership and compatibility for every selected record
- [ ] Protect transfer pairs and explain ineligible rows
- [ ] Test mixed-owner selections and refresh affected totals

## 18. Map CSV columns and preview transactions

M2 · Size L · FR-07 · Dependencies 13

Let users inspect normalized rows before saving anything.

- [ ] Set file, row and parsing limits and clean up temporary uploads
- [ ] Map date, amount, description, target account and optional category with sign preview
- [ ] Show row errors safely and test malformed and oversized files

## 19. Review duplicates and confirm imports safely

M2 · Size L · FR-07 · Dependencies 18,14,15

Let users choose which valid rows to post.

- [ ] Flag duplicates and allow explicit overrides for legitimate repeat purchases
- [ ] Document repeat imports and resolve unpaired transfers and refunds before posting
- [ ] Show progress and error counts and test concurrent retries produce one committed result

## 20. Create a monthly spending plan

M2 · Size M · FR-09 · Dependencies 12,8

Let users select a local calendar month and set category limits.

- [ ] Offer starter categories with blank limits and optional expected income
- [ ] Save and revise limits per workspace and month
- [ ] Test blank versus zero values and month boundaries

## 21. Compare actual spending with monthly limits

M2 · Size M · FR-09/10 · Dependencies 20,14,15

Show how much of each limit remains using posted activity.

- [ ] Display net spending, remaining amounts and utilization with zero or missing limits marked N/A
- [ ] Allow overspending and show negative remaining amounts with text cues
- [ ] Show total remaining separately from expected income less limits, with N/A for missing income

## 22. Copy limits into the next month

M2 · Size S · FR-10 · Dependencies 20

Offer an explicit copy action from the previous plan.

- [ ] Copy only spending limits and handle existing destination values explicitly
- [ ] Verify December to January and calculate usage solely from destination activity

## 23. Guide first-time users to a working budget

M2 · Size M · FR-02 · Dependencies 13,19,20

Offer optional setup with a first overview of balances and spending.

- [ ] Link account creation, entry or import, budget creation and Overview
- [ ] Allow skipping and revisiting each step with actionable empty states
- [ ] Exercise both guided and resumed setup in Playwright

## 24. Track savings goals and contributions

M3 · Size M · FR-12 · Dependencies 10

Set a positive target with an optional deadline and linked account.

- [ ] Record contributions and define how to correct or withdraw allocations
- [ ] Show progress above 100% and warn when combined allocations exceed the linked balance
- [ ] Verify allocations leave assets, income and spending unchanged

## 25. Schedule recurring income and bills

M3 · Size M · FR-13 · Dependencies 13

Create, edit, pause and stop recurring plans.

- [ ] Specify calendar rules for short months and schedule edits
- [ ] List upcoming occurrences with stable identities and local dates
- [ ] Test that plans alone never change posted totals

## 26. Confirm each recurring occurrence once

M3 · Size M · FR-13 · Dependencies 25

Let users post an occurrence or match an existing transaction.

- [ ] Validate the owned schedule, occurrence and matching transaction
- [ ] Commit the association and any new entry atomically
- [ ] Test simultaneous confirmations, retries and failure recovery for a single expense

## 27. Chart net worth and account balance history

M3 · Size M · FR-14 · Dependencies 15,14,11

Reconstruct positions for a selected period from dated openings and posted changes.

- [ ] Subtract liabilities once and preserve closed account history
- [ ] Define how incomplete history appears and distinguish unavailable values from zero
- [ ] Show USD, dates and accessible chart data and test backdated corrections

## 28. Report cash flow, spending and budget comparisons

M3 · Size M · FR-14 · Dependencies 21

Let users review a selected period with explicit dates and USD units.

- [ ] Compare actual income and net expenses and group spending by category
- [ ] Show budget versus actual and cash-flow savings rate with N/A for nonpositive income
- [ ] Test refunds, excluded transfers, historical edits and accessible table equivalents

## 29. Write and review the six Learn topics

M3 · Size M · FR-16 · Dependencies -

Prepare concise articles with practical examples for young adults.

- [ ] Cover budgeting, emergency savings, credit cards, debt management, investing basics and goal setting
- [ ] Define unfamiliar terms and keep guidance neutral and general
- [ ] Record sources, review dates and accuracy sign-off separately from user records

## 30. Browse and search Learn articles

M3 · Size S · FR-16 · Dependencies 29

Make reviewed content discoverable from Learn.

- [ ] Browse by topic and search titles and article text
- [ ] Open a direct article link and recover from empty results

## 31. Show contextual tips with dismissal controls

M3 · Size M · FR-15 · Dependencies 21

Help users interpret budget thresholds while they work.

- [ ] Configure topic, message, trigger, priority, frequency and optional article link
- [ ] Show a reviewed actionable tip near a limit and support dismissal
- [ ] Test threshold boundaries and per-user suppression across visits and month changes

## 32. Combine budget and upcoming payment notices

M3 · Size M · FR-17 · Dependencies 25,31

Provide quiet in-app reminders that link to the relevant activity.

- [ ] Show upcoming occurrences and category thresholds with dates or amounts
- [ ] Combine overlapping tips and reminders without blocking entry
- [ ] Test that paused, confirmed and redundant notices disappear

## 33. Complete the financial overview

M3 · Size L · FR-11 · Dependencies 23,24,26,27,28,32

Bring monthly activity and current balances together on the first screen.

- [ ] Show net worth, income, expenses, cash flow and budget progress using shared calculations
- [ ] Include recent activity, goals, upcoming items and relevant insights with links
- [ ] Label periods, handle missing data and test refresh after edits

## 34. Download a private CSV export from Settings

M4 · Size M · FR-18 · Dependencies 6,7,15

Let users confirm and download their own records.

- [ ] Specify dataset coverage, columns, encoding and date and amount formats
- [ ] Limit download access and lifetime and neutralize spreadsheet formulas while preserving negative amounts
- [ ] Test two workspaces, expired downloads and temporary cleanup

## 35. Delete a workspace and revoke access

M4 · Size L · FR-18 · Dependencies 6,2

Explain retention and backup expiry before explicit confirmation in Settings.

- [ ] Block access immediately and revoke sessions
- [ ] Remove owned data and coordinate identity and temporary file cleanup with retry support
- [ ] Test interrupted deletion, cross-user denial and minimal audit metadata

## 36. Explore a fictional demo before registration

M4 · Size M · FR-19 · Dependencies 33

Provide a clearly labeled sample workspace with realistic synthetic activity.

- [ ] Keep demo reads and edits isolated from real identities and data
- [ ] Define reset behavior and verify registration starts a private workspace
- [ ] Test direct attempts to reference production records

## 37. Restore backups while respecting deletions

M4 · Size M · NFR-06 · Dependencies 35

Document recovery time and data loss targets and backup expiry.

- [ ] Restrict and encrypt backups and practice restoration with synthetic records
- [ ] Prevent deleted workspaces from returning during recovery
- [ ] Record elapsed time and reconcile restored totals against fixtures

## 38. Measure dashboard and API performance at 10,000 transactions

M4 · Size M · NFR-03/04/05 · Dependencies 33

Define representative load, device, network and production-like test conditions.

- [ ] Measure dashboard usability within 2.5 seconds and standard API p95 at or below 500 ms
- [ ] Exercise pagination, search, filters and edits with 10,000 records per user
- [ ] Record import progress and bulk timings separately and retest bottlenecks

## 39. Verify mobile and desktop accessibility

M4 · Size M · FR-20 · Dependencies 33,36

Review core workflows against WCAG 2.2 AA.

- [ ] Run automated checks and manual keyboard and screen-reader journeys
- [ ] Check focus, labels, contrast, non-color cues, chart alternatives and horizontal overflow
- [ ] Fix failures and attach retest results across viewport sizes

## 40. Verify financial totals across workflows

M4 · Size M · NFR-06 · Dependencies 33,19

Run reproducible fixtures through the API and compare every affected view.

- [ ] Cover all PRD section 6 examples including cents, refund, payment, adjustment and repeat confirmation
- [ ] Exercise rollback, import retries and historical edits across month boundaries
- [ ] Require all critical scenarios to pass in CI

## 41. Verify security controls across the release

M4 · Size L · FR-21 · Dependencies 34,35,36

Map a dated ASVS Level 2 version to SEC-01 through SEC-16 with evidence and justified exclusions.

- [ ] Extend two-user checks to all operations including nested IDs, batches, exports and deletion
- [ ] Review threat model, provider configuration, logs, abuse limits and CI findings
- [ ] Resolve critical and high findings and track approved exceptions for lower risks

## 42. Rehearse deployment, rollback and incident response

M4 · Size M · NFR-07 · Dependencies 2,3

Write operating instructions and assign incident contacts.

- [ ] Exercise deployment and migration rollback in staging
- [ ] Simulate an alert through containment, investigation, recovery and communication
- [ ] Record outcomes, owners and follow-up fixes

## 43. Test first-use journeys with students and young adults

M4 · Size M · FR-02 · Dependencies 33,30

Recruit representative participants and document sample, consent and task rubrics.

- [ ] Time first budget under five minutes and entry under 30 seconds with setup measured separately
- [ ] Compare completion and dashboard comprehension to 80% each and tip usefulness to 70%
- [ ] Record skipped steps and gaps without collecting financial payloads

## 44. Review V1 release evidence and record the decision

M4 · Size S · NFR-08 · Dependencies 37,38,39,40,41,42,43

Use the PRD section 10 checklist to decide readiness.

- [ ] Link evidence for all 21 requirements, eight quality targets and security controls
- [ ] Verify content review, demo isolation, recovery, CI and code review
- [ ] Record outstanding gaps, usability tradeoffs and the release decision for stakeholders
