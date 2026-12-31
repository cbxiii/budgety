import "dotenv/config";
import {
  adminAuth,
  localEmulator,
  studentEmail,
  studentUid,
} from "../src/lib/firebase-admin";

async function seed() {
  if (!localEmulator())
    throw Error("Requires local Auth Emulator and local PostgreSQL.");
  const password = process.env.SEED_USER_PASSWORD;
  if (!password || password.length < 8)
    throw Error("Set SEED_USER_PASSWORD to at least eight characters.");
  const auth = adminAuth();
  const existing = await auth.getUser(studentUid).catch((error) => {
    if (error.code === "auth/user-not-found") return null;
    throw error;
  });
  if (existing) {
    if (
      existing.email !== studentEmail ||
      !existing.emailVerified ||
      existing.disabled
    )
      throw Error("Conflicting test identity");
  } else
    await auth.createUser({
      uid: studentUid,
      email: studentEmail,
      emailVerified: true,
      password,
    });
  process.env.BUDGETY_LOCAL_AUTH_SEED = "true";
  await import("../prisma/seed");
}
seed().catch(() => {
  console.error(
    "Check local emulator, database, seed password and student identity before retrying.",
  );
  process.exitCode = 1;
});
