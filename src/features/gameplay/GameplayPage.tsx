import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { BUILT_IN_LEVELS, DIFFICULTY_ORDER, getLevelById, getLevelNumber, getNextLevel } from "../../data/level-packs";
import { LEVEL_OPTIMALS } from "../../data/level-optimals";
import { useAchievements } from "../../hooks/useAchievements";
import { frontierIndex, isLevelUnlocked } from "../../game/progression/unlock";
import { PlateKey } from "../../components/common/PlateKey";
import { SegmentClock, SegmentDisplay } from "../../components/common/SegmentDisplay";
import {
  canApplyMove,
  blockCells,
  getLegalMoves,
  isSolved,
  serializeState,
  type LevelDefinition,
  type Move,
} from "../../game/engine";
import { formatCountdown } from "../../game/hints/hint-stock";
import { solveLevel } from "../../game/solver";
import { levelRepository } from "../../storage/level-repository";
import { useHints } from "../../hooks/useHints";
import { useI18n } from "../../hooks/useI18n";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { useProgress } from "../../hooks/useProgress";
import { playSound } from "../../hooks/useSound";
import { slideRate, varyRate } from "../../services/audio/variation";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useSettings } from "../../hooks/useSettings";
import { useStopwatch } from "../../hooks/useStopwatch";
import { compareRun, type RunComparison } from "../../storage/progress-repository";
import { formatTime } from "../../utils/format-time";
import { claimDailyClear, claimGoalClear, type GoalClaim } from "../../services/daily/daily-service";
import { claimWeeklyClear, type WeeklyClaim } from "../../services/daily/weekly-service";
import { CompletionDialog } from "./CompletionDialog";
import { ModalDialog } from "../../components/common/ModalDialog";
import { PauseDialog } from "./PauseDialog";
import { GameBoard, type GameBoardHandle } from "./GameBoard";
import { isGoldRun } from "../../game/rating/gold";
import { activeSessionRepository } from "../../storage/active-session-repository";
import { HELP_EVENT } from "../how-to-play/help-events";
import { createSession, levelAtState, reduceSession, restoreSession } from "./session";

/** What the completion dialog shows about the run that just finished. */
interface RunResult extends RunComparison {
  moves: number;
  timeMs: number;
  /** Player's best move count after this run. */
  bestMoves: number;
  /** Player's fastest time after this run. */
  bestTimeMs: number;
  /** Achievements this run unlocked (ids), for the completion dialog. */
  achievements: string[];
  /** This run earned the gold medal. */
  gold: boolean;
  /** Set when this clear counted toward today's daily puzzle streak. */
  daily?: { streak: number; newBest: boolean };
  /** Set when this clear counted toward today's gentle daily goal. */
  goal?: GoalClaim;
  /** Set when this clear counted as this week's challenge. */
  weekly?: WeeklyClaim;
}

/**
 * Finds out whether a rock or a broken car is what stops a vehicle sliding one way.
 *
 * @param level - The level (its blocks).
 * @param vehicle - The vehicle that cannot slide.
 * @param from - Where the vehicle is now.
 * @param direction - -1 toward row/col 0, +1 toward the far side.
 * @returns The kind of block right in its way, or `undefined` when it is something else (or the edge).
 */
