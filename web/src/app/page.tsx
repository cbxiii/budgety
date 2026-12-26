import { Suspense } from "react";
import Dashboard from "./dashboard";
import { localOwner } from "./local";
import { notFound } from "next/navigation";
export default function Home() {
  return (
    <Suspense fallback={<main>Loading Budgety…</main>}>
      <Workspace />
    </Suspense>
  );
}
async function Workspace() {
  const owner = await localOwner();
  if (!owner) notFound();
  const { snapshot } = await import("@/modules/ledger/workspace");
  return <Dashboard data={await snapshot(owner)} />;
}
