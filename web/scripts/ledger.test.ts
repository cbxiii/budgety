import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { db } from "../src/lib/db";
import { ledger } from "../src/modules/ledger/application";
import { spending, jsonCents, date } from "../src/modules/ledger/domain";

test("ledger invariants", async (t) => {
  checkDatabase();
  const create = () =>
    db.userIdentity.create({
      data: {
        providerUserId: "test-" + randomUUID(),
        workspace: { create: { name: "Fictional" } },
      },
      include: { workspace: true },
    });
  const user = await create();
  t.after(async () => {
    await db.userIdentity.delete({ where: { id: user.id } });
    await db.$disconnect();
  });
  const other = await create();
  t.after(async () => {
    await db.userIdentity.delete({ where: { id: other.id } });
  });
  const l = ledger(user.id);
  const input = {
    name: "Checking",
    type: "CHECKING",
    openingDate: "2024-12-01",
    openingCents: 30000,
  } as const;
  const a = await l.saveAccount(input);
  const card = await l.saveAccount({
    ...input,
    name: "Card",
    type: "CREDIT_CARD",
    openingCents: 15000,
  });
  const food = await l.saveCategory("Food", "EXPENSE", null);
  const groceries = await l.saveCategory("Groceries", "EXPENSE", null);
  const effectiveDate = "2024-12-10";
  const payment = {
    kind: "TRANSFER",
    sourceAccountId: a.id,
    destinationAccountId: card.id,
    effectiveDate,
    amountCents: 10000,
  } as const;
  const transfer = await l.post(payment);
  assert.equal(await l.balance(a.id), BigInt(20000));
  assert.equal(await l.balance(card.id), BigInt(5000));
  assert.equal(
    transfer.entries.reduce((n, e) => n + e.deltaCents, BigInt(0)),
    BigInt(0),
  );
  assert.equal(spending(transfer.kind, transfer.amountCents), BigInt(0));
  assert.equal((await l.list({ accountId: card.id })).items.length, 1);
  await assert.rejects(
    l.post({ ...payment, destinationAccountId: a.id }),
    /VALIDATION/,
  );
  await assert.rejects(ledger(other.id).balance(a.id), /NOT_FOUND/);
  // Force the destination insert to fail after the transaction header is written.
  // Only the disposable fixture's account is affected by this temporary constraint.
  assert.match(card.id, /^[a-z0-9]+$/);
  await db.$executeRawUnsafe(
    `ALTER TABLE "LedgerEntry" ADD CONSTRAINT "test_destination_failure" CHECK ("accountId" <> '${card.id}') NOT VALID`,
  );
  try {
    await assert.rejects(
      l.post(payment),
      /test_destination_failure|constraint/i,
    );
    assert.equal((await l.list()).items.length, 1);
    assert.equal((await l.getAccount(a.id)).revision, a.revision + 1);
    assert.equal(await l.balance(a.id), BigInt(20000));
  } finally {
    await db.$executeRaw`ALTER TABLE "LedgerEntry" DROP CONSTRAINT "test_destination_failure"`;
  }
  const foreign = await ledger(other.id).saveAccount(input);
  await assert.rejects(
    l.post({ ...payment, destinationAccountId: foreign.id }),
    /NOT_FOUND/,
  );
  await assert.rejects(
    db.ledgerEntry.create({
      data: {
        workspaceId: user.workspace!.id,
        accountId: foreign.id,
        transactionId: transfer.id,
        deltaCents: BigInt(1),
      },
    }),
    { code: "P2003" },
  );
  const purchase = {
    kind: "EXPENSE",
    amountCents: 10000,
    accountId: a.id,
    effectiveDate,
    categoryId: food.id,
    merchant: "Market",
  } as const;
  const expense = await l.post(purchase);
  const refund = await l.post({
    kind: "REFUND",
    amountCents: 3000,
    effectiveDate,
    accountId: a.id,
    originalExpenseId: expense.id,
  });
  assert.equal(
    spending(expense.kind, expense.amountCents) +
      spending(refund.kind, refund.amountCents),
    BigInt(7000),
  );
  await l.categorize([expense], groceries.id);
  assert.equal((await l.getTransaction(refund.id)).categoryId, groceries.id);
  await assert.rejects(
    l.categorize([await l.getTransaction(expense.id), transfer], food.id),
  );
  assert.equal((await l.getTransaction(expense.id)).categoryId, groceries.id);
  await assert.rejects(
    l.remove(await l.getTransaction(expense.id)),
    /CONFLICT/,
  );
  await l.post({
    kind: "REFUND",
    amountCents: 3000,
    effectiveDate: "2025-01-01",
    accountId: a.id,
    originalExpenseId: expense.id,
  });
  assert.equal(await l.balance(a.id, "2024-12-31"), BigInt(13000));
  assert.equal(await l.balance(a.id, "2025-01-01"), BigInt(16000));
  assert.equal(
    (await l.list({ from: "2025-01-01", kind: "REFUND" })).items.length,
    1,
  );
  assert.equal((await l.list({ search: "market" })).items.length, 1);
  const first = await l.list({ limit: 2 });
  const second = await l.list({ limit: 2, cursor: first.nextCursor! });
  assert.equal(
    new Set([...first.items, ...second.items].map((x) => x.id)).size,
    4,
  );
  await l.saveCategory("Food", "EXPENSE", null, food, true);
  await assert.rejects(l.post(purchase), /VALIDATION/);
  assert.equal(await l.balance(a.id, "2024-11-01"), null);
  await assert.rejects(
    l.post({
      ...purchase,
      categoryId: groceries.id,
      effectiveDate: "2024-11-01",
    }),
  );
  await l.saveAccount(
    { ...input, openingDate: "2024-11-01" },
    await l.getAccount(a.id),
  );
  const early = await l.post({
    ...purchase,
    categoryId: groceries.id,
    effectiveDate: "2024-11-01",
  });
  await assert.rejects(
    l.saveAccount(input, await l.getAccount(a.id)),
    /CONFLICT/,
  );
  await l.remove(early);
  const standalone = await l.post({
    kind: "REFUND",
    categoryId: groceries.id,
    accountId: a.id,
    amountCents: 75,
    effectiveDate,
  });
  assert.equal(standalone.originalExpenseId, null);
  assert.equal(standalone.categoryId, groceries.id);
  await l.remove(standalone);
  const rec = await l.reconcile(await l.getAccount(card.id), 10000);
  assert.equal(await l.balance(card.id), BigInt(10000));
  const adjustment = await l.getTransaction(rec.adjustmentId!);
  assert.equal(spending(adjustment.kind, adjustment.amountCents), BigInt(0));
  await assert.rejects(l.remove(adjustment), /CONFLICT/);
  const key = await l.getAccount(card.id);
  const results = await Promise.allSettled([
    l.setArchived(key, true),
    l.post(payment, transfer),
  ]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  if (!(await l.getAccount(card.id)).archivedAt) {
    await l.reconcile(await l.getAccount(card.id), 10000);
    await l.setArchived(await l.getAccount(card.id), true);
  }
  const latest = await l.getTransaction(transfer.id);
  await assert.rejects(l.remove(latest), /CONFLICT/);
  await l.setArchived(await l.getAccount(card.id), false);
  const edits = await Promise.allSettled([
    l.post({ ...payment, amountCents: 200 }, latest),
    l.post({ ...payment, amountCents: 300 }, latest),
  ]);
  assert.equal(edits.filter((e) => e.status === "fulfilled").length, 1);
  await l.remove(await l.getTransaction(latest.id));
  assert.equal(await l.balance(card.id), BigInt(20000));
  assert.throws(() => date("2024-02-30"));
  assert.throws(() => jsonCents(BigInt(Number.MAX_SAFE_INTEGER) + BigInt(1)));
});
function checkDatabase() {
  assert.equal(
    process.env.LEDGER_TEST_DATABASE,
    "disposable",
    "Use a disposable migrated database with LEDGER_TEST_DATABASE=disposable",
  );
  assert.notEqual(process.env.NODE_ENV, "production");
}