function blockBeyond(
  level: LevelDefinition,
  vehicle: LevelDefinition["vehicles"][number],
  from: { row: number; col: number },
  direction: -1 | 1,
): "rock" | "wreck" | undefined {
  const horizontal = vehicle.orientation === "horizontal";
  // The cell just past the vehicle's leading end in that direction.
  const row = horizontal ? from.row : direction > 0 ? from.row + vehicle.length : from.row - 1;
  const col = horizontal ? (direction > 0 ? from.col + vehicle.length : from.col - 1) : from.col;
  return level.obstacles?.find((block) => blockCells(block).some((c) => c.row === row && c.col === col))?.kind;
}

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
  const { loaded, progress } = useProgress();
  const builtIn = levelId ? getLevelById(levelId) : undefined;
  // Maps from My Maps live in IndexedDB, so they resolve asynchronously.
  const [stored, setStored] = useState<{ id: string; level?: LevelDefinition } | null>(null);
  useEffect(() => {
    if (!levelId || builtIn) return;
    let cancelled = false;
    levelRepository
      .getById(levelId)
      .then((level) => {
        if (!cancelled) setStored({ id: levelId, level });
      })
      .catch(() => {
        if (!cancelled) setStored({ id: levelId });
      });
    return () => {
      cancelled = true;
    };
  }, [levelId, builtIn]);

  const loading = !builtIn && stored?.id !== levelId;
  const level = builtIn ?? (stored && stored.id === levelId ? stored.level : undefined);
  if (loading) return <p className="py-10">…</p>;
  // Ordered progression: a bundled level opens only once the one before it is cleared. Wait for the saved
  // progress first, so a level that is really open is not shown as locked for a moment.
  if (builtIn && !loaded) return <p className="py-10">…</p>;
  if (builtIn) {
    const completed = new Set(Object.keys(progress));
    if (!isLevelUnlocked(BUILT_IN_LEVELS, completed, builtIn.id)) {
      const upTo = BUILT_IN_LEVELS[Math.min(frontierIndex(BUILT_IN_LEVELS, completed), BUILT_IN_LEVELS.length - 1)]!;
      const upToNumber = getLevelNumber(upTo.id);
      return (
        <div role="status" className="flex flex-col items-start gap-4 py-10">
          <h1 className="font-display text-2xl font-black uppercase">{t("game.lockedTitle")}</h1>
          <p>{t("game.lockedBody", { m: upToNumber })}</p>
          <PlateKey to={`/play/${upTo.id}`} tone="orange" icon="play">
            {t("game.lockedGo", { m: upToNumber })}
          </PlateKey>
          <Link to="/levels" className="font-semibold text-sun underline underline-offset-4">
            {t("game.levels")}
          </Link>
        </div>
      );
    }
  }
  if (!level) {
    return (
      <div className="flex flex-col items-start gap-4 py-10">
        <p>{t("game.levelNotFound")}</p>
        <Link to="/levels" className="font-semibold text-sun underline underline-offset-4">
          {t("game.levels")}
        </Link>
      </div>
    );
  }
  return <GameSession key={level.id} level={level} custom={!builtIn} />;
}

/**
 * A play session for one level: owns undo/redo history, selection, hints,
 * keyboard input and the completion dialog. Rules live in the engine; the
 * Three.js board only draws the state this component holds.
 *
 * @param props - The level to play, and whether it is a user-made map (not in the built-in pack).
 * @returns The full gameplay screen.
 */
