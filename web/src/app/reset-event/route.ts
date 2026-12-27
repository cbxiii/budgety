import { timingSafeEqual } from "node:crypto";
export async function POST(req: Request) {
  const secret = process.env.RESET_EVENT_SECRET;
  const token = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from("Bearer " + secret);
  if (
    !secret ||
    secret.length < 32 ||
    token.length !== expected.length ||
    !timingSafeEqual(token, expected)
  )
    return new Response(null, { status: 403 });
  const { sub } = (await req.json().catch(() => null)) ?? {};
  if (typeof sub !== "string" || !sub || sub.length > 255)
    return new Response(null, { status: 400 });
  const { revoke } = await import("@/lib/auth");
  await revoke(sub);
  return new Response(null, { status: 204 });
}
