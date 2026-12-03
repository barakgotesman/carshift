// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createInitialState, isSolved, serializeState, type Move } from "../../src/game/engine";
import { createSession, levelAtState, reduceSession } from "../../src/features/gameplay/session";
import { simpleLevel } from "../engine/fixtures";
import { solveLevelSync } from "../../src/game/solver";

const level = simpleLevel;
const firstMove = (): Move => {
  const solution = solveLevelSync(level).solution;
  if (!solution?.[0]) throw new Error("fixture must be solvable");
  return solution[0];
};

describe("gameplay session reducer", () => {
  it("applies a legal move and records history", () => {
    const start = createSession(level);
    const next = reduceSession(level, start, { type: "move", move: firstMove() });
    expect(next.past).toHaveLength(1);
    expect(next.present.moveCount).toBe(1);
    // Inputs are never mutated.
    expect(start.present.moveCount).toBe(0);
  });

  it("ignores illegal moves", () => {
    const start = createSession(level);
    const bad: Move = { vehicleId: "escape", fromRow: 2, fromCol: 0, toRow: 2, toCol: 5 };
    expect(reduceSession(level, start, { type: "move", move: bad })).toBe(start);
  });

  it("undoes and redoes; undo/redo at the ends are no-ops", () => {
    let session = createSession(level);
    session = reduceSession(level, session, { type: "move", move: firstMove() });
    const afterMove = serializeState(session.present);
    session = reduceSession(level, session, { type: "undo" });
    expect(serializeState(session.present)).toBe(serializeState(createInitialState(level)));
    expect(session.future).toHaveLength(1);
    session = reduceSession(level, session, { type: "redo" });
    expect(serializeState(session.present)).toBe(afterMove);
    expect(reduceSession(level, session, { type: "redo" })).toBe(session);
    const fresh = createSession(level);
    expect(reduceSession(level, fresh, { type: "undo" })).toBe(fresh);
  });

  it("restart returns to the start and can itself be undone", () => {
    let session = createSession(level);
    session = reduceSession(level, session, { type: "move", move: firstMove() });
    const moved = serializeState(session.present);
    session = reduceSession(level, session, { type: "restart" });
    expect(session.present.moveCount).toBe(0);
    session = reduceSession(level, session, { type: "undo" });
    expect(serializeState(session.present)).toBe(moved);
  });

  it("a new move after undo discards the redo branch", () => {
    let session = createSession(level);
    session = reduceSession(level, session, { type: "move", move: firstMove() });
    session = reduceSession(level, session, { type: "undo" });
    session = reduceSession(level, session, { type: "move", move: firstMove() });
    expect(session.future).toHaveLength(0);
  });

  it("can play a full solution to a solved state", () => {
    let session = createSession(level);
    for (const move of solveLevelSync(level).solution ?? []) {
      session = reduceSession(level, session, { type: "move", move });
    }
    expect(isSolved(level, session.present)).toBe(true);
  });

  it("levelAtState starts from the given positions without mutating the level", () => {
    const session = reduceSession(level, createSession(level), { type: "move", move: firstMove() });
    const snapshot = levelAtState(level, session.present);
    expect(serializeState(createInitialState(snapshot))).toBe(serializeState(session.present));
    expect(serializeState(createInitialState(level))).not.toBe(serializeState(session.present));
  });
});
