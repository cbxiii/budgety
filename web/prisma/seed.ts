import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

if (
  process.env.NODE_ENV === "production" ||
  process.env.VERCEL_ENV === "production"
) {
  throw new Error("Fictional seed data is disabled in production.");
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL must be set before seeding.");
}

const target = new URL(connectionString);
if (
  !["localhost", "127.0.0.1", "[::1]"].includes(target.hostname) &&
  !(
    process.env.SEED_TARGET === "fictional-preview" &&
    process.env.PREVIEW_DB_HOST === target.hostname &&
    target.searchParams.get("sslmode") === "verify-full" &&
    target.hostname.endsWith(".neon.tech")
  )
) {
  throw new Error("Seed target is outside approved fictional environments.");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  const fixture = "local-fictional-student";
  const localAuth = process.env.BUDGETY_LOCAL_AUTH_SEED === "true";
  let providerUserId = fixture;
  if (localAuth) {
    const { localEmulator, studentUid } =
      await import("../src/lib/firebase-admin");
    if (!localEmulator()) throw Error("Local emulator required");
    providerUserId = JSON.stringify([
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      studentUid,
    ]);
  }
  await prisma.$transaction(async (tx) => {
    if (process.env.RESET_FICTIONAL === "weekly") {
      if (
        process.env.SEED_TARGET !== "fictional-preview" ||
        target.hostname !== process.env.PREVIEW_DB_HOST ||
        target.hostname === process.env.PRODUCTION_HOST ||
        !target.hostname.endsWith(".neon.tech") ||
        (await tx.userIdentity.count()) !== 1 ||
        !(await tx.userIdentity.findUnique({
          where: { providerUserId: "local-fictional-student" },
        }))
      )
        throw new Error("Reset requires isolated fictional data");
      await tx.$executeRaw`TRUNCATE "UserIdentity","Workspace","Account","CategoryGroup","Category","LedgerTransaction","LedgerEntry","Reconciliation","MonthlyBudget","BudgetLimit"`;
    }
    const existing = await tx.userIdentity.findUnique({
      where: { providerUserId: fixture },
    });
    const linked = await tx.userIdentity.findUnique({
      where: { ownerSlot: "student" },
    });
    if (
      linked &&
      (existing || (localAuth && linked.providerUserId !== providerUserId))
    )
      throw Error("Conflicting fixture identities");
    if (localAuth && existing) {
      if (existing.ownerSlot) throw Error("Fixture already bound");
      await tx.userIdentity.update({
        where: { id: existing.id },
        data: { providerUserId, ownerSlot: "student" },
      });
    }
    const identity =
      linked ??
      (await tx.userIdentity.upsert({
        where: { providerUserId },
        update: {},
        create: { providerUserId, ownerSlot: localAuth ? "student" : null },
      }));
    if (localAuth && identity.ownerSlot !== "student")
      throw Error("Unexpected identity");

    const workspace = await tx.workspace.upsert({
      where: { ownerId: identity.id },
      update: {},
      create: {
        ownerId: identity.id,
        name: "Sample Student Workspace",
        timeZone: "Pacific/Honolulu",
      },
    });
    const workspaceId = workspace.id;
    const budgetId = workspaceId + "-sample-budget";
    // The budget marks an atomic seed, so later runs preserve edits and deletions.
    if (await tx.monthlyBudget.findUnique({ where: { id: budgetId } })) return;

    const today = new Intl.DateTimeFormat("en-US", {
      timeZone: "Pacific/Honolulu",
      year: "numeric",
      month: "numeric",
      day: "numeric",
    }).format(new Date());
    const [month, day, year] = today.split("/").map(Number);
    const openingDate = new Date(Date.UTC(year, month - 1, 1));
    const checking = workspaceId + "-checking";
    const savings = workspaceId + "-savings";
    await tx.account.createMany({
      data: [
        {
          id: checking,
          workspaceId,
          name: "Checking",
          type: "CHECKING",
          openingDate,
          openingCents: 50000,
        },
        {
          id: savings,
          workspaceId,
          name: "Savings",
          type: "SAVINGS",
          openingDate,
          openingCents: 100000,
        },
      ],
    });

    const income = workspaceId + "-income";
    const groceries = workspaceId + "-groceries";
    const dining = workspaceId + "-dining";
    await tx.category.createMany({
      data: [
        { id: income, workspaceId, name: "Paycheck", kind: "INCOME" },
        { id: groceries, workspaceId, name: "Groceries", kind: "EXPENSE" },
        { id: dining, workspaceId, name: "Dining", kind: "EXPENSE" },
      ],
    });
    await tx.monthlyBudget.create({
      data: { id: budgetId, workspaceId, month: openingDate },
    });
    await tx.budgetLimit.createMany({
      data: [
        { workspaceId, budgetId, categoryId: groceries, limitCents: 30000 },
        { workspaceId, budgetId, categoryId: dining, limitCents: 10000 },
      ],
    });

    const transactions = [
      ["Campus bookstore", income, 120000],
      ["Island Market", groceries, 4500],
      ["Campus Cafe", dining, 1500],
      ["Farmers Market", groceries, 3200],
      ["Noodle House", dining, 2200],
      ["Island Market", groceries, 5800],
      ["Lunch Wagon", dining, 1800],
      ["Neighborhood Foods", groceries, 4500],
      ["Pizza Night", dining, 3000],
      ["Transfer to savings", null, 25000],
    ] as const;

    for (const [
      index,
      [description, categoryId, amountCents],
    ] of transactions.entries()) {
      const id = workspaceId + "-sample-" + index;
      const kind =
        categoryId === null
          ? "TRANSFER"
          : categoryId === income
            ? "INCOME"
            : "EXPENSE";
      const date =
        1 + Math.floor((index * (day - 1)) / (transactions.length - 1));
      await tx.ledgerTransaction.create({
        data: {
          id,
          workspaceId,
          kind,
          description,
          categoryId,
          amountCents,
          effectiveDate: new Date(Date.UTC(year, month - 1, date)),
        },
      });
      await tx.ledgerEntry.create({
        data: {
          workspaceId,
          transactionId: id,
          accountId: checking,
          deltaCents: kind === "INCOME" ? amountCents : -amountCents,
        },
      });
      if (kind === "TRANSFER") {
        await tx.ledgerEntry.create({
          data: {
            workspaceId,
            transactionId: id,
            accountId: savings,
            deltaCents: amountCents,
          },
        });
      }
    }
  });
}
main()
  .finally(async () => {
    await prisma.$disconnect();
  })
  .catch((error: unknown) => {
    console.error("Failed to seed fictional local workspace.", error);
    process.exitCode = 1;
  });
