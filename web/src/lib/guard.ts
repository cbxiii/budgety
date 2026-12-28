import { z } from "zod";
const id = z.string().min(1).max(128);
const key = z.strictObject({ id, revision: z.int().positive() });
const cents = z.int().min(0).max(9999999999);
const fields = {
  name: z.string().trim().min(1).max(60),
  amount: cents,
  date: z.iso.date(),
};
export const input = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("Skip") }),
  z.strictObject({ action: z.literal("First"), ...fields }),
  z.strictObject({ action: z.literal("Account"), ...fields }),
  z.strictObject({ action: z.literal("Delete"), key }),
  z.strictObject({
    action: z.literal("Budget"),
    month: z.string().regex(/^\d{4}-(0[1-9]|1[012])$/),
    values: z.record(id, cents),
    previous: z.array(cents).nullable(),
  }),
  z.strictObject({
    action: z.literal("Transaction"),
    ...fields,
    type: z.enum(["Expense", "Income", "Transfer", "Refund"]),
    account: id,
    to: z.string().max(128),
    category: z.string().max(128),
    key: key.optional(),
  }),
]);
export const limits = { read: 120, write: 30, bulk: 5 };
export function sameOrigin(headers: Headers) {
  return (
    !!process.env.APP_BASE_URL &&
    headers.get("origin") === new URL(process.env.APP_BASE_URL).origin
  );
}
export async function allowed(owner: string, kind: keyof typeof limits) {
  const { db } = await import("./db");
  const bucket = JSON.stringify([owner, kind]);
  const [row] = await db.$queryRaw<
    { hits: number }[]
  >`INSERT INTO "RequestWindow" VALUES (${bucket},1,now()+interval '1 minute') ON CONFLICT(bucket) DO UPDATE SET hits=CASE WHEN "RequestWindow".expires<=now() THEN 1 ELSE "RequestWindow".hits+1 END,expires=CASE WHEN "RequestWindow".expires<=now() THEN now()+interval '1 minute' ELSE "RequestWindow".expires END RETURNING hits`;
  return row.hits <= limits[kind];
}
