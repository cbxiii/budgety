import "dotenv/config";
import { Client } from "pg";
import { execFileSync, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
  cpSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { automatic, checksum, history } from "./ops/policy";

const root = "prisma/migrations";
const args = process.argv.slice(2);
const exec = (program: string, ...params: string[]) =>
  execFileSync(program, params, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
const files = new Map(
  readdirSync(root)
    .filter((n) => /^\d{14}_[\w-]+$/.test(n))
    .sort()
    .map((n) => [n, readFileSync(join(root, n, "migration.sql"), "utf8")]),
);
function baseline() {
  const sha = exec("git", "rev-parse", "origin/main").trim();
  const names = exec(
    "git",
    "-C",
    "..",
    "ls-tree",
    "--name-only",
    "-r",
    sha + ":web/" + root,
  )
    .split("\n")
    .filter((n) => n.endsWith("/migration.sql"))
    .map((n) => n.split("/")[0]);
  if (!names.length) throw Error("Missing base migrations");
  return {
    sha,
    names,
    hashes: names.map((n) =>
      checksum(
        execFileSync(
          "git",
          ["show", sha + ":web/" + root + "/" + n + "/migration.sql"],
          { encoding: "utf8" },
        ),
      ),
    ),
  };
}
async function check(environment: string) {
  const url = new URL(process.env.DATABASE_URL!);
  const hosted = environment !== "local";
  if (
    hosted &&
    (!url.hostname.endsWith(".neon.tech") ||
      url.hostname !== process.env.EXPECTED_DB_HOST ||
      url.hostname === process.env.OTHER_DB_HOST ||
      url.searchParams.get("sslmode") !== "verify-full" ||
      url.hostname.includes("-pooler."))
  )
    throw Error("Unexpected direct target");
  if (!hosted && !["localhost", "127.0.0.1"].includes(url.hostname))
    throw Error("Local database required");
  const db = new Client({ connectionString: url.href });
  await db.connect();
  try {
    await db.query("BEGIN READ ONLY");
    const exists = (
      await db.query(
        "select to_regclass('public._prisma_migrations') as relation",
      )
    ).rows[0].relation;
    const rows = exists
      ? (
          await db.query(
            "select migration_name,checksum,finished_at,rolled_back_at from public._prisma_migrations order by started_at,id",
          )
        ).rows
      : [];
    const state = history(files, rows);
    await db.query("COMMIT");
    let schema = "unverified";
    if (!state.issues.length) {
      const dir = mkdtempSync(join(tmpdir(), "budgety-"));
      const scratch = new URL(process.env.SCRATCH_URL ?? url.href);
      if (!["localhost", "127.0.0.1"].includes(scratch.hostname))
        throw Error("Loopback required");
      scratch.search = "";
      scratch.pathname = "/postgres";
      const admin = new Client({ connectionString: scratch.href });
      const name = "shadow_" + randomUUID().replaceAll("-", "");
      await admin.connect();
      try {
        await admin.query("CREATE DATABASE " + name);
        scratch.pathname = "/" + name;
        cpSync(
          join(root, "migration_lock.toml"),
          join(dir, "migration_lock.toml"),
        );
        for (const row of rows.filter((r) => !r.rolled_back_at))
          cpSync(
            join(root, row.migration_name),
            join(dir, row.migration_name),
            { recursive: true },
          );
        const diff = spawnSync(
          "node_modules/.bin/prisma",
          [
            "migrate",
            "diff",
            "--from-migrations",
            dir,
            "--to-config-datasource",
            "--exit-code",
          ],
          {
            env: { ...process.env, SHADOW_DATABASE_URL: scratch.href },
            stdio: "pipe",
          },
        );
        if (diff.status === 0) schema = "matches";
        if (diff.status === 2) {
          schema = "drift";
          state.issues.push("schema drift");
        }
      } finally {
        try {
          await admin.query(
            "DROP DATABASE IF EXISTS " + name + " WITH (FORCE)",
          );
        } finally {
          await admin.end();
          rmSync(dir, { recursive: true, force: true });
        }
      }
    }
    return {
      environment,
      applied: rows
        .filter((r) => !r.rolled_back_at)
        .map((r) => ({ name: r.migration_name, hash: r.checksum })),
      ...state,
      schema,
      observed: new Date().toISOString(),
      review: state.pending.filter((n) => !automatic(files.get(n)!)),
      coverage:
        "Prisma public schema only; triggers, views and custom checks unverified",
    };
  } finally {
    await db.end();
  }
}
type Result = Awaited<ReturnType<typeof check>>;
async function main() {
  const target = args.find((a) => a.startsWith("--target="))?.slice(9);
  if (target && !["preview", "production", "local"].includes(target))
    throw Error();
  const results: Result[] = [];
  let incomplete = false;
  let drift = false;
  if (target) {
    if (target !== "local" && process.env.GITHUB_REF !== "refs/heads/main")
      throw Error();
    const report = await check(target);
    if (target !== "local")
      writeFileSync(
        target + ".json",
        JSON.stringify({ sha: process.env.GITHUB_SHA, report }),
      );
    if (process.env.GITHUB_OUTPUT)
      writeFileSync(
        process.env.GITHUB_OUTPUT,
        "review=" +
          Boolean(report.review.length) +
          "\npending=" +
          report.pending.length +
          "\n",
        { flag: "a" },
      );
    results.push(report);
  } else {
    if (args.includes("--refresh")) exec("git", "fetch", "origin", "main");
    const base = baseline();
    let request = "";
    if (args.includes("--refresh")) {
      const id = randomUUID();
      request = id;
      exec(
        "gh",
        "workflow",
        "run",
        "database.yml",
        "--ref",
        "main",
        "-f",
        "request=" + id,
      );
      for (let i = 0; i < 90; i++) {
        await new Promise((resolve) => setTimeout(resolve, 4000));
        const run = JSON.parse(
          exec(
            "gh",
            "run",
            "list",
            "--workflow",
            "database.yml",
            "--json",
            "displayTitle,status",
          ),
        ).find((r: { displayTitle: string }) => r.displayTitle.includes(id));
        if (run?.status === "completed") break;
        if (i === 89) throw Error();
      }
    }
    try {
      results.push(await check("local"));
    } catch {
      incomplete = true;
      console.error(
        "Local verification unavailable. Check PostgreSQL and local CREATEDB permissions.",
      );
    }
    const dir = mkdtempSync(join(tmpdir(), "hosted-"));
    try {
      const runs = JSON.parse(
        exec(
          "gh",
          "run",
          "list",
          "--workflow",
          "database.yml",
          "--branch",
          "main",
          "--json",
          "databaseId,displayTitle,status",
        ),
      );
      const run = runs.find(
        (r: { status: string; displayTitle: string }) =>
          r.status === "completed" && r.displayTitle.includes(request),
      );
      exec(
        "gh",
        "run",
        "download",
        String(run.databaseId),
        "--name",
        "versions",
        "--dir",
        dir,
      );
      for (const env of ["preview", "production"]) {
        const { sha, report } = JSON.parse(
          readFileSync(join(dir, env + ".json"), "utf8"),
        );
        if (report.environment !== env) throw Error();
        const stale =
          Date.now() - Date.parse(report.observed) > 86400000 ||
          sha !== base.sha;
        if (stale) incomplete = true;
        results.push({ ...report, sha, stale });
      }
    } catch {
      incomplete = true;
      console.error(
        "Hosted report unavailable. Check gh auth and the Database workflow.",
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
    for (const row of results) {
      const applied = row.applied.map((r) => r.name);
      const common = Math.min(applied.length, base.names.length);
      if (
        applied
          .slice(0, common)
          .some(
            (n, i) =>
              n !== base.names[i] || row.applied[i].hash !== base.hashes[i],
          )
      )
        row.issues.push("differs from main");
      Object.assign(row, {
        relativeToMain: row.count - base.names.length,
        extra: applied.slice(base.names.length),
        missing: base.names.slice(row.count),
      });
    }
  }
  for (const r of results) {
    if (r.issues.length) drift = true;
    else if (r.schema !== "matches") incomplete = true;
  }
  if (args.includes("--json")) console.log(JSON.stringify(results));
  else
    console.table(
      results.map((r) => ({
        environment: r.environment,
        latest: r.latest ?? "(empty)",
        count: r.count,
        main: "relativeToMain" in r ? r.relativeToMain : "-",
        schema: r.schema,
        observed: r.observed,
        stale: "stale" in r ? r.stale : false,
        extra: "extra" in r ? (r.extra as string[]).join(", ") : "",
        missing: "missing" in r ? (r.missing as string[]).join(", ") : "",
        issues: r.issues.join(", "),
        pending: r.pending.join(", "),
        review: r.review.join(", "),
      })),
    );
  process.exitCode = drift ? 1 : incomplete ? 2 : 0;
}
main().catch(() => {
  console.error(
    "Comparison incomplete. Check origin/main, database connectivity and Actions access.",
  );
  process.exitCode = 2;
});
