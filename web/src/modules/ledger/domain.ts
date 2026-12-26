import type { AccountType, TransactionKind } from "@/generated/prisma/client";

export function check(
  value: unknown,
  code = "VALIDATION_FAILED",
): asserts value {
  if (!value) throw new Error(code);
}
export function cents(value: number) {
  check(Number.isSafeInteger(value));
  return BigInt(value);
}
export function jsonCents(value: bigint) {
  const result = Number(value);
  check(Number.isSafeInteger(result));
  return result;
}
export function date(value: string) {
  const result = new Date(value + "T00:00:00Z");
  check(
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
      Number.isFinite(result.getTime()) &&
      result.toISOString().slice(0, 10) === value,
  );
  return result;
}
export function sign(type: AccountType) {
  return type === "CREDIT_CARD" || type === "LOAN" ? -1 : 1;
}
export type Posting = {
  effectiveDate: string;
  amountCents: number;
  merchant?: string;
  description?: string;
} & (
  | { kind: "TRANSFER"; sourceAccountId: string; destinationAccountId: string }
  | {
      kind: "ADJUSTMENT";
      accountId: string;
      direction: "increase" | "decrease";
    }
  | { kind: "INCOME" | "EXPENSE"; accountId: string; categoryId: string }
  | {
      kind: "REFUND";
      accountId: string;
      originalExpenseId: string;
      categoryId?: never;
    }
  | {
      kind: "REFUND";
      accountId: string;
      categoryId: string;
      originalExpenseId?: never;
    }
);
export function entries(input: Posting, type: AccountType) {
  const amount = cents(input.amountCents);
  check(amount > BigInt(0));
  if (input.kind === "TRANSFER") {
    check(input.sourceAccountId !== input.destinationAccountId);
    return [
      { accountId: input.sourceAccountId, deltaCents: -amount },
      { accountId: input.destinationAccountId, deltaCents: amount },
    ];
  }
  let multiplier = 1;
  if (input.kind === "EXPENSE") multiplier = -1;
  if (input.kind === "ADJUSTMENT") {
    check(["increase", "decrease"].includes(input.direction));
    multiplier = sign(type) * (input.direction === "increase" ? 1 : -1);
  }
  return [
    { accountId: input.accountId, deltaCents: BigInt(multiplier) * amount },
  ];
}
export function spending(kind: TransactionKind, amount: bigint) {
  if (kind === "EXPENSE") return amount;
  if (kind === "REFUND") return -amount;
  return BigInt(0);
}
