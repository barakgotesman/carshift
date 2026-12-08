// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  FULL_HINT_STOCK,
  HINT_RECHARGE_MS,
  MAX_HINTS,
  addHints,
  FRIEND_HINT_WINDOW_MS,
  MAX_FRIEND_HINTS_PER_WINDOW,
  formatCountdown,
  msUntilNextHint,
  refreshStock,
  spendHint,
  type HintStock,
} from "../../src/game/hints/hint-stock";

const T0 = 1_700_000_000_000;

describe("hint allowance rules", () => {
  it("holds 7 hints and recharges one every 2 hours", () => {
    expect(MAX_HINTS).toBe(7);
    expect(HINT_RECHARGE_MS).toBe(2 * 60 * 60 * 1000);
  });

  it("starts a new player with a full allowance", () => {
    expect(FULL_HINT_STOCK.count).toBe(MAX_HINTS);
    expect(msUntilNextHint(FULL_HINT_STOCK, T0)).toBeUndefined();
  });

  it("spends one hint at a time and starts the recharge clock on the first spend", () => {
    const first = spendHint(FULL_HINT_STOCK, T0);
    expect(first).toEqual({ count: 6, anchorMs: T0 });
    expect(msUntilNextHint(first as HintStock, T0)).toBe(HINT_RECHARGE_MS);
  });

  it("refuses to spend when none are left", () => {
    let stock: HintStock | undefined = FULL_HINT_STOCK;
    for (let i = 0; i < MAX_HINTS; i++) stock = spendHint(stock as HintStock, T0);
    expect(stock?.count).toBe(0);
    expect(spendHint(stock as HintStock, T0)).toBeUndefined();
  });

  it("does not delay the next recharge when a hint is spent mid-cycle", () => {
    const afterFirst = spendHint(FULL_HINT_STOCK, T0) as HintStock;
    // One hour later the player spends another: the original cycle must keep running.
    const later = T0 + HINT_RECHARGE_MS / 2;
    const afterSecond = spendHint(afterFirst, later) as HintStock;
    expect(afterSecond.count).toBe(5);
    expect(msUntilNextHint(afterSecond, later)).toBe(HINT_RECHARGE_MS / 2);
  });

  it("credits one hint exactly when 2 hours have passed, not before", () => {
    const empty: HintStock = { count: 0, anchorMs: T0 };
    expect(refreshStock(empty, T0 + HINT_RECHARGE_MS - 1).count).toBe(0);
    expect(refreshStock(empty, T0 + HINT_RECHARGE_MS).count).toBe(1);
  });

  it("credits several hints after a long absence and caps at the maximum", () => {
    const empty: HintStock = { count: 0, anchorMs: T0 };
    expect(refreshStock(empty, T0 + 3 * HINT_RECHARGE_MS).count).toBe(3);
    const long = refreshStock(empty, T0 + 100 * HINT_RECHARGE_MS);
    expect(long.count).toBe(MAX_HINTS);
    expect(msUntilNextHint({ count: 0, anchorMs: T0 }, T0 + 100 * HINT_RECHARGE_MS)).toBeUndefined();
  });

  it("keeps the part of a cycle that has already elapsed", () => {
    const stock: HintStock = { count: 0, anchorMs: T0 };
    // 2.5 cycles later: two hints earned, half a cycle still to run toward the third.
    const now = T0 + 2.5 * HINT_RECHARGE_MS;
    expect(refreshStock(stock, now).count).toBe(2);
    expect(msUntilNextHint(stock, now)).toBe(HINT_RECHARGE_MS / 2);
  });

  it("counts down while below the maximum", () => {
    const stock: HintStock = { count: 2, anchorMs: T0 };
    expect(msUntilNextHint(stock, T0 + 60_000)).toBe(HINT_RECHARGE_MS - 60_000);
  });

  it("does not freeze recharging when the device clock moves backwards", () => {
    const stock: HintStock = { count: 0, anchorMs: T0 + 10 * HINT_RECHARGE_MS };
    // "Now" is far before the anchor: the cycle restarts from now instead of waiting for the future.
    expect(refreshStock(stock, T0).anchorMs).toBe(T0);
    expect(msUntilNextHint(stock, T0)).toBe(HINT_RECHARGE_MS);
  });

  it("never mutates the stock it is given", () => {
    const stock: HintStock = { count: 3, anchorMs: T0 };
    const copy = { ...stock };
    spendHint(stock, T0 + HINT_RECHARGE_MS);
    refreshStock(stock, T0 + HINT_RECHARGE_MS);
    expect(stock).toEqual(copy);
  });
});

describe("formatCountdown", () => {
  it("formats hours, minutes and seconds", () => {
    expect(formatCountdown(HINT_RECHARGE_MS)).toBe("2:00:00");
    expect(formatCountdown(59 * 60_000 + 5_000)).toBe("0:59:05");
    expect(formatCountdown(0)).toBe("0:00:00");
  });

  it("rounds up so it never reads zero before the hint is ready", () => {
    expect(formatCountdown(1)).toBe("0:00:01");
    expect(formatCountdown(1_001)).toBe("0:00:02");
  });

  it("treats negative input as zero", () => {
    expect(formatCountdown(-5_000)).toBe("0:00:00");
  });
});

describe("hints given by friends", () => {
  it("allows 3 friend hints per rolling 24 hours", () => {
    expect(MAX_FRIEND_HINTS_PER_WINDOW).toBe(3);
    expect(FRIEND_HINT_WINDOW_MS).toBe(24 * 60 * 60 * 1000);
  });

  it("adds hints and keeps the running recharge cycle", () => {
    const stock: HintStock = { count: 2, anchorMs: T0 };
    expect(addHints(stock, 1, T0 + 1000)).toEqual({ count: 3, anchorMs: T0 });
  });

  it("never goes above the maximum, and ends the cycle when it gets there", () => {
    expect(addHints({ count: 6, anchorMs: T0 }, 3, T0 + 5)).toEqual({ count: MAX_HINTS, anchorMs: T0 + 5 });
  });

  it("ignores zero and negative amounts", () => {
    const stock: HintStock = { count: 2, anchorMs: T0 };
    expect(addHints(stock, 0, T0)).toEqual(stock);
    expect(addHints(stock, -4, T0)).toEqual(stock);
  });

  it("credits recharged hints before adding the gift", () => {
    // One full cycle elapsed: 1 earned, then +1 gift.
    expect(addHints({ count: 0, anchorMs: T0 }, 1, T0 + HINT_RECHARGE_MS).count).toBe(2);
  });
});
