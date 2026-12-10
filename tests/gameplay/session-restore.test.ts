// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { getLegalMoves } from "../../src/game/engine";
import { STARTER_LEVELS } from "../../src/data/built-in-levels/starter";
import { createSession, reduceSession, restoreSession } from "../../src/features/gameplay/session";
import { activeSessionRepository } from "../../src/storage/active-session-repository";

const level = STARTER_LEVELS[0]!;

/** A session a few moves in, built through the real reducer. */
function played(moves = 3) {
  let session = createSession(level);
  for (let i = 0; i < moves; i += 1) {
    const move = getLegalMoves(level, session.present)[0]!;
    session = reduceSession(level, session, { type: "move", move });
  }
  return session;
}

beforeEach(() => window.sessionStorage.clear());

describe("saving a half-played level", () => {
  it("returns what was saved, including the history and the clock", () => {
    const session = played();
    activeSessionRepository.save(level.id, { ...session, elapsedMs: 12_345 });
    const loaded = activeSessionRepository.load(level.id);
    expect(loaded?.present).toEqual(session.present);
    expect(loaded?.past).toEqual(session.past);
    expect(loaded?.elapsedMs).toBe(12_345);
    expect(restoreSession(level, loaded)?.present).toEqual(session.present);
  });

  it("forgets a level when cleared, and keeps other levels", () => {
    const session = played();
    activeSessionRepository.save("a", { ...session, elapsedMs: 1 });
    activeSessionRepository.save("b", { ...session, elapsedMs: 2 });
    activeSessionRepository.clear("a");
    expect(activeSessionRepository.load("a")).toBeUndefined();
    expect(activeSessionRepository.load("b")?.elapsedMs).toBe(2);
  });

  it("treats damaged storage as nothing saved", () => {
    window.sessionStorage.setItem("carshift.active-session", "{not json");
    expect(activeSessionRepository.load(level.id)).toBeUndefined();
    window.sessionStorage.setItem("carshift.active-session", JSON.stringify({ schemaVersion: 9, sessions: {} }));
    expect(activeSessionRepository.load(level.id)).toBeUndefined();
  });

  it("keeps only the most recent levels", () => {
    const session = played(1);
    for (let i = 0; i < 20; i += 1) activeSessionRepository.save(`level-${i}`, { ...session, elapsedMs: i });
    expect(activeSessionRepository.load("level-0")).toBeUndefined();
    expect(activeSessionRepository.load("level-19")).toBeDefined();
  });
});

describe("restoring a session", () => {
  it("returns nothing when nothing was saved", () => {
    expect(restoreSession(level, undefined)).toBeUndefined();
  });

  it("refuses an arrangement that does not belong to this level", () => {
    const session = played();
    const wrongVehicles = { ...session.present, positions: { ...session.present.positions, ghost: { row: 0, col: 0 } } };
    expect(restoreSession(level, { ...session, present: wrongVehicles })).toBeUndefined();
  });

  it("refuses overlapping or off-board positions, even deep in the history", () => {
    const session = played();
    const ids = Object.keys(session.present.positions);
    const overlapping = {
      ...session.present,
      positions: Object.fromEntries(ids.map((id) => [id, { row: 0, col: 0 }])),
    };
    expect(restoreSession(level, { ...session, past: [overlapping, ...session.past] })).toBeUndefined();
    const offBoard = { ...session.present, positions: { ...session.present.positions, [ids[0]!]: { row: 40, col: 40 } } };
    expect(restoreSession(level, { ...session, present: offBoard })).toBeUndefined();
  });
});

describe("starting fresh", () => {
  it("throws away the whole history, unlike restart which stays undoable", () => {
    const session = played();
    const restarted = reduceSession(level, session, { type: "restart" });
    expect(restarted.past.length).toBeGreaterThan(0);
    const fresh = reduceSession(level, session, { type: "reset" });
    expect(fresh).toEqual(createSession(level));
    expect(fresh.past).toHaveLength(0);
    expect(fresh.future).toHaveLength(0);
  });
});
