/**
 * POST /api/admin  headers: `Authorization: Bearer <Firebase ID token>`
 *
 * The owner's read-only admin panel data: every signed-in player's account id, level progress and
 * achievements (never emails). Only an account id listed in `ADMIN_UIDS` gets an answer; everyone
 * else gets the same 403. All rules live in `_lib/admin-core.ts`; this file adapts the HTTP request.
 */
import { handleAdmin, type AdminEnv } from "./_lib/admin-core.js";
import { createAdminEnv } from "./_lib/admin-panel-db.js";
import type { ApiReply } from "./_lib/hint-gift-core.js";

let env: AdminEnv | undefined;

/**
 * Turns a finished reply into an HTTP response. Never cached: it holds personal data.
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
 * @returns A JSON response; failures carry no internal detail and no account data is logged.
 */
export async function POST(request: Request): Promise<Response> {
  try {
    env ??= createAdminEnv();
    // The body is optional and tiny: `{ "check": true }` asks only "am I an admin?".
    const body = (await request.text()).slice(0, 200);
    return respond(
      await handleAdmin(env, {
        authorization: request.headers.get("authorization"),
        nowMs: Date.now(),
        check: /"check"\s*:\s*true/.test(body),
      }),
    );
  } catch (error) {
    // Log the error type only: a message could carry account data.
    console.error("admin failed", error instanceof Error ? error.name : "unknown");
    return respond({ status: 500, body: { error: "server-error" } });
  }
}
