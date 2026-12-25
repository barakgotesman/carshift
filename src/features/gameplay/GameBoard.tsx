import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type KeyboardEvent,
  type Ref,
} from "react";
import {
  blockCells,
  buildOccupancy,
  canApplyMove,
  isObstacleId,
  type StaticBlock,
  type GameState,
  type LevelDefinition,
  type Move,
} from "../../game/engine";
import {
  BOARD_PADDING,
  BoardRenderer,
  BoardScene,
  PointerController,
} from "../../game/rendering";
import { computeDragBounds } from "./drag-bounds";

/** Imperative actions the parent can ask the board to play. */
export interface GameBoardHandle {
  /** Plays the gentle "blocked" nudge on a vehicle. */
  nudge(vehicleId: string, direction: -1 | 1): void;
  /** Co-op: draws a vehicle where another player is dragging it right now. */
  showRemoteDrag(vehicleId: string, axisPosition: number): void;
}

/** Co-op: who holds a car, for its ring and its badge. */
export interface HoldInfo {
  /** The holder's colour (`#rrggbb`). */
  color: string;
  /** One character for the badge (their initial). */
  initial: string;
  /** Their nickname, for the badge's tooltip. */
  name: string;
}

/** Props of {@link GameBoard}. */
export interface GameBoardProps {
  level: LevelDefinition;
  /** Authoritative engine state; the board only draws it. */
  state: GameState;
  selectedId: string | null;
  /** Suggested move to preview, or `null`. */
  hint: Move | null;
  /** When true the escape vehicle drives off and input is ignored. */
  solved: boolean;
  reducedMotion: boolean;
  ariaLabel: string;
  /** Shown when WebGL is unavailable. */
  unavailableMessage: string;
  onSelect(vehicleId: string | null): void;
  /** Asks the session to apply a move (the engine validates it). */
  onMove(move: Move): void;
  /** Reports an attempt to move a vehicle that cannot move. */
  onBlocked(vehicleId: string): void;
  /** Reports a press on a rock or a broken car, which never move. */
  onObstacle?(kind: "rock" | "wreck"): void;
  /** Stops the decorative smoke while the game is on hold (paused, or asking to continue). */
  paused?: boolean;
  /** Fired after the escape vehicle has driven off the board. */
  onExitComplete(): void;
  onKeyDown(event: KeyboardEvent<HTMLDivElement>): void;
  handleRef?: Ref<GameBoardHandle>;
  /** Co-op: vehicles other players hold right now. They cannot be dragged here, and wear the holder's ring and badge. */
  holds?: ReadonlyMap<string, HoldInfo>;
  /**
   * Co-op: every other player looking at or holding each car (vehicle id → players). Each gets a small
   * badge with their initial pinned to the car's corner, so players see where the others are.
   */
  markers?: ReadonlyMap<string, readonly HoldInfo[]>;
  /** Co-op: a press on a vehicle asks for its lock. */
  onGrab?(vehicleId: string): void;
  /** Co-op: where the held vehicle is being dragged (row or column along its lane, fractional). */
  onDragMove?(vehicleId: string, axisPosition: number): void;
  /** Co-op: the vehicle was let go (with or without a move). */
  onRelease?(vehicleId: string): void;
}

/**
 * Tells whether a fixed block covers a cell.
 *
 * @param block - A rock or a broken car.
 * @param row - Cell row.
 * @param col - Cell column.
 * @returns `true` when the cell is one of the block's cells.
 */
function blockCoversCell(block: StaticBlock, row: number, col: number): boolean {
  return blockCells(block).some((cell) => cell.row === row && cell.col === col);
}

/** Objects that exist only while the WebGL board is mounted. */
interface BoardRuntime {
  scene: BoardScene;
  renderer: BoardRenderer;
  pointer: PointerController;
}

/**
 * React host for the Three.js board.
 *
 * It creates the renderer once per level (never per render), forwards pointer
 * intent to the parent, and mirrors engine state into the scene. No state is
 * updated per animation frame: all frame-by-frame work happens in GSAP and
 * Three.js, outside React.
 *
 * @param props - See {@link GameBoardProps}.
 * @returns A focusable, size-constrained board container.
 */
