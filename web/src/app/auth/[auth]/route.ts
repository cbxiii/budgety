import { NextRequest, NextResponse } from "next/server";
async function handle(req: NextRequest) {
  const path = req.nextUrl.pathname;
  if (
    req.method === "POST"
      ? path !== "/auth/backchannel-logout"
      : !["/auth/login", "/auth/logout", "/auth/callback"].includes(path)
  )
    return new Response(null, { status: 404 });
  if (
    path === "/auth/logout" &&
    req.headers.get("sec-fetch-site") !== "same-origin"
  )
    return new Response(null, { status: 403 });
  try {
    const { auth } = await import("@/lib/auth");
    const response = await auth().middleware(req);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch {
    return new NextResponse("Sign-in unavailable. Please try again.", {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
export { handle as GET, handle as POST };
