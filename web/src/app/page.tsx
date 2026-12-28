import Dashboard from "./dashboard";
import { redirect } from "next/navigation";
import Setup from "./setup";
import { cookies } from "next/headers";
import { allowed } from "@/lib/guard";
import { Suspense } from "react";
export default function Home() {
  return (
    <Suspense fallback={null}>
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
  if (!workspace) redirect("/auth/sign-in");
  if (workspace.data.needsSetup)
    return <Setup view={workspace.view} today={workspace.data.today} />;
  return <Dashboard key={workspace.view} {...workspace} />;
}