export function GameBoard(props: GameBoardProps) {
  const { level, state, selectedId, hint, solved, reducedMotion, handleRef } = props;
  const hostRef = useRef<HTMLDivElement>(null);
  const runtime = useRef<BoardRuntime | null>(null);
  // Latest props for long-lived pointer callbacks (avoids re-creating the renderer).
  const live = useRef(props);
  const [failed, setFailed] = useState(false);
  // Co-op: where other players are dragging their held cars right now (fractional lane position).
  const [remoteDrags, setRemoteDrags] = useState<Record<string, number>>({});

  useEffect(() => {
    live.current = props;
  });

  useImperativeHandle(
    handleRef,
    () => ({
      nudge: (vehicleId, direction) => runtime.current?.renderer.nudge(vehicleId, direction),
      showRemoteDrag: (vehicleId, axisPosition) => {
        runtime.current?.renderer.setDragPosition(vehicleId, axisPosition);
        // The holder's badge follows the car while they drag it.
        setRemoteDrags((current) => ({ ...current, [vehicleId]: axisPosition }));
      },
    }),
    [],
  );

  // Create the scene, renderer and pointer controller once per level.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let board: BoardRuntime;
    try {
      const scene = new BoardScene(host, level.board.rows, level.board.cols);
      const renderer = new BoardRenderer(
        scene,
        level,
        live.current.state.positions,
        live.current.reducedMotion,
      );
      const pointer = new PointerController(scene.canvas, scene.mapper, {
        hitTest: ({ row, col }) => {
          // Occupancy comes from the engine state, never from what is drawn.
          const grid = buildOccupancy(level, live.current.state);
          const id = grid[row]?.[col] ?? undefined;
          // A rock or broken car is not a vehicle: it answers with a small shake and is never selected.
          if (isObstacleId(id)) {
            renderer.shakeObstacle(row, col);
            const block = level.obstacles?.find((b) => blockCoversCell(b, row, col));
            if (block) live.current.onObstacle?.(block.kind);
            return undefined;
          }
          return id;
        },
        beginDrag: (vehicleId) => {
          const { state: current } = live.current;
          live.current.onSelect(vehicleId);
          if (live.current.solved) return undefined;
          // Co-op: a car another player is holding answers with a nudge and is not dragged here.
          if (live.current.holds?.has(vehicleId)) {
            renderer.nudge(vehicleId, 1);
            live.current.onBlocked(vehicleId);
            return undefined;
          }
          // The engine's legal range, not pixels, bounds the drag.
          const bounds = computeDragBounds(level, current, vehicleId);
          if (!bounds) {
            // Nothing can slide: give a tiny nudge instead of silently ignoring the drag.
            renderer.nudge(vehicleId, 1);
            live.current.onBlocked(vehicleId);
            return undefined;
          }
          live.current.onGrab?.(vehicleId);
          return bounds;
        },
        onDrag: (vehicleId, axisPosition) => {
          renderer.setDragPosition(vehicleId, axisPosition);
          live.current.onDragMove?.(vehicleId, axisPosition);
        },
        onDrop: (vehicleId, snapped, bounds) => {
          const { state: current } = live.current;
          // Co-op: the lock goes once the car is let go (a move made below releases it on the server too).
          queueMicrotask(() => live.current.onRelease?.(vehicleId));
          const position = current.positions[vehicleId];
          if (!position || snapped === bounds.start) {
            // No move: glide back to the engine position.
            void renderer.sync(current.positions, true);
            return;
          }
          const move: Move =
            bounds.axis === "col"
              ? { vehicleId, fromRow: position.row, fromCol: position.col, toRow: position.row, toCol: snapped }
              : { vehicleId, fromRow: position.row, fromCol: position.col, toRow: snapped, toCol: position.col };
          // A move the engine rejects must not leave the vehicle where it was dragged.
          if (!canApplyMove(level, current, move)) {
            void renderer.sync(current.positions, true);
            return;
          }
          live.current.onMove(move);
        },
        onTap: (vehicleId) => {
          if (live.current.solved) return;
          live.current.onSelect(vehicleId ?? null);
        },
      });
      board = { scene, renderer, pointer };
      // The cars settle onto the board as the level opens.
      renderer.playIntro();
    } catch {
      // No WebGL (or context creation failed): show a message instead of crashing.
      // The failure is only discoverable by touching the DOM, so state must be set here.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFailed(true);
      return;
    }
    runtime.current = board;
    return () => {
      board.pointer.dispose();
      board.renderer.dispose();
      board.scene.dispose();
      runtime.current = null;
    };
  }, [level]);

  // Mirror engine positions (moves, undo, redo, restart) into the scene.
  useEffect(() => {
    void runtime.current?.renderer.sync(state.positions, true);
  }, [state.positions]);

  useEffect(() => {
    runtime.current?.renderer.setSelected(selectedId);
  }, [selectedId]);

  useEffect(() => {
    runtime.current?.renderer.showHint(hint);
  }, [hint]);

  // Co-op: ring the cars other players hold. When a car is let go without a move, its drawn position
  // may still be mid-drag, so the board goes back to the engine positions.
  const holds = props.holds;
  const heldBefore = useRef<ReadonlyMap<string, HoldInfo> | undefined>(undefined);
  useEffect(() => {
    const board = runtime.current;
    if (!board) return;
    board.renderer.setHolds(new Map([...(holds ?? new Map<string, HoldInfo>())].map(([id, hold]) => [id, hold.color])));
    const released = [...(heldBefore.current?.keys() ?? [])].some((id) => !holds?.has(id));
    if (released) void board.renderer.sync(live.current.state.positions, true);
    heldBefore.current = holds;
    // A new level builds a new renderer, which starts without rings: draw them again.
  }, [holds, level]);

  // A live drag ends with a move or a release: the badge then sits on the engine cell again.
  useEffect(() => {
    // Clearing a mirror of the remote drags when the authoritative positions or locks change.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRemoteDrags({});
  }, [holds, state.positions]);

  useEffect(() => {
    runtime.current?.renderer.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  // The smoke from broken cars is decoration: it rests while the game is on hold.
  const paused = props.paused ?? false;
  useEffect(() => {
    runtime.current?.renderer.setAmbientPaused(paused);
  }, [paused]);

  // When solved, drive the escape vehicle off, then tell the parent.
  useEffect(() => {
    if (!solved) return;
    let cancelled = false;
    void (async () => {
      await runtime.current?.renderer.playExit();
      if (!cancelled) live.current.onExitComplete();
    })();
    return () => {
      cancelled = true;
    };
  }, [solved]);

  const cols = level.board.cols + 2 * BOARD_PADDING;
  const rows = level.board.rows + 2 * BOARD_PADDING;
  return (
    // The region is a size container: the board takes the largest square that fits both
    // its width and its height, so a level never needs page scrolling to be played.
    <div className="flex h-full w-full items-center justify-center [container-type:size]">
      <div
        role="group"
        tabIndex={0}
        aria-label={props.ariaLabel}
        onKeyDown={props.onKeyDown}
        // The grid is never mirrored in RTL: keep it left-to-right.
        dir="ltr"
        className="relative mx-auto select-none rounded-[1.4rem] drop-shadow-[0_18px_22px_rgb(0_0_0/0.55)]"
        style={{
          aspectRatio: `${cols} / ${rows}`,
          width: `min(100cqw, calc(100cqh * ${cols / rows}))`,
        }}
      >
        <div ref={hostRef} className="absolute inset-0" />
        {/* Co-op: a badge with each other player's initial pinned to the car they are looking at or holding. */}
        {props.markers && props.markers.size > 0 && !failed
          ? [...props.markers].flatMap(([vehicleId, players]) => players.map((hold, index) => {
              const vehicle = level.vehicles.find((v) => v.id === vehicleId);
              const position = state.positions[vehicleId];
              if (!vehicle || !position) return null;
              const drag = remoteDrags[vehicleId];
              const row = vehicle.orientation === "vertical" && drag !== undefined ? drag : position.row;
              const col = vehicle.orientation === "horizontal" && drag !== undefined ? drag : position.col;
              // Board cells map onto the container as (padding + cell) / (cells + 2 * padding).
              return (
                <span
                  key={`${vehicleId}:${hold.name}`}
                  title={hold.name}
                  aria-hidden="true"
                  className="pointer-events-none absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full font-display font-black text-night shadow-[0_2px_4px_rgb(0_0_0/0.45)] outline outline-2 outline-night"
                  style={{
                    // Two players on one car: their badges sit side by side along its top edge.
                    left: `${((BOARD_PADDING + col + 0.12 + index * 0.4) / cols) * 100}%`,
                    top: `${((BOARD_PADDING + row + 0.12) / rows) * 100}%`,
                    width: `${(0.46 / cols) * 100}%`,
                    aspectRatio: "1",
                    fontSize: `calc(${(0.26 / cols) * 100}cqw)`,
                    background: hold.color,
                  }}
                >
                  {hold.initial}
                </span>
              );
            }))
          : null}
        {failed ? (
          <p role="alert" className="absolute inset-0 grid place-items-center p-6 text-center font-semibold">
            {props.unavailableMessage}
          </p>
        ) : null}
      </div>
    </div>
  );
}
