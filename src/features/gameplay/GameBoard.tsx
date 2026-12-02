import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type KeyboardEvent,
  type Ref,
} from "react";
import {
  buildOccupancy,
  findVehicle,
  getLegalMoves,
  type GameState,
  type LevelDefinition,
  type Move,
} from "../../game/engine";
import {
  BOARD_PADDING,
  BoardRenderer,
  BoardScene,
  PointerController,
  type DragBounds,
} from "../../game/rendering";

/** Imperative actions the parent can ask the board to play. */
export interface GameBoardHandle {
  /** Plays the gentle "blocked" nudge on a vehicle. */
  nudge(vehicleId: string, direction: -1 | 1): void;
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
  /** Fired after the escape vehicle has driven off the board. */
  onExitComplete(): void;
  onKeyDown(event: KeyboardEvent<HTMLDivElement>): void;
  handleRef?: Ref<GameBoardHandle>;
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

  useEffect(() => {
    live.current = props;
  });

  useImperativeHandle(
    handleRef,
    () => ({
      nudge: (vehicleId, direction) => runtime.current?.renderer.nudge(vehicleId, direction),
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
          return grid[row]?.[col] ?? undefined;
        },
        beginDrag: (vehicleId): DragBounds | undefined => {
          const { state: current } = live.current;
          const vehicle = findVehicle(level, vehicleId);
          const position = current.positions[vehicleId];
          live.current.onSelect(vehicleId);
          if (!vehicle || !position || live.current.solved) return undefined;
          const moves = getLegalMoves(level, current).filter((m) => m.vehicleId === vehicleId);
          if (moves.length === 0) {
            // Nothing can slide: give a tiny nudge instead of silently ignoring the drag.
            renderer.nudge(vehicleId, 1);
            live.current.onBlocked(vehicleId);
            return undefined;
          }
          const axis = vehicle.orientation === "horizontal" ? "col" : "row";
          const targets = moves.map((m) => (axis === "col" ? m.toCol : m.toRow));
          return {
            axis,
            start: position[axis],
            // The engine's legal range, not pixels, bounds the drag.
            min: Math.min(position[axis], ...targets),
            max: Math.max(position[axis], ...targets),
          };
        },
        onDrag: (vehicleId, axisPosition) => renderer.setDragPosition(vehicleId, axisPosition),
        onDrop: (vehicleId, snapped, bounds) => {
          const { state: current } = live.current;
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
          live.current.onMove(move);
        },
        onTap: (vehicleId) => {
          if (live.current.solved) return;
          live.current.onSelect(vehicleId ?? null);
        },
      });
      board = { scene, renderer, pointer };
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

  useEffect(() => {
    runtime.current?.renderer.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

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
        {failed ? (
          <p role="alert" className="absolute inset-0 grid place-items-center p-6 text-center font-semibold">
            {props.unavailableMessage}
          </p>
        ) : null}
      </div>
    </div>
  );
}
