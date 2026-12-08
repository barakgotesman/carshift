import { z } from "zod";
import { notifyLocalChange } from "./change-events";
import { FULL_HINT_STOCK, MAX_HINTS, type HintStock } from "../game/hints/hint-stock";

/**
 * The hint allowance lives in localStorage (tiny and read on the game screen). All access
 * goes through this module; components never touch storage. Persisted data is validated
 * on read and falls back to a full allowance, so corrupt or blocked storage never locks
 * a player out of hints (and never crashes the game).
 *
 * This is local to the browser: clearing site data resets it to full. That is inherent to
 * a no-backend game and is not an anti-cheat mechanism.
 *
 * Versions:
 * - 1: `{ count, anchorMs }`.
 */
const STORAGE_KEY = "carshift.hints";
const CURRENT_VERSION = 1;

const hintSchema = z.object({
  schemaVersion: z.literal(CURRENT_VERSION),
  count: z.number().int().min(0).max(MAX_HINTS),
  anchorMs: z.number().finite().min(0),
});

/** Storage contract for the hint allowance (replaceable later). */
export interface HintRepository {
  /** Reads the saved allowance, or a full one when nothing valid is saved. */
  load(): HintStock;
  /** Saves the allowance. Failures (quota, blocked storage) are swallowed. */
  save(stock: HintStock): void;
}

export const hintRepository: HintRepository = {
  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return FULL_HINT_STOCK;
      const parsed = hintSchema.safeParse(JSON.parse(raw));
      if (!parsed.success) return FULL_HINT_STOCK;
      return { count: parsed.data.count, anchorMs: parsed.data.anchorMs };
    } catch {
      // Storage blocked/unavailable or corrupt JSON: start from a full allowance.
      return FULL_HINT_STOCK;
    }
  },
  save(stock) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ schemaVersion: CURRENT_VERSION, ...stock }));
      notifyLocalChange({ area: "hints" });
    } catch {
      // Quota/blocked storage must never break the game.
    }
  },
};
