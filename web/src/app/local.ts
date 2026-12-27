import "server-only";
import { headers } from "next/headers";
export async function localOwner() {
  const host = (await headers()).get("host") ?? "";
  const preview =
    process.env.VERCEL_ENV === "preview" &&
    process.env.BUDGETY_PRIVATE_PREVIEW === "verified" &&
    process.env.VERCEL_GIT_COMMIT_REF === "main" &&
    !!host &&
    (process.env.VERCEL_URL === host ||
      process.env.VERCEL_BRANCH_URL === host) &&
    !!process.env.PREVIEW_DB_HOST &&
    new URL(process.env.DATABASE_URL ?? "file:///").hostname ===
      process.env.PREVIEW_DB_HOST;
  if (
    !preview &&
    (process.env.NODE_ENV !== "development" ||
      process.env.BUDGETY_LOCAL_DEV !== "true" ||
      !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host))
  )
    return null;
  const { db } = await import("@/lib/db");
  return (
    await db.userIdentity.findUnique({
      where: { providerUserId: "local-fictional-student" },
    })
  )?.id;
}
