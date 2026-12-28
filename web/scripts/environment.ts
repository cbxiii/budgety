import "dotenv/config";
import assert from "node:assert/strict";
import { Client } from "pg";

async function verify() {
  const target = process.env.TARGET;
  assert(target === "production" || target === "preview");
  const url = new URL(process.env.DATABASE_URL!);
  const direct = process.env.EXPECTED_DB_HOST!;
  assert(
    direct.endsWith(".neon.tech") &&
      !direct.includes("-pooler.") &&
      direct !== process.env.OTHER_DB_HOST,
  );
  assert.equal(url.hostname, direct.replace(".", "-pooler."));
  assert.equal(url.searchParams.get("sslmode"), "verify-full");
  assert.equal(decodeURIComponent(url.username), "budgety_runtime");
  const db = new Client({ connectionString: url.href });
  await db.connect();
  try {
    const { rows } = await db.query(`SELECT current_user AS role,
 has_schema_privilege(current_user,'public','CREATE') AS ddl,
 has_database_privilege(current_user,current_database(),'CREATE') AS can_create,
 (SELECT ssl FROM pg_stat_ssl WHERE pid=pg_backend_pid()) AS tls,
 (SELECT count(*)::int FROM "UserIdentity") AS identities,
 (SELECT count(*)::int FROM "Workspace") AS workspaces`);
    const row = rows[0];
    assert.equal(row.role, "budgety_runtime");
    assert(row.tls && !row.ddl && !row.can_create);
    if (target === "production") {
      assert.equal(row.identities, 0);
      assert.equal(row.workspaces, 0);
    } else {
      assert.equal(row.identities, 1);
      assert.equal(row.workspaces, 1);
      assert.equal(
        (
          await db.query(
            `SELECT 1 FROM "UserIdentity" WHERE "providerUserId"='local-fictional-student' OR "ownerSlot"='student'`,
          )
        ).rowCount,
        1,
      );
    }
    console.log(target + " runtime verified");
  } finally {
    await db.end();
  }
}
verify().catch(() => {
  console.error("Environment identity, TLS, privileges or data check failed");
  process.exitCode = 1;
});
