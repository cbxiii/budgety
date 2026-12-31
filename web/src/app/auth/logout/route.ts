import { cookies } from "next/headers";
import { sameOrigin } from "@/lib/guard";
export async function POST(req: Request) {
  if (!sameOrigin(req.headers)) return new Response(null, { status: 403 });
  const jar = await cookies();
  const id = jar.get("__session")?.value;
  if (id) {
    const { store } = await import("@/lib/auth");
    await store.delete(id);
  }
  jar.delete("__session");
  return Response.redirect(
    new URL("/auth/sign-in", process.env.APP_BASE_URL!),
    303,
  );
}
