import { Client } from "pg";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { writeFileSync, readFileSync } from "node:fs";

async function run() {
  const url = new URL(process.env.DIRECT_URL!);
  assert(
    url.hostname === process.env.EXPECTED_DB_HOST &&
      url.hostname !== process.env.PRODUCTION_HOST &&
      url.hostname.endsWith(".neon.tech"),
  );
  assert.equal(url.searchParams.get("sslmode"), "verify-full");
  const db = new Client({ connectionString: url.href });
  await db.connect();
  try {
    await db.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const snapshot =
      await db.query(`SELECT w.id,w.name,w."ownerId",a.id AS account,
 a."openingCents"+coalesce(sum(e."deltaCents"),0) AS balance,count(e.id) AS entries,
 (SELECT count(*) FROM "LedgerTransaction") AS transactions
 FROM "Workspace" w JOIN "Account" a ON a."workspaceId"=w.id
 LEFT JOIN "LedgerEntry" e ON e."accountId"=a.id
 GROUP BY w.id,a.id ORDER BY w.id,a.id`);
    assert(
      snapshot.rows.length > 0 && Number(snapshot.rows[0].transactions) > 0,
    );
    const digest = createHash("sha256")
      .update(JSON.stringify(snapshot.rows))
      .digest("hex");
    const file = process.env.RUNNER_TEMP + "/snapshot";
    if (process.argv[2] === "record") {
      writeFileSync(file, digest, { flag: "wx" });
      const point = (await db.query("select clock_timestamp() as point"))
        .rows[0].point;
      writeFileSync(
        process.env.GITHUB_ENV!,
        "RESTORE_TIMESTAMP=" + point.toISOString() + "\n",
        { flag: "a" },
      );
    } else {
      assert.equal(digest, readFileSync(file, "utf8"));
      console.log(
        "Verified ownership, balances and counts across",
        snapshot.rowCount,
        "fictional accounts.",
      );
    }
    await db.query("COMMIT");
  } finally {
    await db.end();
  }
}
run().catch(() => {
  console.error("Preview recovery verification failed");
  process.exitCode = 1;
});
