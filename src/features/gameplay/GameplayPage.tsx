import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { Link, useParams } from "react-router-dom";
import { getLevelById, getLevelNumber, getNextLevel } from "../../data/level-packs";
import { Icon, type IconName } from "../../components/common/Icon";
import {
  canApplyMove,
  getLegalMoves,
  isSolved,
  serializeState,
  type LevelDefinition,
  type Move,
} from "../../game/engine";
import { solveLevel } from "../../game/solver";
import { useI18n } from "../../hooks/useI18n";
import { useProgress } from "../../hooks/useProgress";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { CompletionDialog } from "./CompletionDialog";
import { GameBoard, type GameBoardHandle } from "./GameBoard";
import { createSession, levelAtState, reduceSession } from "./session";

/** Shared look of the round-cornered control buttons (44px+ touch targets). */
const BUTTON_CLASS =
  "inline-flex min-h-12 min-w-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl border border-line bg-surface px-2 py-1 text-xs font-semibold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 enabled:active:scale-95 disabled:cursor-not-allowed disabled:opacity-45";

/** Hint search limits: small so a hint always arrives quickly. */
const HINT_BUDGET = { maxVisitedStates: 200_000, timeLimitMs: 3_000 } as const;

/**
 * Route component for `/play/:levelId`: resolves the level and mounts a
 * session keyed by level id, so switching levels always starts clean.
 *
 * @returns The gameplay screen, or a "level not found" message.
 */
export function GameplayPage() {
  const { levelId } = useParams();
  const { t } = useI18n();
  const level = levelId ? getLevelById(levelId) : undefined;
  if (!level) {
    return (
      <div className="flex flex-col items-start gap-4 py-10">
        <p>{t("game.levelNotFound")}</p>
        <Link to="/levels" className="font-semibold text-brand underline">
          {t("game.levels")}
        </Link>
      </div>
    );
  }
  return <GameSession key={level.id} level={level} />;
}

/** One action button in the bottom bar. */
function BarButton(props: {
  icon: IconName;
  label: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" className={BUTTON_CLASS} disabled={props.disabled} onClick={props.onClick}>
      <Icon name={props.icon} />
      <span>{props.label}</span>
    </button>
  );
}

/**
 * A play session for one level: owns undo/redo history, selection, hints,
 * keyboard input and the completion dialog. Rules live in the engine; the
 * Three.js board only draws the state this component holds.
 *
 * @param props - The level to play.
 * @returns The full gameplay screen.
 */
