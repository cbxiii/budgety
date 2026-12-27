import { Auth0Client } from "@auth0/nextjs-auth0/server";
import type { SessionDataStore, SessionData } from "@auth0/nextjs-auth0/types";
import { randomUUID } from "node:crypto";
import { db } from "./db";

export function subject(sub: string) {
  return JSON.stringify([process.env.AUTH0_DOMAIN, sub]);
}

export const store: SessionDataStore = {
  async get(id) {
    const [row] = await db.$queryRaw<
      { payload: SessionData }[]
    >`SELECT payload FROM "AppSession" WHERE id=${id} AND idle>now() AND expires>now()`;
    return row?.payload ?? null;
  },
  async set(id, s) {
    if (!s.user.sub || s.user.email_verified !== true)
      throw Error("Verification required");
    const payload = JSON.stringify({ ...s, view: randomUUID() });
    await db.$transaction([
      db.$executeRaw`DELETE FROM "AppSession" WHERE idle<=now() OR expires<=now()`,
      db.$executeRaw`INSERT INTO "AppSession" VALUES (${id},${subject(s.user.sub)},${s.internal.sid ?? id},${payload}::jsonb,now()+interval '30 minutes',now()+interval '24 hours')`,
    ]);
  },
  async update(id, s) {
    return (
      (await db.$executeRaw`UPDATE "AppSession" SET payload=${JSON.stringify(s)}::jsonb,idle=now()+interval '30 minutes' WHERE id=${id} AND idle>now() AND expires>now()`) ===
      1
    );
  },
  async delete(id) {
    await db.$executeRaw`DELETE FROM "AppSession" WHERE id=${id}`;
  },
  async deleteByLogoutToken({ sid, sub }) {
    if (sid) await db.$executeRaw`DELETE FROM "AppSession" WHERE sid=${sid}`;
    else if (sub) await revoke(sub);
  },
};
export async function revoke(sub: string) {
  await db.$executeRaw`DELETE FROM "AppSession" WHERE subject=${subject(sub)}`;
}
let client: Auth0Client | undefined;
export function auth() {
  if (
    !process.env.AUTH0_DOMAIN ||
    !process.env.APP_BASE_URL ||
    !process.env.AUTH0_SECRET ||
    !process.env.AUTH0_CLIENT_SECRET ||
    !process.env.AUTH0_CLIENT_ID
  )
    throw Error("Authentication unavailable");
  return (client ??= new Auth0Client({
    sessionStore: store,
    session: {
      rolling: false,
      absoluteDuration: 86400,
      cookie: {
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      },
    },
    authorizationParameters: { scope: "openid profile email", prompt: "login" },
    enableAccessTokenEndpoint: false,
  }));
}

export async function identity() {
  const s = await auth().getSession();
  if (
    !s?.user.sub ||
    s.user.email_verified !== true ||
    typeof s.view !== "string"
  )
    return null;
  return { providerUserId: subject(s.user.sub), view: s.view };
}

export async function provision(providerUserId: string) {
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtext(${providerUserId}))`;
    const existing = await tx.userIdentity.findUnique({
      where: { providerUserId },
      include: { workspace: true },
    });
    if (existing) {
      if (!existing.workspace) throw Error("Workspace unavailable");
      return existing.id;
    }
    const user = await tx.userIdentity.create({
      data: {
        providerUserId,
        workspace: {
          create: {
            name: "My workspace",
            categories: {
              create: [
                ...[
                  "Dining",
                  "Entertainment",
                  "Groceries",
                  "Housing",
                  "Transport",
                ].map((name) => ({ name, kind: "EXPENSE" as const })),
                { name: "Work", kind: "INCOME" },
              ],
            },
          },
        },
      },
    });
    return user.id;
  });
}
