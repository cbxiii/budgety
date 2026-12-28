"use server";
import { headers } from "next/headers";
import { allowed, input, sameOrigin } from "@/lib/guard";
import { revalidatePath } from "next/cache";
type Key = { id: string; revision: number };
export type Change =
  | {
      action: "Budget";
      month: string;
      values: Record<string, number>;
      previous: number[] | null;
    }
  | { action: "Delete"; key: Key }
  | { action: "Skip" }
  | { action: "Account" | "First"; name: string; amount: number; date: string }
  | {
      action: "Transaction";
      name: string;
      amount: number;
      date: string;
      type: string;
      account: string;
      to: string;
      category: string;
      key?: Key;
    };

export async function persist(payload: Change, view: string) {
  try {
    if (!sameOrigin(await headers())) return false;
    const { identity } = await import("@/lib/auth");
    const user = await identity();
    if (
      !user ||
      user.view !== view ||
      !(await allowed(user.providerUserId, "write"))
    )
      return false;
    const change = input.parse(payload);
    if (Buffer.byteLength(JSON.stringify(change)) > 65536) return false;
    const { db: database } = await import("@/lib/db");
    const owner = (
      await database.userIdentity.findUnique({
        where: { providerUserId: user.providerUserId },
      })
    )?.id;
    if (!owner) return false;
    const { ledger } = await import("@/modules/ledger/application");
    const service = ledger(owner);
    if (change.action === "Skip") {
      await database.workspace.update({
        where: { ownerId: owner },
        data: { setupDismissedAt: new Date() },
      });
    } else if (change.action === "Budget") {
      const { db } = await import("@/lib/db");
      const { saveLimits } = await import("@/modules/ledger/workspace");
      await db.$transaction((tx) =>
        saveLimits(tx, owner, change.month, change.values, change.previous),
      );
    } else {
      if (
        "key" in change &&
        change.key !== undefined &&
        (typeof change.key.id !== "string" ||
          !Number.isInteger(change.key.revision))
      )
        return false;
      if (change.action === "Delete") await service.remove(change.key);
      else {
        if (
          !change.name.trim() ||
          change.name.length > 60 ||
          !Number.isSafeInteger(change.amount) ||
          change.amount < 0 ||
          change.amount > 9999999900
        )
          return false;
        if (change.action === "Account" || change.action === "First")
          await service.saveAccount(
            {
              name: change.name,
              type: "CHECKING",
              openingDate: change.date,
              openingCents: change.amount,
            },
            undefined,
            change.action === "First",
          );
        else {
          const common = {
            description: change.name,
            effectiveDate: change.date,
            amountCents: change.amount,
          };
          if (change.type === "Transfer")
            await service.post(
              {
                ...common,
                kind: "TRANSFER",
                sourceAccountId: change.account,
                destinationAccountId: change.to,
              },
              change.key,
            );
          else {
            const kind =
              change.type === "Expense"
                ? "EXPENSE"
                : change.type === "Income"
                  ? "INCOME"
                  : change.type === "Refund"
                    ? "REFUND"
                    : null;
            if (!kind) return false;
            await service.post(
              {
                ...common,
                kind,
                accountId: change.account,
                categoryId: change.category,
              },
              change.key,
            );
          }
        }
      }
    }
    revalidatePath("/");
    return true;
  } catch {
    return false;
  }
}
