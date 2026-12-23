import { useCallback, useEffect, useState } from "react";
import { MAX_HINTS, msUntilNextHint, refreshStock, spendHint } from "../game/hints/hint-stock";
import { onLocalChange, onRemoteApplied } from "../storage/change-events";
import { hintRepository } from "../storage/hint-repository";

/** What {@link useHints} returns. */
export interface HintsControl {
  /** Hints available right now. */
  count: number;
  /** Most hints a player can hold. */
  max: number;
  /** Milliseconds until the next hint recharges, or `undefined` when the stock is full. */
  msUntilNext: number | undefined;
  /**
   * Spends one hint. Reads the saved stock first, so a second open tab cannot spend a hint
   * this tab no longer has.
   *
   * @returns True when a hint was spent, false when none were left.
   */
  spend(): boolean;
}

/**
 * The player's hint allowance: how many hints are left and when the next one arrives.
 * While below the maximum it re-reads the clock every second so the countdown stays live
 * and a recharged hint appears the moment it is earned.
 *
 * @returns The count, the countdown and a spend function.
 */
export function useHints(): HintsControl {
  const [stock, setStock] = useState(() => hintRepository.load());
  const [now, setNow] = useState(() => Date.now());
  const current = refreshStock(stock, now);
  const full = current.count >= MAX_HINTS;

  // A cloud sync may replace the saved allowance: read it again so the count follows.
  useEffect(() => onRemoteApplied(() => setStock(hintRepository.load())), []);

  // Hints can also be added on this device while the screen is open (a daily goal reward), so follow
  // local hint saves too. Our own spend saves the same value we already hold, so it changes nothing.
  useEffect(
    () =>
      onLocalChange((change) => {
        if (change.area === "hints") setStock(hintRepository.load());
      }),
    [],
  );

  useEffect(() => {
    // A full stock has nothing to count down, so no timer runs.
    if (full) return;
    const tick = () => setNow(Date.now());
    const id = window.setInterval(tick, 1000);
    // Background tabs throttle timers; catch up as soon as the player comes back.
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [full]);

  const spend = useCallback(() => {
    const at = Date.now();
    const latest = hintRepository.load();
    const next = spendHint(latest, at);
    setNow(at);
    if (!next) {
      setStock(latest);
      return false;
    }
    hintRepository.save(next);
    setStock(next);
    return true;
  }, []);

  return { count: current.count, max: MAX_HINTS, msUntilNext: msUntilNextHint(stock, now), spend };
}