function GameSession({ level, custom }: { level: LevelDefinition; custom: boolean }) {
  const { t } = useI18n();
  const reducedMotion = useReducedMotion();
  const { markPlayed, recordCompletion, progress } = useProgress();
  const { settings } = useSettings();
  const { report: reportAchievement } = useAchievements();
  const hints = useHints();
  // Phones up to 419 px wide cannot fit level info and stats side by side at full size, so the
  // digits shrink a little and the decorative difficulty squares (the text says it too) are hidden.
  const narrow = useMediaQuery("(max-width: 419px)");
  const levelDigitHeight = narrow ? 22 : 26;
  const statDigitHeight = narrow ? 20 : 24;
  // A level left half-played (another screen, a reload) is picked up again: the arrangement, the
  // undo/redo history and the clock. Read once, validated against this level before use.
  const [saved] = useState(() => activeSessionRepository.load(level.id));
  const [restored] = useState(() => restoreSession(level, saved));
  const watch = useStopwatch(restored && saved ? saved.elapsedMs : 0);
  const [paused, setPaused] = useState(false);
  // A play in progress was found: ask whether to continue it or start over before anything runs.
  const [choosing, setChoosing] = useState(restored !== undefined);
  // The help dialog (opened from the header, outside this screen) also rests the clock and the board.
  const [helpOpen, setHelpOpen] = useState(false);
  useEffect(() => {
    const onHelp = (event: Event) => setHelpOpen((event as CustomEvent<boolean>).detail === true);
    window.addEventListener(HELP_EVENT, onHelp);
    return () => window.removeEventListener(HELP_EVENT, onHelp);
  }, []);
  // The clock and the board stay on hold while the game is paused, the question is open or help is read.
  const holding = paused || choosing || helpOpen;
  const [result, setResult] = useState<RunResult | null>(null);
  // "Next level" keeps the player on the board: the old board slides out, then the route changes and the
  // new board slides in. `leaving` is the slide-out; `arriving` was set by the previous level's slide-out.
  const navigate = useNavigate();
  const location = useLocation();
  const [leavingTo, setLeavingTo] = useState<string | null>(null);
  const [arriving] = useState(() => (location.state as { chained?: boolean } | null)?.chained === true);
  // What the player used during this attempt, for the achievements. A restart begins a new attempt, so
  // undos and hints reset with it; restarts keep counting. A play picked up from a save cannot say what
  // was used before, so it is marked "resumed" until the player starts fresh.
  const assist = useRef({ undos: 0, hints: 0, restarts: 0, resumed: restored !== undefined });
  // Latest saved progress, read when a run finishes (before it is recorded).
  const progressRef = useRef(progress);
  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);
  const boardRef = useRef<GameBoardHandle>(null);
  const [session, dispatch] = useReducer(
    (current: ReturnType<typeof createSession>, action: Parameters<typeof reduceSession>[2]) =>
      reduceSession(level, current, action),
    level,
    (initial) => restored ?? createSession(initial),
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

  // Keep the play saved as it changes, and once more when leaving the screen, so coming back (or
  // reloading) resumes it. A solved level, or one back at its start with no history, is forgotten.
  const latest = useRef({ session, solved, read: watch.read });
  const { read: readWatch } = watch;
  // Refreshed in an effect (not during render), before the saving effects below run.
  useEffect(() => {
    latest.current = { session, solved, read: readWatch };
  }, [session, solved, readWatch]);
  const persist = useCallback(() => {
    const { session: current, solved: done, read } = latest.current;
    if (done || (current.past.length === 0 && current.future.length === 0)) activeSessionRepository.clear(level.id);
    else activeSessionRepository.save(level.id, { ...current, elapsedMs: read() });
  }, [level.id]);
  useEffect(() => {
    persist();
  }, [persist, session, solved]);
  useEffect(() => persist, [persist]);

  // One rule decides whether the clock runs: it has started (first move), the game
  // is not paused and the level is not solved. This also resumes it after an undo
  // out of a solved position.
  const { begun, start: startWatch, pause: pauseWatch } = watch;
  useEffect(() => {
    if (!begun) return;
    if (holding || solved) pauseWatch();
    else startWatch();
  }, [begun, holding, solved, startWatch, pauseWatch]);

  // Switching tabs or minimising pauses the game, so time away is never counted.
  useEffect(() => {
    const onHide = () => {
      // While the "continue or start fresh" question is open the game is already on hold; pausing
      // too would show the Pause popup right after the player answers it.
      if (document.hidden && begun && !solved && !choosing) setPaused(true);
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [begun, solved, choosing]);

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

  // Tint the page background by difficulty (see data-band in index.css); removed again on leaving
  // so the other screens keep the default lamp.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.band = level.difficulty;
    return () => {
      delete root.dataset.band;
    };
  }, [level.difficulty]);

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
      // The clock starts on the first move, so time spent thinking before it is free.
      watch.start();
      // Sound only after the engine accepted the move: a swoosh, then the settle "tock"
      // scheduled to land roughly when the slide animation ends.
      // Trucks sound deeper than cars and every play differs a little, so repeats do not sound robotic.
      const length = level.vehicles.find((v) => v.id === move.vehicleId)?.length ?? 2;
      const distance = Math.abs(move.toRow - move.fromRow) + Math.abs(move.toCol - move.fromCol);
      playSound("vehicle-slide", { rate: slideRate(length, distance) });
      playSound("vehicle-snap", { delay: 0.14, rate: varyRate(length === 3 ? 0.9 : 1) });
      setCelebrated(false);
      setMessage(t("game.moved", { name: nameOf(move.vehicleId), n: session.present.moveCount + 1 }));
    },
    [level, session.present, t, nameOf, watch],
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
    (id: string, direction: -1 | 1 = 1, cause?: "rock" | "wreck") => {
      boardRef.current?.nudge(id, direction);
      playSound("move-invalid", { rate: varyRate(1, 0.05) });
      // Name what stopped it when it was a rock or a broken car: a car never moves them.
      setMessage(
        cause === "rock"
          ? t("game.blockedByRock", { name: nameOf(id) })
          : cause === "wreck"
            ? t("game.blockedByWreck", { name: nameOf(id) })
            : t("game.blocked", { name: nameOf(id) }),
      );
    },
    [t, nameOf],
  );

  /**
   * Answers a press on a rock or a broken car, which never move (gentle, never punishing).
   *
   * @param kind - Which kind of block was pressed.
   */
  const handleObstacle = useCallback(
    (kind: "rock" | "wreck") => {
      playSound("move-invalid", { rate: varyRate(0.9, 0.05) });
      setMessage(t(kind === "rock" ? "game.obstacleRock" : "game.obstacleWreck"));
    },
    [t],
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
        handleBlocked(selected.id, direction, blockBeyond(level, selected, from, direction));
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

  /** Tells the player no hints are left and when the next one arrives. */
  const announceNoHints = () => {
    setMessage(t("game.hintNoneLeft", { time: formatCountdown(hints.msUntilNext ?? 0) }));
    playSound("move-invalid");
  };

  /**
   * Asks the solver for the next move from the current arrangement. Each new hint costs one
   * from the allowance (see `useHints`); showing the hint that is already on the board again
   * is free, and a position with no hint costs nothing.
   */
  const requestHint = async () => {
    if (solved) return;
    const key = presentKey;
    // A hint already on the board for this exact arrangement is shown again at no cost.
    const free = activeHint !== null;
    if (!free && hints.count <= 0) {
      announceNoHints();
      return;
    }
    setMessage(t("game.hintLoading"));
    const result = await solveLevel(levelAtState(level, session.present), HINT_BUDGET);
    // Ignore the answer if the player has already changed the board.
    if (presentKeyRef.current !== key) return;
    const move = result.solution?.[0];
    if (!move) {
      setMessage(t("game.hintNone"));
      return;
    }
    // Charge only once a hint is really delivered. spend() re-reads the saved stock, so it can
    // refuse even when this screen still showed a hint (for example after another tab used it).
    if (!free && !hints.spend()) {
      announceNoHints();
      return;
    }
    setHint({ move, key });
    assist.current.hints += 1;
    playSound("hint");
    setMessage(t("game.hintMove", { name: nameOf(move.vehicleId) }));
  };

  /**
   * Runs an undo/redo/restart action and resets transient UI.
   *
   * @param type - History action.
   */
  const runHistory = (type: "undo" | "redo" | "restart") => {
    dispatch({ type });
    // Restarting begins a fresh timed attempt; undo and redo keep the clock going.
    if (type === "restart") {
      watch.reset();
      assist.current = { undos: 0, hints: 0, restarts: assist.current.restarts + 1, resumed: false };
    } else if (type === "undo") {
      assist.current.undos += 1;
    }
    setResult(null);
    // The control deck is exempt from the global click sound, so history keys click here.
    playSound("ui-click");
    setCelebrated(false);
    setSelectedId(null);
    setMessage("");
  };

  /**
   * Pauses or resumes the game (the clock follows through the effect above).
   *
   * @param next - True to pause, false to resume.
   */
  const setPausedWithSound = (next: boolean) => {
    playSound("ui-click");
    setPaused(next);
  };

  // The player's saved record for this level (fastest time and fewest moves), if any.
  const record = progress[level.id];

  const showComplete = solved && celebrated;

  /**
   * Moves on to the next level with a slide: the dialog closes and the board slides away, then
   * the route changes (the next board slides in). With reduced motion it changes at once.
   *
   * @param id - Id of the next level.
   */
  const goNext = (id: string) => {
    playSound("ui-click");
    if (reducedMotion) {
      navigate(`/play/${id}`);
      return;
    }
    setLeavingTo(id);
  };

  // Finish the slide-out. The animation end event moves on; the timer is a safety net in case the
  // event never fires (a hidden tab, or the animation being switched off by a setting).
  useEffect(() => {
    if (!leavingTo) return;
    const timer = window.setTimeout(() => navigate(`/play/${leavingTo}`, { state: { chained: true } }), 400);
    return () => window.clearTimeout(timer);
  }, [leavingTo, navigate]);
  const rank = DIFFICULTY_ORDER.indexOf(level.difficulty);

  return (
    <div className="game-screen mx-auto flex w-full max-w-xl flex-col gap-3 pb-3 pt-3 tall:gap-5 tall:pb-5">
      {/* HUD plate: level details (back key, level number, difficulty) on the left; run stats (moves, time) on the right. */}
      {/* flex-wrap: if the three groups still do not fit on one line (a 320 px phone), the stats drop to
          their own line instead of overlapping the level details. */}
      <div className="plate plate-night flex flex-wrap items-center justify-between gap-x-2 gap-y-2 px-3 py-2.5 sm:gap-x-3 tall:py-4">
        <PlateKey
          to={custom ? "/my-maps" : "/levels"}
          icon="back"
          size="icon"
          tone="night"
          label={t(custom ? "game.myMaps" : "game.levels")}
          className="rtl:[&_svg]:-scale-x-100"
        />
        <div className="flex min-w-0 flex-col items-center gap-1.5 tall:gap-2.5">
          {custom ? (
            // User-made maps have no pack number; their title is the heading.
            <h1 className="well max-w-[11rem] truncate px-2.5 py-1.5 text-sm font-bold">{level.title}</h1>
          ) : (
            <h1 className="flex items-center gap-2" aria-label={t("game.levelHeading", { n: number })}>
              <span aria-hidden="true" className="text-xs font-bold uppercase tracking-wider text-muted">
                {t("hud.level")}
              </span>
              <span className="well px-2.5 py-1.5">
                {/* Wide enough for the number: a fixed 2 digits clamped every level past 99 to "99". */}
                <SegmentDisplay value={number} digits={Math.max(2, String(number).length)} tone="paper" height={levelDigitHeight} />
              </span>
            </h1>
          )}
          <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
            <span aria-hidden="true" className="flex gap-0.5 max-[419px]:hidden">
              {DIFFICULTY_ORDER.map((band, i) => (
                <span
                  key={band}
                  className="h-2 w-2 rounded-[1px] bg-sun"
                  style={{ opacity: i <= rank ? 1 : 0.2 }}
                />
              ))}
            </span>
            {t(`difficulty.${level.difficulty}` as const)}
          </span>
        </div>
        {/* Run stats: moves and time share one recessed panel, so they read as one group and the
            level details on the left read as another. The divider is a shape cue, not just spacing. */}
        <div className="well flex grow items-stretch justify-center">
          <div className="flex flex-col items-center gap-1.5 px-2.5 py-2">
            <span aria-hidden="true" className="text-xs font-bold uppercase tracking-wider text-muted">
              {t("hud.moves")}
            </span>
            <SegmentDisplay value={present.moveCount} digits={3} tone="sun" height={statDigitHeight} />
            <span className="sr-only">{t("game.moves", { n: present.moveCount })}</span>
            {/* Personal record for this level, shown only once the level has been solved: a dash
                before that would say nothing. */}
            {record ? (
              <span className="text-xs font-semibold tabular-nums text-muted">{t("hud.best", { value: record.bestMoves })}</span>
            ) : null}
          </div>
          {settings.showTimer ? (
            // Logical border (not divide-x, which is always the left edge): the divider sits between
            // the two columns in both text directions.
            <div className="flex flex-col items-center gap-1.5 border-s border-paper/15 px-2.5 py-2">
              <span aria-hidden="true" className="text-xs font-bold uppercase tracking-wider text-muted">
                {t("hud.time")}
              </span>
              {/* Same lit-segment look as the move counter. The text label is not live: announcing
                  every second would drown out the game messages. */}
              <SegmentClock ms={watch.displayMs} tone="paper" height={statDigitHeight} />
              <span className="sr-only">{t("game.time", { time: formatTime(watch.displayMs) })}</span>
              {record?.bestTimeMs !== undefined ? (
                <span dir="ltr" className="text-xs font-semibold tabular-nums text-muted">
                  {t("hud.best", { value: formatTime(record.bestTimeMs) })}
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      <div
        inert={showComplete || holding || leavingTo !== null}
        className={`board-region min-h-0 flex-1 ${leavingTo ? "board-out" : arriving && !reducedMotion ? "board-in" : ""}`}
        onAnimationEnd={(event) => {
          // Only the slide-out of this region itself counts, not animations of anything inside it.
          if (leavingTo && event.target === event.currentTarget && event.animationName.startsWith("board-out")) {
            navigate(`/play/${leavingTo}`, { state: { chained: true } });
          }
        }}
      >
        <GameBoard
          handleRef={boardRef}
          paused={holding}
          onObstacle={handleObstacle}
          level={level}
          state={present}
          selectedId={solved ? null : selectedId}
          hint={activeHint}
          solved={solved}
          reducedMotion={reducedMotion}
          ariaLabel={level.obstacles?.length ? `${t("game.boardLabel")} ${t("game.boardBlocks")}` : t("game.boardLabel")}
          unavailableMessage={t("game.noWebgl")}
          onSelect={handleSelect}
          onMove={handleMove}
          onBlocked={handleBlocked}
          onExitComplete={() => {
            playSound("level-complete");
            setCelebrated(true);
            // The clock stopped when the level was solved, so this is the run's final time.
            const timeMs = Math.round(watch.read());
            const previous = progressRef.current[level.id];
            const comparison = compareRun(previous, present.moveCount, timeMs);
            // Gold: the exact shortest solution with no hint, undo or restart (see isGoldRun).
            const gold = isGoldRun({
              moves: present.moveCount,
              optimal: LEVEL_OPTIMALS[level.id] ?? optimal,
              custom,
              ...assist.current,
            });
            // Report before the result is shown, so the dialog can list what this run unlocked.
            const unlockedNow = reportAchievement(
              {
                type: "run",
                levelId: level.id,
                custom,
                moves: present.moveCount,
                timeMs,
                ...(optimal !== undefined ? { optimal } : {}),
                ...assist.current,
                firstClear: !previous,
                gold,
                at: new Date(),
              },
              // The completion dialog lists them itself, so no toast on top of it.
              { toast: false },
            );
            // Counts only when this is today's daily puzzle and has not been counted yet today.
            const daily = custom ? undefined : claimDailyClear(level.id);
            // The gentle goal: a different bundled level each time. Reaching it also feeds the
            // "goal days" achievements, reported after the run so both lists end up in the dialog.
            const goal = custom ? undefined : claimGoalClear(level.id);
            const goalUnlocked = goal?.completed
              ? reportAchievement({ type: "daily-goal" }, { toast: false })
              : [];
            // The weekly challenge: only the week's own level counts, and only its first clear that week.
            const weekly = custom ? undefined : claimWeeklyClear(level.id, present.moveCount);
            const weeklyUnlocked = weekly
              ? reportAchievement({ type: "weekly-challenge", perfect: weekly.perfect }, { toast: false })
              : [];
            setResult({
              ...comparison,
              achievements: [...unlockedNow, ...goalUnlocked, ...weeklyUnlocked],
              ...(weekly ? { weekly } : {}),
              gold,
              ...(daily ? { daily } : {}),
              ...(goal ? { goal } : {}),
              moves: present.moveCount,
              timeMs,
              bestMoves: Math.min(previous?.bestMoves ?? present.moveCount, present.moveCount),
              bestTimeMs: Math.min(previous?.bestTimeMs ?? timeMs, timeMs),
            });
            recordCompletion(level.id, present.moveCount, timeMs, gold);
          }}
          onKeyDown={handleKeyDown}
        />
      </div>

      <div className="flex flex-col gap-3">
        {/* Status messages (selection, moves, hints, blocked feedback) are for screen readers only:
            sighted players see all of this on the board itself (selection ring, hint ghost, nudge),
            so a visible text line would just be noise. The live region stays in the page so
            assistive technology keeps announcing every change politely. */}
        <p aria-live="polite" className="sr-only">
          {message || t("game.hintHelp")}
        </p>

        {/* Control deck. Vehicles are moved by dragging them (or with the arrow keys once one is
            selected), so there are no on-screen arrow keys: they only repeated what the board teaches. */}
        <div className="deck plate plate-night flex flex-col gap-3 p-3 tall:gap-4 tall:p-4">
          <div className="flex gap-2 tall:gap-3">
            <PlateKey
              size="tile"
              icon="undo"
              disabled={session.past.length === 0}
              onClick={() => runHistory("undo")}
            >
              <span className="deck-label">{t("game.undo")}</span>
            </PlateKey>
            <PlateKey
              size="tile"
              icon="redo"
              disabled={session.future.length === 0}
              onClick={() => runHistory("redo")}
            >
              <span className="deck-label">{t("game.redo")}</span>
            </PlateKey>
            <PlateKey size="tile" icon="restart" onClick={() => runHistory("restart")}>
              <span className="deck-label">{t("game.restart")}</span>
            </PlateKey>
            <PlateKey size="tile" icon="pause" disabled={solved} onClick={() => setPausedWithSound(true)}>
              <span className="deck-label">{t("game.pause")}</span>
            </PlateKey>
            <PlateKey
              size="tile"
              // Empty stock turns the key from yellow to plain paper, so the state is not colour alone:
              // the count badge says it in text as well. The countdown to the next hint is on the
              // levels screen, not here.
              tone={hints.count > 0 ? "sun" : "paper"}
              icon="hint"
              disabled={solved}
              className="relative"
              onClick={() => void requestHint()}
            >
              {/* Visible count (hidden from assistive tech: the sr-only line below says it in words). */}
              <span
                aria-hidden="true"
                className="absolute end-1.5 top-1 text-xs font-black tabular-nums leading-none"
              >
                {hints.count}
              </span>
              <span className="deck-label">{t("game.hint")}</span>{" "}
              <span className="sr-only">{t("game.hintsLeft", { n: hints.count, max: hints.max })}</span>
            </PlateKey>
          </div>
        </div>
      </div>

      {choosing ? (
        <ModalDialog title={t("resume.title")} onEscape={() => setChoosing(false)}>
          <p className="text-sm text-muted">{t("resume.note")}</p>
          {/* The saved run in the game's own lit-digit style, like the counters on the game screen. */}
          <div className="well flex items-stretch justify-center">
            <div className="flex flex-col items-center gap-1.5 px-5 py-3">
              <span aria-hidden="true" className="text-xs font-bold uppercase tracking-wider text-muted">
                {t("hud.moves")}
              </span>
              <SegmentDisplay value={present.moveCount} digits={3} tone="sun" height={36} />
              <span className="sr-only">{t("game.moves", { n: present.moveCount })}</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 border-s border-paper/15 px-5 py-3">
              <span aria-hidden="true" className="text-xs font-bold uppercase tracking-wider text-muted">
                {t("hud.time")}
              </span>
              <SegmentClock ms={watch.displayMs} tone="paper" height={36} />
              <span className="sr-only">{t("game.time", { time: formatTime(watch.displayMs) })}</span>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <PlateKey tone="orange" size="lg" icon="play" onClick={() => {
              playSound("ui-click");
              setChoosing(false);
            }}>
              {t("resume.continue")}
            </PlateKey>
            <PlateKey
              icon="restart"
              onClick={() => {
                playSound("ui-click");
                // A true fresh start: the saved history goes too (a plain restart would keep it for undo).
                dispatch({ type: "reset" });
                watch.reset();
                assist.current = { undos: 0, hints: 0, restarts: assist.current.restarts, resumed: false };
                setResult(null);
                setCelebrated(false);
                setSelectedId(null);
                setMessage("");
                setChoosing(false);
              }}
            >
              {t("resume.fresh")}
            </PlateKey>
          </div>
        </ModalDialog>
      ) : null}

      {paused && !solved && !choosing ? (
        <PauseDialog
          elapsedMs={watch.displayMs}
          leaveTo={custom ? "/my-maps" : "/levels"}
          leaveLabel={t(custom ? "game.myMaps" : "game.levels")}
          onResume={() => setPausedWithSound(false)}
          onRestart={() => {
            setPaused(false);
            runHistory("restart");
          }}
        />
      ) : null}

      {showComplete && result && !leavingTo ? (
        <CompletionDialog
          levelNumber={custom ? undefined : number}
          moves={result.moves}
          timeMs={result.timeMs}
          bestMoves={result.bestMoves}
          bestTimeMs={result.bestTimeMs}
          newMovesRecord={result.newMovesRecord}
          newTimeRecord={result.newTimeRecord}
          optimal={LEVEL_OPTIMALS[level.id] ?? optimal}
          achievements={result.achievements}
          gold={result.gold}
          daily={result.daily}
          goal={result.goal}
          weekly={result.weekly}
          nextLevelId={nextLevel?.id}
          custom={custom}
          onNext={goNext}
          onReplay={() => runHistory("restart")}
        />
      ) : null}
    </div>
  );
}
