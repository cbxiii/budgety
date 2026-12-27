import { sameOrigin } from "@/lib/guard";
async function status(req: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  try {
    const { identity } = await import("@/lib/auth");
    const user = await identity();
    if (!user) return new Response(null, { status: 401, headers });
    if (req.method === "POST") {
      if (!sameOrigin(req.headers))
        return new Response(null, { status: 403, headers });
      const { db } = await import("@/lib/db");
      if (
        !(await db.$executeRaw`UPDATE "AppSession" SET idle=now()+interval '30 minutes' WHERE payload->>'view'=${user.view} AND idle>now() AND expires>now()`)
      )
        return new Response(null, { status: 401, headers });
    }
    return Response.json({ view: user.view }, { headers });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
export { status as GET, status as POST };
