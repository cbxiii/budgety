# Budgety design language

Budgety is a calm monthly ledger for students and young adults. Optimize for quick phone checks and detailed desktop reviews. Use the [glossary](docs/GLOSSARY.md) for financial terms.

## Reading order

Lead Overview with the bold amount left in the selected month’s plan. Subtract spending after refunds from category limits and explain the calculation in a disclosure. Show positive cash flow in words. Keep the historical chart in Reports. Keep balances and net worth separate. For an exceeded limit lead with “$24 over”, then “$224 spent of $200”. Let people inspect activity and edit limits. Use short, neutral guidance beside the figure and longer lessons in Learn.

## Shared patterns

- Use the global CSS palette. Pair forest ink and warm paper with mint selections and green actions. Keep the category palette in page.tsx consistent across views. Pair warning colors with words and signed amounts.
- Use Bricolage Grotesque for headings and totals and Source Sans 3 for body copy with tabular digits. Give Overview a warm paper total, chili-red disclosure and ruled lists. Set supporting text at 13–14px, rows at 15px, section titles at 19px and page titles at 26–32px. Reserve the largest figure for the primary total. Align amounts to the right.
- Group rows with fine rules, 16–26px panel padding and 16px corners. Use the same icon, name and amount order across lists.
- Above 760px show all nine destinations in the sidebar. On phones pin Overview, Transactions, Budget and More below the content. Put the other six destinations in More. Keep Add transaction in the header on both frequent screens.
- Use labeled controls, visible keyboard focus and touch targets of at least 44px for navigation. Check at 320px and desktop with long amounts, zero limits and overspending.
