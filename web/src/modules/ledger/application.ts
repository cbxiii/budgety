import { db } from "@/lib/db";
import type {
  Prisma,
  AccountType,
  CategoryKind,
  Account,
  TransactionKind,
} from "@/generated/prisma/client";
import { check, cents, date, sign, entries, type Posting } from "./domain";

type Tx = Prisma.TransactionClient;
type Selection = { id: string; revision: number };
type AccountInput = {
  name: string;
  type: AccountType;
  openingDate: string;
  openingCents: number;
};
const next = { increment: 1 };
function current(row: { revision: number }, expected: number) {
  check(row.revision === expected, "CONFLICT");
}
function found<T>(row: T | null): T {
  check(row, "NOT_FOUND");
  return row;
}
function label(value: string) {
  check(value.trim().length > 0 && value.length <= 100);
  return value.trim();
}

// The caller supplies the verified identity, never a workspace from a request.
export function ledger(ownerId: string) {
  async function run<T>(
    operation: (tx: Tx, workspaceId: string, today: Date) => Promise<T>,
  ) {
    return db.$transaction(async (tx) => {
      // Serialize a workspace's operations before reading revisions or linked entries.
      const [workspace] = await tx.$queryRaw<
        { id: string; timeZone: string }[]
      >`SELECT id, "timeZone" FROM "Workspace" WHERE "ownerId" = ${ownerId} FOR UPDATE`;
      check(workspace, "NOT_FOUND");
      const today = date(
        new Intl.DateTimeFormat("sv-SE", {
          timeZone: workspace.timeZone,
        }).format(new Date()),
      );
      return operation(tx, workspace.id, today);
    });
  }
  async function account(tx: Tx, workspaceId: string, id: string) {
    return found(await tx.account.findFirst({ where: { workspaceId, id } }));
  }
  async function balance(tx: Tx, a: Account, asOf: Date) {
    if (asOf < a.openingDate) return null;
    const totals = await tx.ledgerEntry.aggregate({
      where: {
        workspaceId: a.workspaceId,
        accountId: a.id,
        transaction: { effectiveDate: { lte: asOf } },
      },
      _sum: { deltaCents: true },
    });
    return (
      (a.openingCents + (totals._sum.deltaCents ?? BigInt(0))) *
      BigInt(sign(a.type))
    );
  }
  async function category(
    tx: Tx,
    workspaceId: string,
    id: string,
    kind: CategoryKind,
  ) {
    const row = found(
      await tx.category.findFirst({ where: { workspaceId, id } }),
    );
    check(row.kind === kind && !row.archivedAt);
  }
  async function touch(tx: Tx, workspaceId: string, ids: string[]) {
    const distinct = [...new Set(ids)];
    const result = await tx.account.updateMany({
      where: { workspaceId, id: { in: distinct }, archivedAt: null },
      data: { revision: next },
    });
    check(result.count === distinct.length, "CONFLICT");
  }
  async function existing(tx: Tx, workspaceId: string, key: Selection) {
    const row = found(
      await tx.ledgerTransaction.findFirst({
        where: { workspaceId, id: key.id },
        include: {
          entries: true,
          reconciliation: true,
          refunds: { select: { effectiveDate: true } },
        },
      }),
    );
    current(row, key.revision);
    check(!row.reconciliation, "CONFLICT");
    return row;
  }
  async function recategorizeRefunds(
    tx: Tx,
    workspaceId: string,
    expenseId: string,
    categoryId: string,
  ) {
    const linked = await tx.ledgerTransaction.findMany({
      where: { workspaceId, originalExpenseId: expenseId },
      include: { entries: true },
    });
    if (!linked.length) return;
    await touch(
      tx,
      workspaceId,
      linked.flatMap((r) => r.entries.map((e) => e.accountId)),
    );
    await tx.ledgerTransaction.updateMany({
      where: { workspaceId, originalExpenseId: expenseId },
      data: { categoryId, revision: next },
    });
  }
  async function post(
    tx: Tx,
    workspaceId: string,
    today: Date,
    input: Posting,
    key?: Selection,
  ) {
    const old = key ? await existing(tx, workspaceId, key) : null;
    const effectiveDate = date(input.effectiveDate);
    check(effectiveDate <= today);
    check(
      (input.merchant?.length ?? 0) <= 150 &&
        (input.description?.length ?? 0) <= 500,
    );
    const first = await account(
      tx,
      workspaceId,
      input.kind === "TRANSFER" ? input.sourceAccountId : input.accountId,
    );
    const changes = entries(input, first.type);
    for (const change of changes) {
      const a =
        change.accountId === first.id
          ? first
          : await account(tx, workspaceId, change.accountId);
      check(a.openingDate <= effectiveDate);
    }
    let categoryId = "categoryId" in input ? input.categoryId : null;
    const originalExpenseId =
      input.kind === "REFUND" ? input.originalExpenseId : null;
    check(
      originalExpenseId === undefined ||
        originalExpenseId === null ||
        originalExpenseId.length > 0,
    );
    if (originalExpenseId) {
      check(!categoryId);
      const purchase = found(
        await tx.ledgerTransaction.findFirst({
          where: { workspaceId, id: originalExpenseId },
        }),
      );
      check(
        purchase.kind === "EXPENSE" &&
          purchase.effectiveDate <= effectiveDate &&
          purchase.id !== old?.id,
      );
      categoryId = purchase.categoryId;
    }
    if (
      input.kind === "EXPENSE" ||
      input.kind === "INCOME" ||
      input.kind === "REFUND"
    ) {
      check(categoryId);
      if (
        !originalExpenseId &&
        (old?.categoryId !== categoryId || old?.kind !== input.kind)
      )
        await category(
          tx,
          workspaceId,
          categoryId,
          input.kind === "INCOME" ? "INCOME" : "EXPENSE",
        );
    }
    if (old?.refunds.length) {
      check(
        input.kind === "EXPENSE" &&
          old.refunds.every((r) => r.effectiveDate >= effectiveDate),
        "CONFLICT",
      );
      if (categoryId !== old.categoryId)
        await recategorizeRefunds(tx, workspaceId, old.id, categoryId!);
    }
    await touch(
      tx,
      workspaceId,
      [...changes, ...(old?.entries ?? [])].map((e) => e.accountId),
    );
    const data = {
      effectiveDate,
      kind: input.kind,
      amountCents: cents(input.amountCents),
      merchant: input.merchant ?? null,
      description: input.description ?? null,
      categoryId: categoryId ?? null,
      originalExpenseId: originalExpenseId ?? null,
    };
    const transaction = old
      ? await tx.ledgerTransaction.update({
          where: { workspaceId, id: old.id },
          data: { ...data, revision: next },
        })
      : await tx.ledgerTransaction.create({ data: { workspaceId, ...data } });
    if (old)
      await tx.ledgerEntry.deleteMany({
        where: { workspaceId, transactionId: old.id },
      });
    await tx.ledgerEntry.createMany({
      data: changes.map((change) => ({
        ...change,
        workspaceId,
        transactionId: transaction.id,
      })),
    });
    return { ...transaction, entries: changes };
  }
  return {
    getAccount: (id: string) => run((tx, w) => account(tx, w, id)),
    getTransaction: (id: string) =>
      run(async (tx, workspaceId) =>
        found(
          await tx.ledgerTransaction.findFirst({
            where: { workspaceId, id },
            include: { entries: true },
          }),
        ),
      ),
    listAccounts: () =>
      run((tx, workspaceId) =>
        tx.account.findMany({ where: { workspaceId }, orderBy: { id: "asc" } }),
      ),
    listCategories: () =>
      run((tx, workspaceId) =>
        tx.category.findMany({
          where: { workspaceId },
          orderBy: { id: "asc" },
        }),
      ),
    listGroups: () =>
      run((tx, workspaceId) =>
        tx.categoryGroup.findMany({
          where: { workspaceId },
          orderBy: { id: "asc" },
        }),
      ),
    list: (
      filter: {
        from?: string;
        to?: string;
        accountId?: string;
        categoryId?: string;
        kind?: TransactionKind;
        search?: string;
        sort?: "amount" | "date";
        order?: "asc" | "desc";
        limit?: number;
        cursor?: string;
      } = {},
    ) =>
      run(async (tx, workspaceId) => {
        const limit = filter.limit ?? 50;
        check(Number.isInteger(limit) && limit >= 1 && limit <= 100);
        const field =
          filter.sort === "amount" ? "amountCents" : "effectiveDate";
        const order = filter.order ?? "desc";
        const from = filter.from ? date(filter.from) : undefined;
        const to = filter.to ? date(filter.to) : undefined;
        check(!from || !to || from <= to);
        const query = filter.search?.replace(/[\%_]/g, "\$&");
        check(!query || query.length <= 150);
        const where: Prisma.LedgerTransactionWhereInput = {
          workspaceId,
          kind: filter.kind,
          categoryId: filter.categoryId,
          effectiveDate: { gte: from, lte: to },
          entries: filter.accountId
            ? { some: { accountId: filter.accountId } }
            : undefined,
          OR: query
            ? ["merchant", "description"].map((key) => ({
                [key]: { contains: query, mode: "insensitive" },
              }))
            : undefined,
        };
        let cursor;
        if (filter.cursor) {
          const id = Buffer.from(filter.cursor, "base64url").toString();
          check(
            await tx.ledgerTransaction.findFirst({
              where: { ...where, id },
              select: { id: true },
            }),
          );
          cursor = { id };
        }
        const rows = await tx.ledgerTransaction.findMany({
          where,
          orderBy: [{ [field]: order }, { id: order }],
          cursor,
          skip: cursor ? 1 : 0,
          take: limit + 1,
          include: { entries: true },
        });
        const items = rows.slice(0, limit);
        return {
          items,
          nextCursor:
            rows.length > limit
              ? Buffer.from(items[limit - 1].id).toString("base64url")
              : null,
        };
      }),
    saveAccount: (input: AccountInput, key?: Selection, first = false) =>
      run(async (tx, workspaceId, today) => {
        if (first)
          check(
            !(await tx.account.count({ where: { workspaceId } })),
            "CONFLICT",
          );
        const openingDate = date(input.openingDate);
        check(openingDate <= today);
        const data = {
          name: label(input.name),
          type: input.type,
          openingDate,
          openingCents: cents(input.openingCents) * BigInt(sign(input.type)),
        };
        if (!key) return tx.account.create({ data: { workspaceId, ...data } });
        const a = await account(tx, workspaceId, key.id);
        current(a, key.revision);
        check(!a.archivedAt && sign(a.type) === sign(input.type), "CONFLICT");
        check(
          !(await tx.ledgerEntry.count({
            where: {
              workspaceId,
              accountId: a.id,
              transaction: { effectiveDate: { lt: openingDate } },
            },
          })),
          "CONFLICT",
        );
        return tx.account.update({
          where: { workspaceId, id: a.id },
          data: { ...data, revision: next },
        });
      }),
    balance: (id: string, asOf?: string) =>
      run(async (tx, w, today) => {
        const day = asOf ? date(asOf) : today;
        check(day <= today);
        return balance(tx, await account(tx, w, id), day);
      }),
    reconcile: (key: Selection, observedCents: number, asOf?: string) =>
      run(async (tx, workspaceId, today) => {
        const a = await account(tx, workspaceId, key.id);
        current(a, key.revision);
        const day = asOf ? date(asOf) : today;
        const recorded = await balance(tx, a, day);
        check(!a.archivedAt && day <= today && recorded !== null);
        const observed = cents(observedCents);
        const diff = observed - recorded;
        const adjustment =
          diff === BigInt(0)
            ? null
            : await post(tx, workspaceId, today, {
                kind: "ADJUSTMENT",
                accountId: a.id,
                effectiveDate: day.toISOString().slice(0, 10),
                amountCents: Number(diff < 0 ? -diff : diff),
                direction: diff > 0 ? "increase" : "decrease",
              });
        if (!adjustment) await touch(tx, workspaceId, [a.id]);
        return tx.reconciliation.create({
          data: {
            workspaceId,
            accountId: a.id,
            asOf: day,
            observedCents: observed,
            accountRevision: a.revision + 1,
            adjustmentId: adjustment?.id,
          },
        });
      }),
    setArchived: (key: Selection, archive: boolean) =>
      run(async (tx, workspaceId, today) => {
        const a = await account(tx, workspaceId, key.id);
        current(a, key.revision);
        check(Boolean(a.archivedAt) !== archive, "CONFLICT");
        if (archive)
          check(
            await tx.reconciliation.count({
              where: {
                workspaceId,
                accountId: a.id,
                accountRevision: a.revision,
                asOf: today,
              },
            }),
            "CONFLICT",
          );
        return tx.account.update({
          where: { workspaceId, id: a.id },
          data: { archivedAt: archive ? new Date() : null, revision: next },
        });
      }),
    saveGroup: (name: string, key?: Selection, archive = false) =>
      run(async (tx, workspaceId) => {
        const data = {
          name: label(name),
          archivedAt: archive ? new Date() : null,
        };
        if (!key)
          return tx.categoryGroup.create({ data: { workspaceId, ...data } });
        current(
          found(
            await tx.categoryGroup.findFirst({
              where: { workspaceId, id: key.id },
            }),
          ),
          key.revision,
        );
        return tx.categoryGroup.update({
          where: { workspaceId, id: key.id },
          data: { ...data, revision: next },
        });
      }),
    saveCategory: (
      name: string,
      kind: CategoryKind,
      groupId: string | null,
      key?: Selection,
      archive = false,
    ) =>
      run(async (tx, workspaceId) => {
        const data = {
          name: label(name),
          kind,
          groupId,
          archivedAt: archive ? new Date() : null,
        };
        const old = key
          ? found(
              await tx.category.findFirst({
                where: { workspaceId, id: key.id },
              }),
            )
          : null;
        if (groupId && groupId !== old?.groupId)
          check(
            found(
              await tx.categoryGroup.findFirst({
                where: { workspaceId, id: groupId },
              }),
            ).archivedAt === null,
          );
        if (!old) return tx.category.create({ data: { ...data, workspaceId } });
        current(old, key!.revision);
        check(old.kind === kind);
        return tx.category.update({
          where: { workspaceId, id: old.id },
          data: { ...data, revision: next },
        });
      }),
    post: (input: Posting, key?: Selection) =>
      run((tx, w, today) => post(tx, w, today, input, key)),
    remove: (key: Selection) =>
      run(async (tx, workspaceId) => {
        const row = await existing(tx, workspaceId, key);
        check(!row.refunds.length, "CONFLICT");
        await touch(
          tx,
          workspaceId,
          row.entries.map((e) => e.accountId),
        );
        await tx.ledgerTransaction.delete({
          where: { workspaceId, id: row.id },
        });
      }),
    categorize: (keys: Selection[], categoryId: string) =>
      run(async (tx, w) => {
        check(
          keys.length > 0 &&
            keys.length <= 100 &&
            new Set(keys.map((k) => k.id)).size === keys.length,
        );
        for (const key of keys) {
          const row = await existing(tx, w, key);
          check(
            !row.originalExpenseId &&
              ["EXPENSE", "INCOME", "REFUND"].includes(row.kind),
          );
          await category(
            tx,
            w,
            categoryId,
            row.kind === "INCOME" ? "INCOME" : "EXPENSE",
          );
          await touch(
            tx,
            w,
            row.entries.map((e) => e.accountId),
          );
          await recategorizeRefunds(tx, w, row.id, categoryId);
          await tx.ledgerTransaction.update({
            where: { workspaceId: w, id: row.id },
            data: { categoryId, revision: next },
          });
        }
      }),
  };
}
