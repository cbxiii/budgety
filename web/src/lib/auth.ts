import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "./db";
import { accessSlot, adminAuth } from "./firebase-admin";

export function subject(sub: string) {
  return JSON.stringify([process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID, sub]);
}
type Session = { uid: string; authTime: number; view: string };
export const store = {
  async get(id: string) {
    const [row] = await db.$queryRaw<
      { payload: Session }[]
    >`SELECT payload FROM "AppSession" WHERE id=${id} AND idle>now() AND expires>now()`;
    return row?.payload ?? null;
  },
  async set(id: string, uid: string, authTime: number) {
    const payload = JSON.stringify({ uid, authTime, view: randomUUID() });
    await db.$transaction([
      db.$executeRaw`DELETE FROM "AppSession" WHERE idle<=now() OR expires<=now()`,
      db.$executeRaw`INSERT INTO "AppSession" VALUES (${id},${subject(uid)},${id},${payload}::jsonb,now()+interval '30 minutes',now()+interval '24 hours')`,
    ]);
  },
  async delete(id: string) {
    await db.appSession.deleteMany({ where: { id } });
  },
};
export async function revoke(sub: string) {
  await db.appSession.deleteMany({ where: { subject: subject(sub) } });
}

export async function identity() {
  const id = (await cookies()).get("__session")?.value;
  if (!id) return null;
  const s = await store.get(id);
  if (!s?.uid) return null;
  const user = await adminAuth()
    .getUser(s.uid)
    .catch((error) => {
      if (error.code === "auth/user-not-found") return null;
      throw error;
    });
  if (
    !user ||
    user.disabled ||
    Date.parse(user.tokensValidAfterTime ?? "") > s.authTime * 1000 ||
    !accessSlot(s.uid, user.email, user.emailVerified)
  ) {
    await store.delete(id);
    return null;
  }
  return { providerUserId: subject(s.uid), view: s.view };
}

export class AccessDeniedError extends Error {}

export async function provision(providerUserId: string, slot?: string) {
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtext(${slot ?? providerUserId}))`;
    if (slot) {
      const bound = await tx.userIdentity.findUnique({
        where: { ownerSlot: slot },
      });
      if (bound && bound.providerUserId !== providerUserId)
        throw new AccessDeniedError();
    }
    const existing = await tx.userIdentity.findUnique({
      where: { providerUserId },
      include: { workspace: true },
    });
    if (existing) {
      if (slot && existing.ownerSlot !== slot) throw new AccessDeniedError();
      if (!existing.workspace) throw Error("Workspace unavailable");
      return existing.id;
    }
    const user = await tx.userIdentity.create({
      data: {
        providerUserId,
        ownerSlot: slot,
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
