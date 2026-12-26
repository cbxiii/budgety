import { db } from "@/lib/db";
import { localOwner } from "../../local";

import { connection } from "next/server";

export async function GET() {
  await connection();
  try {
    await db.$queryRaw`SELECT 1`;
    if (process.env.VERCEL_ENV === "preview" && !(await localOwner())) {
      return new Response(null, { status: 403 });
    }
    return Response.json({ status: "ready", sha: process.env.BUDGETY_SHA });
  } catch {
    return Response.json({ status: "unavailable" }, { status: 503 });
  }
}
