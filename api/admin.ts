/**
 * POST /api/admin  headers: `Authorization: Bearer <Firebase ID token>`
 *
 * The owner's admin panel: every signed-in player's account id, level progress and achievements
 * (never emails), plus one action, setting a player's hint stock. Only an account id listed in `ADMIN_UIDS` gets an answer; everyone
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
 * Reads the small JSON body. Anything else (empty, too long, not an object) counts as no body,
 * which is the plain "list the players" request.
 *
 * @param text - The raw request body.
 * @returns The fields of the body, or an empty object.
 */
function parseBody(text: string): Record<string, unknown> {
  if (text.length > 400) return {};
  try {
    const value: unknown = JSON.parse(text);
    return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  } catch {
    return {};
  }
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
    // The body is optional and tiny: `{ "check": true }` asks only "am I an admin?", and
    // `{ "action": "set-hints", "uid": "...", "count": 7 }` sets a player's hint stock.
    const body = parseBody(await request.text());
    return respond(
      await handleAdmin(env, {
        authorization: request.headers.get("authorization"),
        nowMs: Date.now(),
        check: body.check === true,
        ...(body.action === "set-hints" ? { action: { kind: "set-hints" as const, uid: body.uid, count: body.count } } : {}),
      }),
    );
  } catch (error) {
    // Log the error type only: a message could carry account data.
    console.error("admin failed", error instanceof Error ? error.name : "unknown");
    return respond({ status: 500, body: { error: "server-error" } });
  }
}
