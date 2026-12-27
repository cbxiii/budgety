import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { sameOrigin, allowed } from "@/lib/guard";

const keys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs"),
);
const cookie = "budgety-link";
const headers = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
};
function random() {
  return randomBytes(32).toString("base64url");
}
function config() {
  const {
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    APP_BASE_URL,
    AUTH0_DOMAIN,
    LINK_CLIENT_ID,
    LINK_CLIENT_SECRET,
  } = process.env;
  if (
    !GOOGLE_CLIENT_ID ||
    !GOOGLE_CLIENT_SECRET ||
    !APP_BASE_URL ||
    !AUTH0_DOMAIN ||
    !LINK_CLIENT_ID ||
    !LINK_CLIENT_SECRET
  )
    throw Error();
  return {
    client_id: GOOGLE_CLIENT_ID,
    client_secret: GOOGLE_CLIENT_SECRET,
    redirect_uri: new URL("/connect-google", APP_BASE_URL).href,
    base: "https://" + AUTH0_DOMAIN,
    linkId: LINK_CLIENT_ID,
    linkSecret: LINK_CLIENT_SECRET,
  };
}
function failed() {
  return new Response(
    "Couldn’t connect Google. Sign in with your original method and try again.",
    { status: 403, headers },
  );
}
export async function POST(req: Request) {
  try {
    if (!sameOrigin(req.headers)) return failed();
    const { identity, auth } = await import("@/lib/auth");
    const user = await identity();
    const s = await auth().getSession();
    if (
      !user ||
      !s?.user.sub.startsWith("auth0|") ||
      !(await allowed(user.providerUserId, "bulk"))
    )
      return failed();
    if (Date.now() / 1000 - s.internal.createdAt > 300)
      return NextResponse.redirect(
        new URL("/auth/login", process.env.APP_BASE_URL),
        303,
      );
    const { client_id, redirect_uri } = config();
    const state = random(),
      verifier = random(),
      nonce = random();
    const target = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    target.search = new URLSearchParams({
      client_id,
      redirect_uri,
      state,
      nonce,
      response_type: "code",
      scope: "openid email",
      prompt: "select_account",
      code_challenge_method: "S256",
      code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    }).toString();
    const response = NextResponse.redirect(target, 303);
    response.cookies.set(
      cookie,
      JSON.stringify({ state, verifier, nonce, view: user.view }),
      {
        maxAge: 300,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/connect-google",
      },
    );
    return response;
  } catch {
    return failed();
  }
}
async function exchange(url: string, fields: Record<string, string>) {
  const res = await fetch(url, {
    method: "POST",
    body: new URLSearchParams(fields),
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw Error();
  return res.json();
}
export async function GET(req: Request) {
  try {
    const jar = await cookies();
    const transaction = JSON.parse(jar.get(cookie)?.value ?? "null");
    jar.delete({ name: cookie, path: "/connect-google" });
    const params = new URL(req.url).searchParams;
    const { identity, auth, subject } = await import("@/lib/auth");
    const user = await identity();
    const session = await auth().getSession();
    if (
      !user ||
      !session?.user.sub.startsWith("auth0|") ||
      !transaction ||
      transaction.view !== user.view ||
      transaction.state !== params.get("state") ||
      !params.get("code")
    )
      return failed();
    const { base, linkId, linkSecret, ...google } = config();
    const token = await exchange("https://oauth2.googleapis.com/token", {
      ...google,
      code: params.get("code")!,
      code_verifier: transaction.verifier,
      grant_type: "authorization_code",
    });
    const { payload } = await jwtVerify(token.id_token, keys, {
      issuer: "https://accounts.google.com",
      audience: google.client_id,
      algorithms: ["RS256"],
      requiredClaims: ["exp", "iat", "sub", "nonce"],
    });
    if (
      payload.nonce !== transaction.nonce ||
      payload.email_verified !== true ||
      typeof payload.email !== "string" ||
      payload.email.toLowerCase() !== session.user.email?.toLowerCase() ||
      !payload.sub ||
      !/^\d+$/.test(payload.sub)
    )
      return failed();
    const { db } = await import("@/lib/db");
    const secondary = subject("google-oauth2|" + payload.sub);
    if (
      await db.userIdentity.findUnique({ where: { providerUserId: secondary } })
    )
      return failed();
    const tokenResponse = await exchange(base + "/oauth/token", {
      client_id: linkId,
      client_secret: linkSecret,
      audience: base + "/api/v2/",
      grant_type: "client_credentials",
    });
    const result = await fetch(
      base +
        "/api/v2/users/" +
        encodeURIComponent(session.user.sub) +
        "/identities",
      {
        method: "POST",
        headers: {
          Authorization: "Bearer " + tokenResponse.access_token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          provider: "google-oauth2",
          user_id: payload.sub,
        }),
        redirect: "error",
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!result.ok) return failed();
    return NextResponse.redirect(new URL("/", process.env.APP_BASE_URL), {
      status: 303,
      headers,
    });
  } catch {
    return failed();
  }
}
