import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

function check(ok, message) {
  console.log(ok ? "PASS" : "CHECK", message);
  if (!ok) process.exitCode = 1;
}

try {
  const protection = JSON.parse(
    execFileSync(
      "gh",
      ["api", "repos/cbxiii/budgety/branches/main/protection"],
      {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      },
    ),
  );
  check(
    protection.required_pull_request_reviews &&
      protection.enforce_admins?.enabled &&
      protection.required_status_checks?.strict &&
      protection.required_status_checks.contexts.includes("release gate"),
    "Require up-to-date pull requests and CI release gate on main",
  );
} catch {
  check(false, "Verify main protection with authenticated GitHub CLI");
}

try {
  const link = JSON.parse(
    readFileSync(
      new URL("../../.vercel/project.json", import.meta.url),
      "utf8",
    ),
  );
  const config =
    process.platform === "darwin"
      ? join(homedir(), "Library/Application Support/com.vercel.cli")
      : join(
          process.env.XDG_DATA_HOME || join(homedir(), ".local/share"),
          "com.vercel.cli",
        );
  const token =
    process.env.VERCEL_TOKEN ||
    JSON.parse(readFileSync(join(config, "auth.json"), "utf8")).token;
  async function read(path) {
    const url = new URL(
      "https://api.vercel.com/v9/projects/" +
        encodeURIComponent(link.projectId) +
        path,
    );
    url.searchParams.set("teamId", link.orgId);
    const response = await fetch(url, {
      headers: { Authorization: "Bearer " + token },
    });
    if (!response.ok) throw new Error("Project unavailable");
    return response.json();
  }
  const project = await read("");
  check(
    project.link?.org === "cbxiii" &&
      project.link.repo === "budgety" &&
      project.rootDirectory?.replace(/\/$/, "") === "web" &&
      project.autoExposeSystemEnvs &&
      project.buildCommand?.includes("db:generate") &&
      project.buildCommand.includes("npm run build"),
    "Linked Budgety repository, web root, system variables and Prisma build",
  );
  check(
    project.link?.productionBranch === "production",
    "Reserve production branch for future use",
  );
  check(
    ["all_except_custom_domains", "all"].includes(
      project.ssoProtection?.deploymentType,
    ),
    "Vercel Authentication protects previews",
  );
  const { envs } = await read("/env");
  for (const key of [
    "DATABASE_URL",
    "PREVIEW_DB_HOST",
    "BUDGETY_PRIVATE_PREVIEW",
  ]) {
    const matches = envs.filter((item) => item.key === key);
    check(
      matches.length === 1 &&
        matches[0].gitBranch === "main" &&
        matches[0].target.length === 1 &&
        matches[0].target[0] === "preview",
      key + " scoped only to main previews",
    );
  }
} catch {
  check(false, "Link the project and sign in to Vercel");
}
