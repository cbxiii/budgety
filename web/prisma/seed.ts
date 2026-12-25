import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

if (process.env.NODE_ENV === "production") {
  throw new Error("Fictional seed data is disabled in production.");
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL must be set before seeding.");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  const identity = await prisma.userIdentity.upsert({
    where: { providerUserId: "local-fictional-student" },
    update: {},
    create: { providerUserId: "local-fictional-student" },
  });

  await prisma.workspace.upsert({
    where: { ownerId: identity.id },
    update: { name: "Sample Student Workspace" },
    create: {
      ownerId: identity.id,
      name: "Sample Student Workspace",
      timeZone: "Pacific/Honolulu",
    },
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
