import "server-only";
import { headers } from "next/headers";
export async function localOwner() {
  const host = (await headers()).get("host") ?? "";
  if (
    process.env.NODE_ENV !== "development" ||
    process.env.BUDGETY_LOCAL_DEV !== "true" ||
    !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host)
  )
    return null;
  const { db } = await import("@/lib/db");
  return (
    await db.userIdentity.findUnique({
      where: { providerUserId: "local-fictional-student" },
    })
  )?.id;
}
