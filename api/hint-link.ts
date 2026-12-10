/**
 * POST /api/hint-link  headers: `Authorization: Bearer <Firebase ID token>`  body: `{ "rotate"?: true }`
 *
 * Returns the signed-in player's hint-link token, creating it the first time. `rotate: true`
 * revokes the old link and makes a new one. Signed-in players only.
 */
import { createProductionEnv } from "./_lib/admin-db.js";
import { handleLink, MAX_BODY_CHARS, type ApiReply, type GiftEnv } from "./_lib/hint-gift-core.js";

let env: GiftEnv | undefined;

/**
 * Turns a finished reply into an HTTP response (never cached).
 *
 * @param reply - What to send.
 * @returns The response.
 */
function respond(reply: ApiReply): Response {
  return new Response(JSON.stringify(reply.body), {
    status: reply.status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

/**
 * Handles the request.
 *
 * @param request - The incoming request.
 * @returns A JSON response.
 */
export async function POST(request: Request): Promise<Response> {
  try {
    env ??= createProductionEnv();
    return respond(
      await handleLink(env, {
        bodyText: (await request.text()).slice(0, MAX_BODY_CHARS + 1),
        authorization: request.headers.get("authorization"),
      }),
    );
  } catch (error) {
    console.error("hint-link failed", error);
    return respond({ status: 500, body: { error: "server-error" } });
  }
}
