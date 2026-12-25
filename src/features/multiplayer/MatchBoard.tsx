import { useCallback, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import {
  applyMove,
  canApplyMove,
  createInitialState,
  getLegalMoves,
  isSolved,
  serializeState,
  type GameState,
  type LevelDefinition,
  type Move,
} from "../../game/engine";
import { useI18n } from "../../hooks/useI18n";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { playSound } from "../../hooks/useSound";
import { slideRate, varyRate } from "../../services/audio/variation";
import { GameBoard, type GameBoardHandle, type GameBoardProps } from "../gameplay/GameBoard";

/** Props of {@link MatchBoard}. */
export interface MatchBoardProps {
  level: LevelDefinition;
  /** The server's board, or `undefined` while the server has already moved past this level. */
  serverState: GameState | undefined;
  /** Last board action of this player the server has applied. */
  ackSeq: number;
  /** A hint from the server, shown only while it matches the board. */
  hint: { move: Move; key: string } | undefined;
  /** Input is off (countdown, waiting for the next level, match over). */
  disabled: boolean;
  /** Sends a move to the server and returns its action number. */
  onMove(move: Move): number;
  /** Fired after the escape vehicle has driven off a solved board. */
  onSolvedExit(): void;
  /** Co-op extras: cars others hold, the lock calls and a handle for showing their live drags. */
  coop?: Pick<GameBoardProps, "holds" | "markers" | "onGrab" | "onDragMove" | "onRelease"> & {
    handleRef: RefObject<GameBoardHandle | null>;
    /** Tells the others which car this player has selected. */
    onFocus(vehicleId: string | null): void;
  };
}

/**
 * The board of a match. A move shows at once (it is checked with the engine first), and the screen
 * falls back to the server's board once the server has answered that move: if the server disagreed
 * (a co-op partner got there first), its board wins. The server stays the source of truth.
 *
 * @param props - See {@link MatchBoardProps}.
 * @returns The board with keyboard support.
 */
export function MatchBoard({ level, serverState, ackSeq, hint, disabled, onMove, onSolvedExit, coop }: MatchBoardProps) {
  const { t } = useI18n();
  const reducedMotion = useReducedMotion();
  const ownRef = useRef<GameBoardHandle>(null);
  const boardRef = coop?.handleRef ?? ownRef;
  // The latest move the server has not answered yet, with the board it leads to.
  const [pending, setPending] = useState<{ seq: number; state: GameState } | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const shown: GameState =
    serverState && (!pending || pending.seq <= ackSeq) ? serverState : (pending?.state ?? serverState ?? createInitialState(level));
  const solved = isSolved(level, shown);
  const activeHint = hint && hint.key === serializeState(shown) ? hint.move : null;
  const selected = level.vehicles.find((v) => v.id === selectedId);
  const locked = disabled || solved;

  /**
   * Selects a car (or none) and, in co-op, shows the others which one.
   *
   * @param id - Vehicle id, or `null`.
   */
  const select = (id: string | null) => {
    setSelectedId(id);
    coop?.onFocus(id);
  };

  /**
   * Names a vehicle for screen readers.
   *
   * @param id - Vehicle id.
   * @returns Localised name.
   */
  const nameOf = useCallback(
    (id: string) => (id === level.escapeVehicleId ? t("game.escapeVehicle") : t("game.vehicle", { name: id })),
    [level.escapeVehicleId, t],
  );

  /**
   * Applies a move on screen and sends it.
   *
   * @param move - The move.
   */
  const handleMove = (move: Move) => {
    if (locked || !canApplyMove(level, shown, move)) return;
    const seq = onMove(move);
    setPending({ seq, state: applyMove(level, shown, move) });
    const length = level.vehicles.find((v) => v.id === move.vehicleId)?.length ?? 2;
    const distance = Math.abs(move.toRow - move.fromRow) + Math.abs(move.toCol - move.fromCol);
    playSound("vehicle-slide", { rate: slideRate(length, distance) });
    playSound("vehicle-snap", { delay: 0.14, rate: varyRate(length === 3 ? 0.9 : 1) });
    setMessage(t("game.moved", { name: nameOf(move.vehicleId), n: shown.moveCount + 1 }));
  };

  /**
   * Gentle "blocked" feedback.
   *
   * @param id - Vehicle that could not move.
   * @param direction - Attempted direction.
   */
  const handleBlocked = (id: string, direction: -1 | 1 = 1) => {
    boardRef.current?.nudge(id, direction);
    playSound("move-invalid", { rate: varyRate(1, 0.05) });
    setMessage(t("game.blocked", { name: nameOf(id) }));
  };

  /**
   * Arrow keys slide the selected vehicle (Shift = as far as possible); Enter/Space cycles vehicles.
   *
   * @param event - Key event from the focused board.
   */
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (locked) return;
    const { key } = event;
    if (key === "Enter" || key === " ") {
      event.preventDefault();
      const ids = level.vehicles.map((v) => v.id);
      const next = ids[(ids.indexOf(selectedId ?? "") + 1) % ids.length];
      select(selectedId === null ? level.escapeVehicleId : (next ?? null));
      return;
    }
    if (key === "Escape") {
      select(null);
      return;
    }
    if (!key.startsWith("Arrow")) return;
    event.preventDefault();
    if (!selected) {
      select(level.escapeVehicleId);
      return;
    }
    const horizontal = selected.orientation === "horizontal";
    // Arrow keys always mean screen directions; the grid is never mirrored.
    const direction =
      (horizontal && key === "ArrowLeft") || (!horizontal && key === "ArrowUp")
        ? -1
        : (horizontal && key === "ArrowRight") || (!horizontal && key === "ArrowDown")
          ? 1
          : 0;
    if (direction === 0) return;
    // A co-op car someone else holds cannot be moved from the keyboard either.
    if (coop?.holds?.has(selected.id)) {
      handleBlocked(selected.id, direction);
      return;
    }
    const from = shown.positions[selected.id];
    if (!from) return;
    const axis = horizontal ? "col" : "row";
    const options = getLegalMoves(level, shown)
      .filter((m) => m.vehicleId === selected.id)
      .filter((m) => Math.sign((axis === "col" ? m.toCol : m.toRow) - from[axis]) === direction);
    const chosen = event.shiftKey ? options[options.length - 1] : options[0];
    if (chosen) handleMove(chosen);
    else handleBlocked(selected.id, direction);
  };

  return (
    <>
      <GameBoard
        handleRef={boardRef}
        level={level}
        state={shown}
        selectedId={locked ? null : selectedId}
        hint={activeHint}
        solved={solved}
        reducedMotion={reducedMotion}
        paused={disabled}
        ariaLabel={t("game.boardLabel")}
        unavailableMessage={t("game.noWebgl")}
        onSelect={select}
        onMove={handleMove}
        onBlocked={(id) => handleBlocked(id)}
        onExitComplete={() => {
          playSound("level-complete");
          onSolvedExit();
        }}
        onKeyDown={handleKeyDown}
        holds={coop?.holds}
        markers={coop?.markers}
        onGrab={coop?.onGrab}
        onDragMove={coop?.onDragMove}
        onRelease={coop?.onRelease}
      />
      <p aria-live="polite" className="sr-only">
        {message}
      </p>
    </>
  );
}