function GameSession({ level }: { level: LevelDefinition }) {
  const { t } = useI18n();
  const reducedMotion = useReducedMotion();
  const { markPlayed, recordCompletion } = useProgress();
  const boardRef = useRef<GameBoardHandle>(null);
  const [session, dispatch] = useReducer(
    (current: ReturnType<typeof createSession>, action: Parameters<typeof reduceSession>[2]) =>
      reduceSession(level, current, action),
    level,
    createSession,
  );
  const { present } = session;
  const presentKey = serializeState(present);
  const solved = isSolved(level, present);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [celebrated, setCelebrated] = useState(false);
  const [message, setMessage] = useState("");
  const [hint, setHint] = useState<{ move: Move; key: string } | null>(null);
  const [optimal, setOptimal] = useState<number | undefined>();
  // Latest state key, so a slow hint search can tell whether it went stale.
  const presentKeyRef = useRef(presentKey);
  useEffect(() => {
    presentKeyRef.current = presentKey;
  }, [presentKey]);

  // Remember which level was opened so "Continue" can resume here.
  useEffect(() => {
    markPlayed(level.id);
  }, [markPlayed, level.id]);

  // Solve the untouched level once to show "best possible" on completion.
  useEffect(() => {
    const abort = new AbortController();
    void solveLevel(level, { ...HINT_BUDGET, signal: abort.signal }).then((result) => {
      if (!abort.signal.aborted && result.solvable) setOptimal(result.minimumMoves);
    });
    return () => abort.abort();
  }, [level]);

  const number = getLevelNumber(level.id);
  const nextLevel = getNextLevel(level.id);
  // A hint only applies to the exact arrangement it was computed for.
  const activeHint = hint && hint.key === presentKey ? hint.move : null;
  const selected = level.vehicles.find((v) => v.id === selectedId);

  /**
   * Gets a screen-reader/visible name for a vehicle.
   *
   * @param id - Vehicle id.
   * @returns Localised description.
   */
  const nameOf = useCallback(
    (id: string) => (id === level.escapeVehicleId ? t("game.escapeVehicle") : t("game.vehicle", { name: id })),
    [level.escapeVehicleId, t],
  );

  /**
   * Applies a move through the engine-backed reducer.
   *
   * @param move - Move proposed by drag or keyboard.
   */
  const handleMove = useCallback(
    (move: Move) => {
      if (!canApplyMove(level, session.present, move)) return;
      dispatch({ type: "move", move });
      setCelebrated(false);
      setMessage(t("game.moved", { name: nameOf(move.vehicleId), n: session.present.moveCount + 1 }));
    },
    [level, session.present, t, nameOf],
  );

  /**
   * Selects a vehicle and announces it.
   *
   * @param id - Vehicle id, or `null` to clear.
   */
  const handleSelect = useCallback(
    (id: string | null) => {
      setSelectedId(id);
      setMessage(id ? t("game.selected", { name: nameOf(id) }) : t("game.deselected"));
    },
    [t, nameOf],
  );

  /**
   * Reports and animates a blocked attempt (gentle, never punishing).
   *
   * @param id - Vehicle that could not move.
   * @param direction - Direction that was attempted.
   */
  const handleBlocked = useCallback(
    (id: string, direction: -1 | 1 = 1) => {
      boardRef.current?.nudge(id, direction);
      setMessage(t("game.blocked", { name: nameOf(id) }));
    },
    [t, nameOf],
  );

  /**
   * Slides the selected vehicle along its lane.
   *
   * @param direction - -1 toward row/col 0, +1 toward the far side.
   * @param far - Slide as far as legally possible instead of a single cell.
   */
  const slideSelected = useCallback(
    (direction: -1 | 1, far = false) => {
      if (!selected || solved) return;
      const from = session.present.positions[selected.id];
      if (!from) return;
      const axis = selected.orientation === "horizontal" ? "col" : "row";
      // Candidate destinations in the requested direction, nearest first.
      const options = getLegalMoves(level, session.present)
        .filter((m) => m.vehicleId === selected.id)
        .filter((m) => Math.sign((axis === "col" ? m.toCol : m.toRow) - from[axis]) === direction);
      const chosen = far ? options[options.length - 1] : options[0];
      if (!chosen) {
        handleBlocked(selected.id, direction);
        return;
      }
      handleMove(chosen);
    },
    [selected, solved, session.present, level, handleBlocked, handleMove],
  );

  /**
   * Keyboard control for the board: Enter/Space cycles vehicles, arrows
   * slide the selection (Shift = as far as possible), Escape clears it.
   *
   * @param event - Key event from the focused board.
   */
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (solved) return;
    const { key } = event;
    if (key === "Enter" || key === " ") {
      event.preventDefault();
      const ids = level.vehicles.map((v) => v.id);
      const next = ids[(ids.indexOf(selectedId ?? "") + 1) % ids.length];
      // First press starts at the escape vehicle: it is the one that matters most.
      handleSelect(selectedId === null ? level.escapeVehicleId : (next ?? null));
    } else if (key === "Escape") {
      handleSelect(null);
    } else if (key.startsWith("Arrow")) {
      event.preventDefault();
      if (!selected) {
        handleSelect(level.escapeVehicleId);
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
      if (direction !== 0) slideSelected(direction, event.shiftKey);
    }
  };

  /** Asks the solver for the next move from the current arrangement. */
  const requestHint = async () => {
    if (solved) return;
    const key = presentKey;
    setMessage(t("game.hintLoading"));
    const result = await solveLevel(levelAtState(level, session.present), HINT_BUDGET);
    // Ignore the answer if the player has already changed the board.
    if (presentKeyRef.current !== key) return;
    const move = result.solution?.[0];
    if (!move) {
      setMessage(t("game.hintNone"));
      return;
    }
    setHint({ move, key });
    setMessage(t("game.hintMove", { name: nameOf(move.vehicleId) }));
  };

  /**
   * Runs an undo/redo/restart action and resets transient UI.
   *
   * @param type - History action.
   */
  const runHistory = (type: "undo" | "redo" | "restart") => {
    dispatch({ type });
    setCelebrated(false);
    setSelectedId(null);
    setMessage("");
  };

  const horizontal = selected?.orientation !== "vertical";
  const controlsDisabled = !selected || solved;
  const showComplete = solved && celebrated;

  return (
    <div className="flex flex-col gap-3 pt-1">
      <div className="flex items-center justify-between gap-2">
        <Link
          to="/levels"
          className="inline-flex min-h-11 items-center gap-1 rounded-xl pe-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <span className="rtl:-scale-x-100">
            <Icon name="back" />
          </span>
          {t("game.levels")}
        </Link>
        <div className="text-center">
          <h1 className="text-lg font-extrabold leading-tight">
            {t("game.levelHeading", { n: number })}
          </h1>
          <p className="text-xs text-muted">
            {t(`difficulty.${level.difficulty}` as const)}
          </p>
        </div>
        <p className="min-w-20 text-end text-sm font-semibold tabular-nums">
          {t("game.moves", { n: present.moveCount })}
        </p>
      </div>

      <div inert={showComplete}>
        <GameBoard
          handleRef={boardRef}
          level={level}
          state={present}
          selectedId={solved ? null : selectedId}
          hint={activeHint}
          solved={solved}
          reducedMotion={reducedMotion}
          ariaLabel={t("game.boardLabel")}
          unavailableMessage={t("game.noWebgl")}
          onSelect={handleSelect}
          onMove={handleMove}
          onBlocked={handleBlocked}
          onExitComplete={() => {
            setCelebrated(true);
            recordCompletion(level.id, present.moveCount);
          }}
          onKeyDown={handleKeyDown}
        />
      </div>

      <p aria-live="polite" className="min-h-10 text-center text-sm text-muted">
        {message || t("game.hintHelp")}
      </p>

      {/* The board is never mirrored, so neither are its direction buttons. */}
      <div dir="ltr" className="flex justify-center gap-3">
        <BarButton
          icon={horizontal ? "left" : "up"}
          label={t(horizontal ? "game.moveLeft" : "game.moveUp")}
          disabled={controlsDisabled}
          onClick={() => slideSelected(-1)}
        />
        <BarButton
          icon={horizontal ? "right" : "down"}
          label={t(horizontal ? "game.moveRight" : "game.moveDown")}
          disabled={controlsDisabled}
          onClick={() => slideSelected(1)}
        />
      </div>

      <div className="flex gap-2 pb-2">
        <BarButton
          icon="undo"
          label={t("game.undo")}
          disabled={session.past.length === 0}
          onClick={() => runHistory("undo")}
        />
        <BarButton
          icon="redo"
          label={t("game.redo")}
          disabled={session.future.length === 0}
          onClick={() => runHistory("redo")}
        />
        <BarButton icon="restart" label={t("game.restart")} onClick={() => runHistory("restart")} />
        <BarButton icon="hint" label={t("game.hint")} disabled={solved} onClick={() => void requestHint()} />
      </div>

      {showComplete ? (
        <CompletionDialog
          moves={present.moveCount}
          optimal={optimal}
          nextLevelId={nextLevel?.id}
          onReplay={() => runHistory("restart")}
        />
      ) : null}
    </div>
  );
}
