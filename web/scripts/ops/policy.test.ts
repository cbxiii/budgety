import test from "node:test";
import assert from "node:assert/strict";
import { checksum, automatic, history } from "./policy";
test("only additive, recognized statements qualify", () => {
  for (const sql of [
    'CREATE TABLE "Foo" ("id" TEXT NOT NULL, CONSTRAINT "Foo_pkey" PRIMARY KEY ("id"));',
    'ALTER TABLE "Account" ADD COLUMN "label" TEXT;',
    "CREATE TABLE thing (id INTEGER PRIMARY KEY); CREATE INDEX foo ON thing(id);",
  ])
    assert.equal(automatic(sql), true, sql);
  for (const sql of [
    "",
    "DROP TABLE foo;",
    "UPDATE foo SET x=1",
    "CREATE INDEX foo ON existing(id)",
    "ALTER TABLE foo ALTER COLUMN a TYPE bigint",
    "ALTER TABLE foo ADD COLUMN a TEXT NOT NULL",
    "ALTER TABLE foo ADD COLUMN a TEXT; DELETE FROM foo",
    "DO $$ BEGIN END $$",
  ])
    assert.equal(automatic(sql), false, sql);
});
test("history permits only intact prefixes", () => {
  const files = new Map([
    ["a", "first"],
    ["b", "second"],
  ]);
  const row = {
    migration_name: "a",
    checksum: checksum("first"),
    finished_at: new Date(),
    rolled_back_at: null,
  };
  assert.deepEqual(history(files, [row]).pending, ["b"]);
  assert.equal(history(files, [row]).issues.length, 0);
  for (const change of [
    { migration_name: "b" },
    { checksum: "bad" },
    { finished_at: null },
  ]) {
    assert.ok(history(files, [{ ...row, ...change }]).issues.length);
  }
});
