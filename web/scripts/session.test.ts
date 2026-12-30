import test from "node:test";
import assert from "node:assert/strict";
import { adminAuth } from "../src/lib/firebase-admin";

const origin = process.env.APP_BASE_URL!;
async function exchange(token: string, source = origin) {
  return fetch(new URL("/auth/session", origin), {
    method: "POST",
    headers: { origin: source, "Content-Type": "application/json" },
    body: JSON.stringify(token),
  });
}

test(
  "owner sign-in",
  { skip: process.env.AUTH_HTTP_TEST !== "true" },
  async (t) => {
    assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, "127.0.0.1:9099");
    assert.equal(process.env.LEDGER_TEST_DATABASE, "disposable");
    assert.equal(new URL(origin).hostname, "localhost");
    assert.equal(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID, "demo-budgety");
    assert.equal(process.env.EMAIL, "owner@example.test");
    const auth = adminAuth();
    const email = process.env.EMAIL!;
    const password = crypto.randomUUID();
    const { uid } = await auth.createUser({
      uid: "test-owner",
      email,
      password,
    });
    t.after(() => auth.deleteUser(uid));
    async function login() {
      const response = await fetch(
        "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password, returnSecureToken: true }),
        },
      );
      assert.equal(response.status, 200);
      return (await response.json()).idToken as string;
    }
    await t.test("unverified owner cannot start a session", async () => {
      assert.equal((await exchange(await login())).status, 403);
    });
    await auth.updateUser(uid, { emailVerified: true });
    const token = await login();
    const status = (cookie: string) =>
      fetch(new URL("/session", origin), { headers: { cookie } });
    let cookie = "";
    await t.test("verified owner can open the workspace", async () => {
      const response = await exchange(token);
      assert.equal(response.status, 204);
      const header = response.headers.get("set-cookie") ?? "";
      assert.match(header, /HttpOnly/i);
      cookie = header.split(";")[0];
      assert.equal((await status(cookie)).status, 200);
      assert.match(
        await (await fetch(origin, { headers: { cookie } })).text(),
        /Add your first account/,
      );
    });
    await t.test(
      "logout invalidates the cookie and returns to sign-in",
      async () => {
        const response = await fetch(new URL("/auth/logout", origin), {
          method: "POST",
          headers: { origin, cookie },
          redirect: "manual",
        });
        assert.equal((await status(cookie)).status, 401);
        assert.equal(
          response.headers.get("location"),
          origin + "/auth/sign-in",
        );
      },
    );
    await t.test("cross-origin exchange is denied", async () => {
      assert.equal((await exchange(token, "https://foreign.test")).status, 403);
    });
    await t.test("invalid credentials are rejected", async () => {
      assert.equal((await exchange("invalid")).status, 401);
    });
    // The demo Auth emulator issues unsigned JWTs.
    function demoToken(overrides: object) {
      const [header, payload] = token.split(".");
      const claims = JSON.parse(Buffer.from(payload, "base64url").toString());
      return (
        header +
        "." +
        Buffer.from(JSON.stringify({ ...claims, ...overrides })).toString(
          "base64url",
        ) +
        "."
      );
    }
    await t.test(
      "refreshing a stale sign-in cannot start a session",
      async () => {
        const stale = demoToken({
          auth_time: Math.floor(Date.now() / 1000) - 600,
        });
        assert.equal((await exchange(stale)).status, 401);
      },
    );
    await t.test("other providers cannot start a session", async () => {
      assert.equal(
        (
          await exchange(
            demoToken({ firebase: { sign_in_provider: "google.com" } }),
          )
        ).status,
        403,
      );
    });
    await t.test("another verified address is denied", async () => {
      assert.equal(
        (await exchange(demoToken({ email: "other@example.test" }))).status,
        403,
      );
    });
    await t.test("returning owner can sign in again", async () => {
      const response = await exchange(await login());
      assert.equal(response.status, 204);
      cookie = response.headers.get("set-cookie")!.split(";")[0];
      assert.equal((await status(cookie)).status, 200);
    });
    await t.test(
      "a replacement UID cannot take the owner's workspace",
      async () => {
        await auth.updateUser(uid, { email: "previous@example.test" });
        assert.equal((await status(cookie)).status, 401);
        const replacement = await auth.createUser({
          email,
          emailVerified: true,
          password,
        });
        try {
          assert.equal((await exchange(await login())).status, 403);
        } finally {
          await auth.deleteUser(replacement.uid);
        }
      },
    );
  },
);
