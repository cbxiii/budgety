import "dotenv/config";
import { Client } from "pg";
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";

const url = new URL(process.env.DATABASE_URL!);
assert(
  process.env.UPGRADE_TEST_DATABASE === "disposable" &&
    ["localhost", "127.0.0.1"].includes(url.hostname) &&
    url.pathname === "/budgety_upgrade",
  "Expected disposable budgety_upgrade on loopback",
);
const db = new Client({ connectionString: url.href });
const file = process.env.UPGRADE_SNAPSHOT!;
const owners =
  'SELECT u.id,u."providerUserId",w.id AS workspace,w.name FROM "UserIdentity" u JOIN "Workspace" w ON w."ownerId"=u.id ORDER BY u.id';
const ledger =
  'SELECT a.id,a."workspaceId",a."openingCents",t.id AS tx,t."amountCents",e."deltaCents",a."openingCents"+e."deltaCents" AS balance FROM "Account" a JOIN "LedgerEntry" e ON e."accountId"=a.id AND e."workspaceId"=a."workspaceId" JOIN "LedgerTransaction" t ON t.id=e."transactionId" AND t."workspaceId"=a."workspaceId" ORDER BY a.id';

async function addLedger() {
  for (const id of ["one", "two"]) {
    const amount = id === "one" ? 123 : 456;
    await db.query(
      `INSERT INTO "Account" (id,"workspaceId",name,type,"openingDate","openingCents","updatedAt") VALUES ($1,$1,'Fixture','CHECKING',CURRENT_DATE,1000,now())`,
      [id],
    );
    await db.query(
      `INSERT INTO "LedgerTransaction" (id,"workspaceId",kind,"effectiveDate","amountCents","updatedAt") VALUES ($1,$1,'ADJUSTMENT',CURRENT_DATE,$2,now())`,
      [id, amount],
    );
    await db.query(
      `INSERT INTO "LedgerEntry" (id,"workspaceId","accountId","transactionId","deltaCents","updatedAt") VALUES ($1,$1,$1,$1,$2,now())`,
      [id, amount],
    );
  }
}
async function run() {
  await db.connect();
  try {
    if (process.argv[2] === "fixture") {
      for (const id of ["one", "two"]) {
        await db.query(
          'INSERT INTO "UserIdentity" (id,"providerUserId","updatedAt") VALUES ($1,$1,now())',
          [id],
        );
        await db.query(
          'INSERT INTO "Workspace" (id,"ownerId",name,"updatedAt") VALUES ($1,$1,$1,now())',
          [id],
        );
      }
      const hasLedger = (
        await db.query(`SELECT to_regclass('"LedgerEntry"') AS relation`)
      ).rows[0].relation;
      if (hasLedger) await addLedger();
      writeFileSync(
        file,
        JSON.stringify({
          owners: (await db.query(owners)).rows,
          ledger: hasLedger ? (await db.query(ledger)).rows : null,
        }),
        { flag: "wx" },
      );
    } else {
      assert.equal(process.argv[2], "verify");
      const expected = JSON.parse(readFileSync(file, "utf8"));
      assert.equal(expected.owners.length, 2);
      assert.deepEqual((await db.query(owners)).rows, expected.owners);
      if (!expected.ledger) await addLedger();
      const rows = (await db.query(ledger)).rows;
      if (expected.ledger) assert.deepEqual(rows, expected.ledger);
      assert.deepEqual(
        rows.map((row) => row.balance),
        ["1123", "1456"],
      );
    }
  } finally {
    await db.end();
  }
}
void run();
