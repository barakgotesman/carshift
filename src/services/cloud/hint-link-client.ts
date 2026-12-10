import { z } from "zod";

/**
 * The browser's side of "ask a friend for a hint": two calls to the CarShift server (the Vercel
 * Functions in `api/`). Everything the server returns is validated like any other untrusted
 * input. Nothing here touches storage; the hints themselves arrive through cloud sync.
 */

/** How a friend's "Give a hint" press ended, in terms the page can explain. */
export type GiveHintResult =
  /** The hint was recorded for the owner. */
  | "sent"
  /** This friend already gave this player a hint in the last 24 hours. */
  | "already-helped"
  /** The player already has the most friend hints allowed in 24 hours. */
  | "limit-reached"
  /** The visitor is the owner, who cannot help themselves. */
  | "own-link"
  /** The link is wrong, or the owner made a new one. */
  | "invalid-link"
  /** This network has made too many tries; wait a little. */
  | "rate-limited"
  /** The server could not be reached, or failed. */
  | "failed";

const giftReply = z.object({ result: z.enum(["sent", "already-helped", "limit-reached", "own-link"]) });
const checkReply = z.object({ result: z.enum(["can-give", "already-helped", "limit-reached", "own-link"]) });
const linkReply = z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{22}$/) });

/** The function used to call the server; replaceable in tests. */
export type Fetcher = (input: string, init: RequestInit) => Promise<Response>;

/**
 * Asks, without recording anything, whether this friend could give a hint right now. The help page
 * calls it on load so "you already helped" is shown before the card is offered, not after a press.
 *
 * @param token - The token from the link.
 * @param idToken - The visitor's sign-in token when they have one (lets the server say "this is your own link").
 * @param fetcher - The network call (defaults to `fetch`).
 * @returns `can-give` when a press would work, the reason when it would not, or `failed` when the
 *   server could not be reached (the page then still offers the card, because the press is checked again).
 */
export async function checkHint(token: string, idToken?: string, fetcher: Fetcher = fetch): Promise<GiveHintResult | "can-give"> {
  try {
    const response = await fetcher("/api/hint-gift", {
      method: "POST",
      headers: { "content-type": "application/json", ...(idToken ? { authorization: `Bearer ${idToken}` } : {}) },
      body: JSON.stringify({ token, check: true }),
    });
    if (response.status === 404) return "invalid-link";
    if (response.status === 429) return "rate-limited";
    if (!response.ok) return "failed";
    const parsed = checkReply.safeParse(await response.json());
    return parsed.success ? parsed.data.result : "failed";
  } catch {
    return "failed";
  }
}

/**
 * Records one hint from a friend for the owner of a link.
 *
 * @param token - The token from the link.
 * @param idToken - The visitor's sign-in token when they are signed in (lets the server say "this is your own link"); optional.
 * @param fetcher - The network call (defaults to `fetch`).
 * @returns How it ended; never throws.
 */
export async function giveHint(token: string, idToken?: string, fetcher: Fetcher = fetch): Promise<GiveHintResult> {
  try {
    const response = await fetcher("/api/hint-gift", {
      method: "POST",
      headers: { "content-type": "application/json", ...(idToken ? { authorization: `Bearer ${idToken}` } : {}) },
      body: JSON.stringify({ token }),
    });
    if (response.status === 404) return "invalid-link";
    if (response.status === 429) return "rate-limited";
    if (!response.ok) return "failed";
    const parsed = giftReply.safeParse(await response.json());
    return parsed.success ? parsed.data.result : "failed";
  } catch {
    return "failed";
  }
}

/**
 * Gets the signed-in player's hint link token, making it the first time.
 *
 * @param idToken - The player's sign-in token.
 * @param rotate - True to revoke the old link and make a new one.
 * @param fetcher - The network call (defaults to `fetch`).
 * @returns The token, or `undefined` when the server could not be reached or refused.
 */
export async function fetchHintLinkToken(idToken: string, rotate = false, fetcher: Fetcher = fetch): Promise<string | undefined> {
  try {
    const response = await fetcher("/api/hint-link", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${idToken}` },
      body: JSON.stringify(rotate ? { rotate: true } : {}),
    });
    if (!response.ok) return undefined;
    const parsed = linkReply.safeParse(await response.json());
    return parsed.success ? parsed.data.token : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Builds the address a friend opens. It uses the hash route, so it works from a static host
 * and the token never reaches a web server's access log.
 *
 * @param location - The page's current address parts (`origin` and `pathname`).
 * @param token - The link token.
 * @returns For example `https://carshift-roan.vercel.app/#/help/<token>`.
 */
export function hintLinkUrl(location: { origin: string; pathname: string }, token: string): string {
  return `${location.origin}${location.pathname}#/help/${token}`;
}

/**
 * Builds the WhatsApp "send this text" address (opens the app on phones and WhatsApp Web on desktop).
 *
 * @param url - The hint link.
 * @param message - The request text that goes before the link.
 * @returns A `https://wa.me/?text=...` address with the message and link together.
 */
export function whatsappHintUrl(url: string, message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`${message}\n${url}`)}`;
}

/**
 * Copies the request message and the link to the clipboard together, so one paste into any chat
 * app sends both.
 *
 * @param url - The hint link.
 * @param message - The request text that goes before the link.
 * @returns True when the clipboard accepted it.
 */
export async function copyHintLink(url: string, message: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(`${message}\n${url}`);
    return true;
  } catch {
    return false;
  }
}

/**
 * Sends the link through the system share sheet, or copies it when sharing is not available.
 *
 * @param url - The link to send.
 * @param message - The text that goes with it.
 * @returns `shared`, `copied`, `cancelled` (share sheet closed) or `failed`.
 */
export async function shareHintLink(url: string, message: string): Promise<"shared" | "copied" | "cancelled" | "failed"> {
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({ text: message, url });
      return "shared";
    } catch (error) {
      // Closing the share sheet rejects with AbortError; that is a choice, not a failure.
      if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
      // Anything else falls through to copying so the player is never stuck.
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    return "failed";
  }
}
