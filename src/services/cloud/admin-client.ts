import { z } from "zod";

/**
 * The browser's side of the owner's admin panel: one call to `/api/admin`. The server only answers
 * an account id on its admin list; everyone else gets a 403. The reply is validated like
 * any other untrusted input. It can also ask the server to set a player's hint stock. Nothing here touches storage: the data lives in memory while the panel
 * is open.
 */

/** One player as the server describes them (see `api/_lib/admin-core.ts`). */
const adminPlayerSchema = z.object({
  uid: z.string(),
  createdAt: z.string().optional(),
  lastSignInAt: z.string().optional(),
  /** Level id to `[best moves, times cleared]`. */
  progress: z.record(z.string(), z.tuple([z.number(), z.number()])),
  lastPlayed: z.object({ levelId: z.string(), at: z.string() }).optional(),
  hints: z.number().optional(),
  achievements: z.record(z.string(), z.string()),
  counters: z.record(z.string(), z.number()),
  savedAt: z.string().optional(),
});

const adminReplySchema = z.object({
  players: z.array(adminPlayerSchema),
  truncated: z.boolean(),
  generatedAt: z.string(),
});

/** One player's account facts and cloud save, as shown in the panel. */
export type AdminPlayer = z.infer<typeof adminPlayerSchema>;
/** Everything the panel shows. */
export type AdminData = z.infer<typeof adminReplySchema>;

/** The function used to call the server; replaceable in tests. */
export type Fetcher = (input: string, init: RequestInit) => Promise<Response>;

/** How the call ended. */
export type AdminResult =
  | { status: "ok"; data: AdminData }
  /** Not the admin (or not signed in): the page should look like it does not exist. */
  | { status: "forbidden" }
  /** The server could not be reached, was limited, or sent something unexpected. */
  | { status: "failed" };

/**
 * Asks the server whether the signed-in player is the admin, without loading any player data.
 * The personal area uses it to decide whether to show the link to the panel.
 *
 * @param idToken - The signed-in player's sign-in token.
 * @param fetcher - The network call (defaults to `fetch`).
 * @returns True only when the server says admin; false for everyone else and for any failure.
 */
export async function checkIsAdmin(idToken: string, fetcher: Fetcher = fetch): Promise<boolean> {
  try {
    const response = await fetcher("/api/admin", {
      method: "POST",
      headers: { authorization: `Bearer ${idToken}`, "content-type": "application/json" },
      body: JSON.stringify({ check: true }),
    });
    if (!response.ok) return false;
    const parsed = z.object({ admin: z.literal(true) }).safeParse(await response.json());
    return parsed.success;
  } catch {
    return false;
  }
}

/** How a "set hints" request ended. */
export type SetHintsResult =
  | { status: "ok"; hints: number }
  /** The player or their cloud save no longer exists. */
  | { status: "missing" }
  | { status: "forbidden" }
  | { status: "failed" };

/**
 * Asks the server to set one player's hint stock. The player's device takes it at its next sync.
 *
 * @param idToken - The signed-in admin's sign-in token.
 * @param uid - The player's account id.
 * @param count - The wanted stock, a whole number from 0 to the maximum.
 * @param fetcher - The network call (defaults to `fetch`).
 * @returns How it ended; never throws.
 */
export async function setPlayerHints(
  idToken: string,
  uid: string,
  count: number,
  fetcher: Fetcher = fetch,
): Promise<SetHintsResult> {
  try {
    const response = await fetcher("/api/admin", {
      method: "POST",
      headers: { authorization: `Bearer ${idToken}`, "content-type": "application/json" },
      body: JSON.stringify({ action: "set-hints", uid, count }),
    });
    if (response.status === 403) return { status: "forbidden" };
    if (response.status === 404) return { status: "missing" };
    if (!response.ok) return { status: "failed" };
    const parsed = z.object({ ok: z.literal(true), hints: z.number() }).safeParse(await response.json());
    return parsed.success ? { status: "ok", hints: parsed.data.hints } : { status: "failed" };
  } catch {
    return { status: "failed" };
  }
}

/**
 * Loads the admin data.
 *
 * @param idToken - The signed-in player's sign-in token.
 * @param fetcher - The network call (defaults to `fetch`).
 * @returns The data, `forbidden` for anyone but the admin, or `failed`; never throws.
 */
export async function fetchAdminData(idToken: string, fetcher: Fetcher = fetch): Promise<AdminResult> {
  try {
    const response = await fetcher("/api/admin", {
      method: "POST",
      headers: { authorization: `Bearer ${idToken}` },
    });
    if (response.status === 403) return { status: "forbidden" };
    if (!response.ok) return { status: "failed" };
    const parsed = adminReplySchema.safeParse(await response.json());
    return parsed.success ? { status: "ok", data: parsed.data } : { status: "failed" };
  } catch {
    return { status: "failed" };
  }
}
