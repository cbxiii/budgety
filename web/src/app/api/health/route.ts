import { localOwner } from "../../local";

import { connection } from "next/server";

export async function GET() {
  await connection();
  try {
    if (!(await localOwner())) {
      return new Response(null, { status: 403 });
    }
    return Response.json({
      status: "ready",
      sha: process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.BUDGETY_SHA,
    });
  } catch {
    return Response.json({ status: "unavailable" }, { status: 503 });
  }
}
