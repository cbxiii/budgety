import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { input, allowed } from "../src/lib/guard";
import { protectedHandler } from "../src/lib/request";
import { db } from "../src/lib/db";
import { provision, store, revoke, subject } from "../src/lib/auth";
import { snapshot } from "../src/modules/ledger/workspace";
import { ledger } from "../src/modules/ledger/application";

test("request boundary", async () => {
  process.env.APP_BASE_URL = "https://budgety.test";
  const payload = {
    action: "Account",
    name: "Checking",
    amount: 0,
    date: "2026-01-01",
  };
  const request = (body: string, origin = process.env.APP_BASE_URL!) =>
    new Request("https://budgety.test/test", {
      method: "POST",
      headers: { origin, "Content-Type": "application/json" },
      body,
    });
  const handle = (owner: string | null, ok = true) =>
    protectedHandler(
      "write",
      input,
      async () => owner,
      async () => ok,
      async (id) => id,
    );
  const body = JSON.stringify(payload);
  assert.equal((await handle(null)(request(body))).status, 401);
  assert.equal(
    (await handle("a")(request(body, "https://foreign.test"))).status,
    403,
  );
  assert.equal((await handle("a")(request("{"))).status, 400);
  assert.equal((await handle("a")(request("x".repeat(65537)))).status, 413);
  assert.equal(
    (await handle("a")(request(JSON.stringify({ ...payload, owner: "b" }))))
      .status,
    422,
  );
  assert.equal(
    (await handle("a", false)(request(body))).headers.get("retry-after"),
    "60",
  );
  const res = await handle("a")(request(body));
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.deepEqual(await res.json(), { data: "a" });
});
test("provision, isolate and revoke", async (t) => {
  assert.equal(process.env.LEDGER_TEST_DATABASE, "disposable");
  const sub = randomUUID(),
    a = subject(sub),
    b = subject(randomUUID());
  t.after(async () => {
    await revoke(sub);
    await db.userIdentity.deleteMany({
      where: { providerUserId: { in: [a, b] } },
    });
    await db.$executeRaw`DELETE FROM "RequestWindow" WHERE bucket=${JSON.stringify([a, "bulk"])}`;
    await db.$disconnect();
  });
  const [one, again, two] = await Promise.all([
    provision(a),
    provision(a),
    provision(b),
  ]);
  assert.equal(one, again);
  assert.notEqual(one, two);
  assert.equal((await snapshot(two)).needsSetup, true);
  const firstBalance = {
    name: "Opening",
    openingCents: 0,
    openingDate: "2020-01-01",
    type: "CHECKING" as const,
  };
  const saves = await Promise.allSettled([
    ledger(two).saveAccount(firstBalance, undefined, true),
    ledger(two).saveAccount(firstBalance, undefined, true),
  ]);
  assert.equal(saves.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal((await snapshot(two)).needsSetup, false);
  const data = await snapshot(one);
  assert.equal(data.accounts.length, 0);
  assert.equal(data.expenseCount, 5);
  await ledger(one).saveAccount({
    name: "Private",
    openingCents: 0,
    openingDate: "2020-01-01",
    type: "CHECKING",
  });
  assert.equal((await snapshot(two)).accounts.length, 1);
  const [account] = (await snapshot(one)).accounts;
  const purchase = {
    kind: "EXPENSE" as const,
    amountCents: 125,
    accountId: account.id,
    effectiveDate: "2020-01-02",
    categoryId: data.categories[0].id,
    merchant: "Private",
  };
  const entry = await ledger(one).post(purchase);
  await assert.rejects(ledger(two).getTransaction(entry.id));
  await assert.rejects(ledger(two).remove(entry));
  await assert.rejects(ledger(two).post(purchase, entry));
  const otherAccount = await ledger(two).saveAccount({
    name: "Personal",
    openingCents: 0,
    openingDate: "2020-01-01",
    type: "CHECKING",
  });
  await assert.rejects(
    ledger(two).post({ ...purchase, accountId: otherAccount.id }),
  );
  assert.equal((await snapshot(two)).entries.length, 0);
  assert.equal((await snapshot(one)).entries.length, 1);
  for (let i = 0; i < 6; i++) assert.equal(await allowed(a, "bulk"), i < 5);
  const first = randomUUID(),
    second = randomUUID();
  assert.equal(await store.get(first), null);
  await store.set(first, sub, Math.floor(Date.now() / 1000));
  await store.set(second, sub, Math.floor(Date.now() / 1000));
  assert.ok(await store.get(first));
  await store.delete(first);
  assert.equal(await store.get(first), null);
  assert.ok(await store.get(second));
  await revoke(sub);
  assert.equal(await store.get(second), null);
  await store.set(first, sub, Math.floor(Date.now() / 1000));
  await db.$executeRaw`UPDATE "AppSession" SET idle=now() WHERE id=${first}`;
  assert.equal(await store.get(first), null);
});

test("verified owner and local student are separate", async (t) => {
  const { accessSlot, studentUid, studentEmail } =
    await import("../src/lib/firebase-admin");
  const original = { ...process.env };
  t.after(() => {
    process.env = original;
  });
  delete process.env.FIREBASE_AUTH_EMULATOR_HOST;
  process.env.EMAIL = "owner@example.test";
  assert.equal(accessSlot("u", "owner@example.test", false), null);
  assert.equal(accessSlot("u", "other@example.test", true), null);
  assert.equal(accessSlot("u", "OWNER@example.test", true), "owner");
  assert.equal(accessSlot(studentUid, studentEmail, true), null);
  process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "demo-budgety";
  process.env.DATABASE_URL = "postgresql://127.0.0.1/test";
  delete process.env.VERCEL;
  assert.equal(accessSlot(studentUid, studentEmail, true), "student");
  assert.equal(accessSlot("other", studentEmail, true), null);
  process.env.VERCEL = "1";
  assert.throws(() => accessSlot(studentUid, studentEmail, true));
});
