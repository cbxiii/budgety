import { sameOrigin } from "@/lib/guard";
import { cookies } from "next/headers";
import { AccessDeniedError, provision, store, subject } from "@/lib/auth";
import { adminAuth, accessSlot } from "@/lib/firebase-admin";

const MAX_SIGN_IN_AGE_SECONDS = 5 * 60;

export async function POST(request: Request) {
  if (!sameOrigin(request.headers)) {
    return new Response(null, { status: 403 });
  }
  const token: unknown = await request.json().catch(() => null);
  if (typeof token !== "string" || !token)
    return new Response(null, { status: 400 });
  try {
    const claims = await adminAuth().verifyIdToken(token, true);
    const age = Math.floor(Date.now() / 1000) - claims.auth_time;
    if (!Number.isFinite(age) || age > MAX_SIGN_IN_AGE_SECONDS || age < 0)
      return new Response(null, { status: 401 });
    const slot = accessSlot(
      claims.uid,
      claims.email,
      claims.email_verified === true,
    );
    if (!slot || claims.firebase?.sign_in_provider !== "password")
      return new Response(null, { status: 403 });
    await provision(subject(claims.uid), slot);
    const id = crypto.randomUUID();
    await store.set(id, claims.uid, claims.auth_time);
    const jar = await cookies();
    jar.set("__session", id, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.APP_BASE_URL?.startsWith("https:"),
      path: "/",
      maxAge: 86400,
    });
    return new Response(null, { status: 204 });
  } catch (error) {
    if (error instanceof AccessDeniedError) {
      return new Response(null, { status: 403 });
    }
    if (
      error instanceof Error &&
      "code" in error &&
      [
        "auth/argument-error",
        "auth/id-token-expired",
        "auth/id-token-revoked",
        "auth/user-disabled",
        "auth/user-not-found",
        "auth/invalid-id-token",
      ].includes(String(error.code))
    ) {
      return new Response(null, { status: 401 });
    }
    return new Response(null, { status: 503 });
  }
}
