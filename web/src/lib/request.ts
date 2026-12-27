import type { ZodType } from "zod";
import { sameOrigin, limits } from "./guard";
const errors = {
  400: "INVALID_REQUEST",
  401: "UNAUTHENTICATED",
  403: "FORBIDDEN",
  413: "REQUEST_TOO_LARGE",
  422: "VALIDATION_FAILED",
  429: "RATE_LIMITED",
  500: "INTERNAL_ERROR",
};
export function protectedHandler<T>(
  kind: keyof typeof limits,
  schema: ZodType<T>,
  resolve: () => Promise<string | null>,
  limit: (id: string, kind: keyof typeof limits) => Promise<boolean>,
  run: (id: string, data: T) => Promise<unknown>,
) {
  return async (req: Request) => {
    const requestId = crypto.randomUUID();
    const start = performance.now();
    function reply(status: keyof typeof errors | 200, data?: unknown) {
      const headers = new Headers({
        "Cache-Control": "no-store",
        "X-Request-ID": requestId,
      });
      if (status === 429) headers.set("Retry-After", "60");
      const response = Response.json(
        status === 200
          ? { data }
          : {
              error: {
                code: errors[status],
                message: "Request could not be completed.",
                requestId,
              },
            },
        { status, headers },
      );
      console.info({
        requestId,
        operation: kind,
        duration: Math.round(performance.now() - start),
        status,
      });
      return response;
    }
    try {
      const id = await resolve();
      if (!id) return reply(401);
      if (kind !== "read" && !sameOrigin(req.headers)) return reply(403);
      if (!(await limit(id, kind))) return reply(429);
      let body: unknown;
      if (req.body) {
        if (
          req.headers.get("content-type")?.split(";")[0] !== "application/json"
        )
          return reply(400);
        const reader = req.body.getReader();
        const chunks: Uint8Array[] = [];
        let size = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          size += value.length;
          if (size > 65536) {
            void reader.cancel();
            return reply(413);
          }
          chunks.push(value);
        }
        try {
          body = JSON.parse(
            new TextDecoder("utf-8", { fatal: true }).decode(
              Buffer.concat(chunks),
            ),
          );
        } catch {
          return reply(400);
        }
      }
      const parsed = schema.safeParse(body);
      if (!parsed.success) return reply(422);
      return reply(200, await run(id, parsed.data));
    } catch {
      return reply(500);
    }
  };
}
