import {
  applyMove,
  canApplyMove,
  createInitialState,
  serializeState,
  type GameState,
  type LevelDefinition,
  type Move,
} from "../../game/engine";

/**
 * Undo/redo history for one play session. Every entry is an immutable
 * engine `GameState`, so restoring history can never disagree with the rules.
 */
export interface SessionState {
  /** Earlier states, oldest first. */
  past: GameState[];
  /** The state currently shown on the board. */
  present: GameState;
  /** States undone and available to redo, nearest first. */
  future: GameState[];
}

/** Things the player can do to a session. */
export type SessionAction =
  | { type: "move"; move: Move }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "restart" };

/**
 * Starts a fresh session at the level's initial arrangement.
 *
 * @param level - A validated level.
 * @returns A session with empty history.
 */
export function createSession(level: LevelDefinition): SessionState {
  return { past: [], present: createInitialState(level), future: [] };
}

/**
 * Pure reducer for gameplay history.
 *
 * Restart is itself undoable, so a misplaced tap never destroys progress
 * (experimentation is never punished). Illegal moves are ignored, because the
 * engine, not the UI, is the source of truth.
 *
 * @param level - Static level data.
 * @param session - Current session.
 * @param action - What the player did.
 * @returns The next session (the same object when nothing changed).
 */
export function reduceSession(
  level: LevelDefinition,
  session: SessionState,
  action: SessionAction,
): SessionState {
  switch (action.type) {
    case "move": {
      if (!canApplyMove(level, session.present, action.move)) return session;
      return {
        past: [...session.past, session.present],
        present: applyMove(level, session.present, action.move),
        // A new move starts a new timeline, so the old redo branch is dropped.
        future: [],
      };
    }
    case "undo": {
      const previous = session.past[session.past.length - 1];
      if (!previous) return session;
      return {
        past: session.past.slice(0, -1),
        present: previous,
        future: [session.present, ...session.future],
      };
    }
    case "redo": {
      const [next, ...rest] = session.future;
      if (!next) return session;
      return { past: [...session.past, session.present], present: next, future: rest };
    }
    case "restart": {
      const initial = createInitialState(level);
      // Already at the start arrangement: nothing to do.
      if (serializeState(initial) === serializeState(session.present)) return session;
      return { past: [...session.past, session.present], present: initial, future: [] };
    }
  }
}

/**
 * Builds a copy of a level whose starting positions are the given state, so
 * the solver can compute a hint from wherever the player currently is.
 *
 * @param level - Original level.
 * @param state - Current state.
 * @returns A new level; the input is not mutated.
 */
export function levelAtState(level: LevelDefinition, state: GameState): LevelDefinition {
  return {
    ...level,
    vehicles: level.vehicles.map((vehicle) => {
      const position = state.positions[vehicle.id];
      return position ? { ...vehicle, row: position.row, col: position.col } : vehicle;
    }),
  };
}
