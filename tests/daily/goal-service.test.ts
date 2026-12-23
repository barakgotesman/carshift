import { beforeEach, describe, expect, it } from "vitest";
import { MAX_HINTS } from "../../src/game/hints/hint-stock";
import { onLocalChange } from "../../src/storage/change-events";
import { hintRepository } from "../../src/storage/hint-repository";
import { claimGoalClear } from "../../src/services/daily/daily-service";

const NOW = new Date(2026, 11, 23, 12, 0, 0);
const LATER = new Date(2026, 11, 24, 9, 0, 0);

describe("claimGoalClear", () => {
  beforeEach(() => window.localStorage.clear());

  it("reports progress and gives a hint on the third different level", () => {
    hintRepository.save({ count: 2, anchorMs: NOW.getTime() });
    expect(claimGoalClear("a", NOW)).toEqual({ count: 1, target: 3, completed: false, hintGranted: false });
    expect(claimGoalClear("b", NOW)).toMatchObject({ count: 2, completed: false });
    expect(hintRepository.load().count).toBe(2);
    expect(claimGoalClear("c", NOW)).toEqual({ count: 3, target: 3, completed: true, hintGranted: true });
    expect(hintRepository.load().count).toBe(3);
  });

  it("returns nothing for a level already counted today", () => {
    claimGoalClear("a", NOW);
    expect(claimGoalClear("a", NOW)).toBeUndefined();
  });

  it("gives the hint once a day, even when many more levels are cleared", () => {
    hintRepository.save({ count: 0, anchorMs: NOW.getTime() });
    for (const id of ["a", "b", "c", "d", "e", "f"]) claimGoalClear(id, NOW);
    expect(hintRepository.load().count).toBe(1);
  });

  it("completes honestly when hints are already full, adding none", () => {
    hintRepository.save({ count: MAX_HINTS, anchorMs: NOW.getTime() });
    claimGoalClear("a", NOW);
    claimGoalClear("b", NOW);
    expect(claimGoalClear("c", NOW)).toEqual({ count: 3, target: 3, completed: true, hintGranted: false });
    expect(hintRepository.load().count).toBe(MAX_HINTS);
  });

  it("announces the hint change so a mounted counter and sync can follow", () => {
    hintRepository.save({ count: 1, anchorMs: NOW.getTime() });
    claimGoalClear("a", NOW);
    claimGoalClear("b", NOW);
    const seen: string[] = [];
    const stop = onLocalChange((change) => seen.push(change.area));
    claimGoalClear("c", NOW);
    stop();
    expect(seen).toContain("hints");
  });

  it("starts a new goal the next day", () => {
    for (const id of ["a", "b", "c"]) claimGoalClear(id, NOW);
    expect(claimGoalClear("a", LATER)).toMatchObject({ count: 1, completed: false });
  });
});
