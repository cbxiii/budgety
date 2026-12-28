import Dashboard from "./dashboard";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { allowed } from "@/lib/guard";
import { Suspense } from "react";
export default function Home() {
  return (
    <Suspense fallback={<main>Loading Budgety…</main>}>
      <Workspace />
    </Suspense>
  );
}

async function loadWorkspace() {
  const { identity, provision } = await import("@/lib/auth");
  const user = await identity();
  if (!user) return null;
  if (!(await allowed(user.providerUserId, "read"))) return "limited";
  const { snapshot } = await import("@/modules/ledger/workspace");
  return {
    view: user.view,
    data: await snapshot(await provision(user.providerUserId)),
  };
}

async function Workspace() {
  const jar = await cookies();
  const workspace = jar.has("__session")
    ? await loadWorkspace().catch(() => "unavailable" as const)
    : null;
  if (workspace === "unavailable")
    return (
      <main>
        Couldn’t load your workspace.{" "}
        <form action="/">
          <button>Try again</button>
        </form>
      </main>
    );
  if (workspace === "limited")
    return <main>Too many requests. Try again in a minute.</main>;
  if (!workspace) {
    await io();
    return (
      <Dashboard
        view=""
        data={{
          today: new Date().toISOString().slice(0, 10),
          accounts: [],
          entries: [],
          limits: {},
          categories: [],
          expenseCount: 0,
        }}
      />
    );
  }
  return <Dashboard key={workspace.view} {...workspace} />;
}
