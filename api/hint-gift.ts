/**
 * POST /api/hint-gift  body: `{ "token": "<22 characters>" }`
 *
 * A friend pressing "Give a hint" on a hint link. No account needed. All rules and limits live
 * in `_lib/hint-gift-core.ts`; this file only adapts the HTTP request and response.
 */
import { createProductionEnv } from "./_lib/admin-db.js";
import { clientIp, handleGift, MAX_BODY_CHARS, MemoryLimiter, type ApiReply, type GiftEnv } from "./_lib/hint-gift-core.js";

/** Kept between requests while this function instance stays warm. */
const memoryLimiter = new MemoryLimiter();
let env: GiftEnv | undefined;

/**
 * Turns a finished reply into an HTTP response. Never cached: each answer depends on the clock.
 *
 * @param reply - What to send.
 * @returns The response.
 */
function respond(reply: ApiReply): Response {
  const headers: Record<string, string> = { "content-type": "application/json", "cache-control": "no-store" };
  if (reply.retryAfter !== undefined) headers["retry-after"] = String(reply.retryAfter);
  return new Response(JSON.stringify(reply.body), { status: reply.status, headers });
}

/**
 * Handles the request.
 *
 * @param request - The incoming request.
 * @returns A JSON response; failures are reported as `{ error }` without internal detail.
 */
export async function POST(request: Request): Promise<Response> {
  try {
    // Refuse oversized bodies from the declared length before reading anything.
    const declared = Number(request.headers.get("content-length") ?? "0");
    if (declared > MAX_BODY_CHARS * 4) return respond({ status: 413, body: { error: "too-large" } });
    env ??= createProductionEnv();
    return respond(
      await handleGift(
        env,
        {
          bodyText: (await request.text()).slice(0, MAX_BODY_CHARS + 1),
          ip: clientIp(request.headers),
          authorization: request.headers.get("authorization"),
        },
        memoryLimiter,
      ),
    );
  } catch (error) {
    // Details stay in the function log; the caller learns only that it failed.
    console.error("hint-gift failed", error);
    return respond({ status: 500, body: { error: "server-error" } });
  }
}
