import { z } from "zod";

/**
 * "Play together" bookkeeping in the browser:
 *
 * - The seat (`carshift.mp-seat`, sessionStorage): room code, player id and the secret the server
 *   handed out, so a dropped connection or a reload in this tab takes the same seat back. It ends
 *   with the tab, like the room itself, and is never synced to the cloud.
 * - A pending invite (`carshift.mp-invite`, sessionStorage): the room code of an invite link this tab
 *   opened but has not joined yet, so leaving the screen (for example to change the language) keeps it.
 * - The last nickname (`carshift.mp-name`, localStorage), so it is filled in next time. It stays
 *   on this device only; the server keeps it only in memory while the room is open.
 *
 * Blocked or full storage is swallowed, and everything read back is validated.
 */
const SEAT_KEY = "carshift.mp-seat";
const NAME_KEY = "carshift.mp-name";
const INVITE_KEY = "carshift.mp-invite";

const seatSchema = z.object({
  v: z.literal(1),
  code: z.string().min(1).max(16),
  playerId: z.string().min(1).max(32),
  token: z.string().min(1).max(64),
});

/** A seat this tab holds in a room. */
export interface SavedSeat {
  code: string;
  playerId: string;
  token: string;
}

/**
 * Runs a storage call, ignoring storage that is blocked or full.
 *
 * @param action - The call.
 * @returns Its result, or `undefined` when storage failed.
 */
function safely<T>(action: () => T): T | undefined {
  try {
    return action();
  } catch {
    return undefined;
  }
}

/** Reads and writes the multiplayer seat and nickname. */
export const multiplayerSeatRepository = {
  /**
   * Reads the seat this tab holds.
   *
   * @returns The seat, or `undefined`.
   */
  loadSeat(): SavedSeat | undefined {
    const raw = safely(() => sessionStorage.getItem(SEAT_KEY));
    if (!raw) return undefined;
    const parsed = safely(() => seatSchema.safeParse(JSON.parse(raw)));
    return parsed?.success ? { code: parsed.data.code, playerId: parsed.data.playerId, token: parsed.data.token } : undefined;
  },

  /**
   * Remembers the seat this tab holds.
   *
   * @param seat - The seat.
   */
  saveSeat(seat: SavedSeat): void {
    safely(() => sessionStorage.setItem(SEAT_KEY, JSON.stringify({ v: 1, ...seat })));
  },

  /** Forgets the seat (the player left, was removed, or the room closed). */
  clearSeat(): void {
    safely(() => sessionStorage.removeItem(SEAT_KEY));
  },

  /**
   * Reads the room code of an invite this tab opened but has not joined yet.
   *
   * @returns The code, or `undefined`.
   */
  loadInvite(): string | undefined {
    const raw = safely(() => sessionStorage.getItem(INVITE_KEY)) ?? "";
    return /^[A-Z0-9]{1,16}$/.test(raw) ? raw : undefined;
  },

  /**
   * Remembers an invite's room code until it is joined, so stepping away (to Settings to change the
   * language, say) and coming back does not lose it.
   *
   * @param code - Room code from the invite link.
   */
  saveInvite(code: string): void {
    safely(() => sessionStorage.setItem(INVITE_KEY, code));
  },

  /** Forgets the pending invite (it was joined, or the player left that room). */
  clearInvite(): void {
    safely(() => sessionStorage.removeItem(INVITE_KEY));
  },

  /**
   * Reads the last nickname.
   *
   * @returns The name, or an empty string.
   */
  loadName(): string {
    const raw = safely(() => localStorage.getItem(NAME_KEY)) ?? "";
    return raw.slice(0, 32);
  },

  /**
   * Remembers the nickname for next time.
   *
   * @param name - The cleaned nickname.
   */
  saveName(name: string): void {
    safely(() => localStorage.setItem(NAME_KEY, name));
  },
};
