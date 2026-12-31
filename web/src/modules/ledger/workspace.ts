import { db } from "@/lib/db";
import { jsonCents } from "./domain";
import type { Prisma } from "@/generated/prisma/client";

export async function snapshot(ownerId: string) {
  const w = await db.workspace.findUniqueOrThrow({
    where: { ownerId },
    include: {
      accounts: { orderBy: { id: "asc" } },
      categories: {
        orderBy: [{ kind: "asc" }, { name: "asc" }, { id: "asc" }],
      },
      transactions: {
        include: { entries: true },
        orderBy: [{ effectiveDate: "desc" }, { id: "asc" }],
      },
      budgets: { include: { limits: true } },
    },
  });
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: w.timeZone,
  }).format(new Date());
  const categories = [
    ...w.categories.filter((c) => c.kind === "EXPENSE"),
    ...w.categories.filter((c) => c.kind === "INCOME"),
  ];
  const expenses = categories.filter((c) => c.kind === "EXPENSE");
  const accounts = w.accounts.map((a) => ({
    id: a.id,
    name: a.name,
    opening: a.openingDate.toISOString().slice(0, 10),
    balance: jsonCents(a.openingCents),
    archived: !!a.archivedAt,
  }));
  const limits: Record<string, number[]> = {};
  for (const b of w.budgets)
    limits[b.month.toISOString().slice(0, 7)] = expenses.map((c) =>
      jsonCents(
        b.limits.find((l) => l.categoryId === c.id)?.limitCents ?? BigInt(0),
      ),
    );
  const entries = w.transactions.map((t) => {
    const source =
      t.entries.find((e) => e.deltaCents < BigInt(0)) ?? t.entries[0];
    return {
      id: t.id,
      revision: t.revision,
      name: t.description || t.merchant || t.kind,
      date: t.effectiveDate.toISOString().slice(0, 10),
      amount: jsonCents(t.amountCents),
      type: t.kind[0] + t.kind.slice(1).toLowerCase(),
      category: categories.findIndex((c) => c.id === t.categoryId),
      account: accounts.findIndex((a) => a.id === source.accountId),
      to: accounts.findIndex(
        (a) =>
          a.id === t.entries.find((e) => e.deltaCents > BigInt(0))?.accountId,
      ),
      changes: t.entries.map((e) => ({
        id: e.accountId,
        delta: jsonCents(e.deltaCents),
      })),
    };
  });
  return {
    needsSetup: !w.setupDismissedAt && !accounts.length,
    today,
    accounts,
    entries,
    limits,
    categories: categories.map((c) => ({
      id: c.id,
      name: c.name,
      kind: c.kind,
    })),
    expenseCount: expenses.length,
  };
}
export type Data = Awaited<ReturnType<typeof snapshot>>;

export async function saveLimits(
  tx: Prisma.TransactionClient,
  ownerId: string,
  month: string,
  values: Record<string, number>,
  previous: number[] | null,
) {
  if (!/^\d{4}-(0[1-9]|1[012])$/.test(month)) throw Error();
  const { id: workspaceId } = await tx.workspace.findUniqueOrThrow({
    where: { ownerId },
  });
  await tx.$queryRaw`SELECT id FROM "Workspace" WHERE id = ${workspaceId} FOR UPDATE`;
  const categories = await tx.category.findMany({
    where: { workspaceId, kind: "EXPENSE" },
    orderBy: [{ name: "asc" }, { id: "asc" }],
  });
  const key = { workspaceId, month: new Date(month + "-01T00:00:00Z") };
  const old = await tx.monthlyBudget.findUnique({
    where: { workspaceId_month: key },
    include: { limits: true },
  });
  const current = old
    ? categories.map((c) =>
        jsonCents(
          old.limits.find((l) => l.categoryId === c.id)?.limitCents ??
            BigInt(0),
        ),
      )
    : null;
  if (
    JSON.stringify(current) !== JSON.stringify(previous) ||
    !categories.length ||
    categories.length !== Object.keys(values).length
  )
    throw Error();
  const budget = old ?? (await tx.monthlyBudget.create({ data: key }));
  for (const { id: categoryId } of categories) {
    const limitCents = values[categoryId];
    if (
      !Number.isSafeInteger(limitCents) ||
      limitCents < 0 ||
      limitCents > 9999999900
    )
      throw Error();
    const pair = { budgetId: budget.id, categoryId };
    await tx.budgetLimit.upsert({
      where: { budgetId_categoryId: pair },
      create: { workspaceId, ...pair, limitCents },
      update: { limitCents },
    });
  }
}
