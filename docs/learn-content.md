# Learn content review register

The six initial articles live in [`web/src/content/learn.ts`](../web/src/content/learn.ts), separate from user workspaces and financial records. Each article includes its sources and source-check date. Its accuracy sign-off is pending until a human content reviewer records a name and date in the article metadata.

| Topic | Article | Source check | Accuracy sign-off |
|---|---|---|---|
| Budgeting | Make a budget that fits your life | 2026-12-24 | Pending |
| Savings and emergency funds | Start an emergency savings buffer | 2026-12-24 | Pending |
| Credit and credit cards | Understand how credit cards work | 2026-12-24 | Pending |
| Debt management | Make a debt payoff plan you can review | 2026-12-24 | Pending |
| Investing fundamentals | Investing basics: risk, time, and diversification | 2026-12-24 | Pending |
| Goal setting | Turn a goal into a savings plan | 2026-12-24 | Pending |

## Sign-off process

1. Check the linked source pages and verify that each factual explanation and example remains accurate.
2. Check definitions, tone, accessibility, and that the article does not read as individualized financial, tax, or investment advice.
3. Record `accuracySignoff: "approved"`, the reviewer in `signedOffBy`, and the review date in `signedOffAt` only after review is complete. Otherwise keep the draft pending.
4. Recheck sources at least annually and sooner when a cited page or relevant rule changes. Update `sourceCheckedAt` and the table when a source check occurs.

The date in `sourceCheckedAt` records the source check. It is not an accuracy approval. User data must never be used to store editorial review state.
