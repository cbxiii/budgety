import { createHash } from "node:crypto";
export function checksum(sql: string) {
  return createHash("sha256").update(sql).digest("hex");
}
export function history(
  files: Map<string, string>,
  rows: {
    migration_name: string;
    checksum: string;
    finished_at: Date | null;
    rolled_back_at: Date | null;
  }[],
) {
  const applied = rows.filter((r) => !r.rolled_back_at);
  const names = [...files.keys()];
  const issues: string[] = [];
  for (const [i, row] of applied.entries()) {
    const name = row.migration_name;
    if (!row.finished_at) issues.push("failed migration");
    if (names[i] !== name) issues.push("divergent history");
    if (!files.has(name) || checksum(files.get(name)!) !== row.checksum)
      issues.push("checksum mismatch");
  }
  return {
    latest: applied.at(-1)?.migration_name ?? null,
    count: applied.length,
    pending: names.slice(applied.length),
    issues: [...new Set(issues)],
  };
}

// Recognize only a narrow SQL grammar. Any other statement needs review.
export function automatic(sql: string) {
  const id = '(?:"[A-Za-z_][A-Za-z_0-9]*"|[A-Za-z_][A-Za-z_0-9]*)';
  const type =
    "(?:TEXT|INTEGER|BIGINT|BOOLEAN|DATE|TIMESTAMP(?:\\\\(3\\\\))?|UUID|JSONB)";
  const tables = new Set<string>();
  const statements = sql
    .replace(/^\s*--[^\n]*/gm, "")
    .split(";")
    .map((s) => s.trim().replace(/\s+/g, " "))
    .filter(Boolean);
  if (!statements.length) return false;
  for (const s of statements) {
    const table = s.match(
      new RegExp("^CREATE TABLE (" + id + ") \\((.+)\\)$", "i"),
    );
    if (table) {
      const fields = table[2].split(",");
      if (
        !fields.every(
          (field) =>
            new RegExp(
              "^" + id + " " + type + "( NOT NULL)?( PRIMARY KEY)?$",
              "i",
            ).test(field.trim()) ||
            new RegExp(
              "^(CONSTRAINT " + id + " )?PRIMARY KEY ?\\(" + id + "\\)$",
              "i",
            ).test(field.trim()),
        )
      )
        return false;
      tables.add(table[1]);
      continue;
    }
    const index = s.match(
      new RegExp(
        "^CREATE (?:UNIQUE )?INDEX " +
          id +
          " ON (" +
          id +
          ") ?\\(" +
          id +
          "(?:, ?" +
          id +
          ")*\\)$",
        "i",
      ),
    );
    if (index && tables.has(index[1])) continue;
    if (
      !new RegExp(
        "^ALTER TABLE " + id + " ADD COLUMN " + id + " " + type + "( NULL)?$",
        "i",
      ).test(s)
    )
      return false;
  }
  return true;
}
