// This token must be restricted to the fictional preview project.
import assert from "node:assert/strict";
import { appendFileSync } from "node:fs";
const env = process.env;
const project = env.PREVIEW_PROJECT;
const parent = env.PREVIEW_BRANCH;
assert(
  project &&
    parent &&
    env.NEON_API_KEY &&
    project !== env.PRODUCTION_PROJECT &&
    env.PRODUCTION_PROJECT,
);
const api = async (path, method = "GET", payload) => {
  const response = await fetch(
    "https://console.neon.tech/api/v2/projects/" +
      encodeURIComponent(project) +
      "/" +
      path,
    {
      method,
      headers: {
        Authorization: "Bearer " + env.NEON_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    },
  );
  if (!response.ok)
    throw Error("Neon " + method + " failed: " + response.status);
  return response.json();
};
async function wait(operations) {
  for (const op of operations) {
    for (let attempt = 0; attempt < 60; attempt++) {
      const { operation } = await api("operations/" + op.id);
      if (operation.status === "finished") break;
      if (
        ["failed", "error", "cancelled"].includes(operation.status) ||
        attempt === 59
      )
        throw Error("Neon operation incomplete");
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
}
const action = process.argv[2];
const name = process.argv[3];
const pattern = /^budgety-(pr|restore|reset)-[0-9]+$/;
const { branches } = await api("branches?limit=100");
const shared = branches.find((b) => b.id === parent);
assert(shared);
if (action === "list") {
  for (const branch of branches)
    if (pattern.test(branch.name) && branch.parent_id === parent)
      console.log(branch.name);
} else {
  assert(pattern.test(name));
  let branch = branches.find((b) => b.name === name);
  if (branch) assert(branch.parent_id === parent && branch.id !== parent);
  if (action === "delete") {
    if (branch)
      await wait((await api("branches/" + branch.id, "DELETE")).operations);
  } else {
    assert.equal(action, "create");
    if (!branch) {
      const result = await api("branches", "POST", {
        branch: {
          name,
          parent_id: parent,
          ...(env.RESTORE_TIMESTAMP
            ? { parent_timestamp: env.RESTORE_TIMESTAMP }
            : {}),
        },
        endpoints: [{ type: "read_write" }],
      });
      await wait(result.operations);
      branch = result.branch;
    }
    const hosts = [];
    for (const [key, role, pooled] of [
      ["DIRECT_URL", "budgety_migrator", false],
      ["RUNTIME_URL", "budgety_runtime", true],
    ]) {
      const params = new URLSearchParams({
        branch_id: branch.id,
        database_name: "budgety",
        role_name: role,
        pooled: String(pooled),
      });
      const url = new URL((await api("connection_uri?" + params)).uri);
      url.searchParams.set("sslmode", "verify-full");
      assert(
        url.hostname.endsWith(".neon.tech") &&
          url.hostname !== env.PRODUCTION_HOST &&
          url.hostname !== env.PREVIEW_HOST,
      );
      console.log("::add-mask::" + url.href);
      console.log("::add-mask::" + url.password);
      hosts.push(url.hostname);
      appendFileSync(env.GITHUB_ENV, key + "=" + url.href + "\n");
    }
    assert.equal(hosts[1], hosts[0].replace(".", "-pooler."));
    appendFileSync(env.GITHUB_ENV, "EXPECTED_DB_HOST=" + hosts[0] + "\n");
  }
}
