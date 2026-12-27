import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error(
    "Set DATABASE_URL in web/.env or your shell before running db:smoke.",
  );
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

async function smoke() {
  try {
    const [identityCount, workspaceCount] = await Promise.all([
      prisma.userIdentity.count(),
      prisma.workspace.count(),
    ]);

    if (identityCount < 1 || workspaceCount < 1) {
      throw new Error(
        "Expected a fictional identity and workspace. Run npm run db:seed.",
      );
    }

    console.log(
      `Database smoke check passed (${identityCount} identities, ${workspaceCount} workspaces).`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

smoke().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
