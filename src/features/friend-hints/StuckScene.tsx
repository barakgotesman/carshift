import { BoardThumb } from "../../components/common/BoardThumb";
import type { LevelDefinition } from "../../game/engine";
import { STARTER_LEVELS } from "../../data/built-in-levels/starter";

/** Props of {@link StuckScene}. */
export interface StuckSceneProps {
  /** False while the friend is stuck; true once a hint was given and the road is clear. */
  freed: boolean;
}

/** A real bundled puzzle in its starting position: the escape car is boxed in by two blockers. */
const STUCK_LEVEL: LevelDefinition = STARTER_LEVELS[0]!;

/**
 * The same puzzle one hint later: the two blockers on the escape row slid down a cell and the escape
 * car moved up behind them, with a clear road to the exit. It is built from the stuck level by
 * moving vehicles, so both pictures use exactly the game's own layout and board graphic.
 */
const FREED_LEVEL: LevelDefinition = {
  ...STUCK_LEVEL,
  vehicles: STUCK_LEVEL.vehicles.map((vehicle) => {
    if (vehicle.id === "c2" || vehicle.id === "t1") return { ...vehicle, row: vehicle.row + 1 };
    if (vehicle.id === STUCK_LEVEL.escapeVehicleId) return { ...vehicle, col: 4 };
    return vehicle;
  }),
};

/**
 * A backdrop picture of a stuck player, drawn with the game's own board graphic (`BoardThumb`): the orange
 * escape car is blocked from the green exit. Once `freed` is true the board changes to the cleared
 * layout with a cross-fade, so the friend sees what their tap did. A speech bubble sits over the
 * escape car: "?!" while stuck, a tick afterwards.
 *
 * The picture is decorative and not interactive (tilted, cropped, faded, no pointer events), so it cannot be mistaken for the puzzle to solve: the page heading and status text say everything it shows. The fade is
 * skipped for players who prefer reduced motion (the end state still appears at once).
 *
 * @param props - See {@link StuckSceneProps}.
 * @returns The board picture with its speech bubble.
 */
export function StuckScene({ freed }: StuckSceneProps) {
  const fade = "transition-opacity duration-700 motion-reduce:transition-none [grid-area:1/1]";
  return (
    // A backdrop, not a playfield: tipped back, tilted, cut off and faded at the bottom, and deaf to
    // touch, so nobody mistakes it for the puzzle they are meant to solve. It only sets the mood.
    <div
      aria-hidden="true"
      className="pointer-events-none relative h-52 select-none overflow-hidden rounded-2xl sm:h-60"
      style={{ maskImage: "linear-gradient(to bottom, black 45%, transparent 100%)", WebkitMaskImage: "linear-gradient(to bottom, black 45%, transparent 100%)" }}
    >
      <div
        className="absolute left-1/2 top-3 w-[20rem] origin-top sm:w-[24rem]"
        style={{ transform: "translateX(-50%) perspective(700px) rotateX(52deg) rotateZ(-14deg)" }}
      >
        {/* Both boards share one grid cell and the unused one is transparent, so the box never changes size. */}
        <div className="relative grid pt-5">
          <BoardThumb level={STUCK_LEVEL} className={`${fade} ${freed ? "opacity-0" : "opacity-100"}`} slides={freed ? undefined : { [STUCK_LEVEL.escapeVehicleId]: { distance: 0.12, duration: 2.2 } }} />
          <BoardThumb level={FREED_LEVEL} className={`${fade} ${freed ? "opacity-100" : "opacity-0"}`} animateGate={freed} />
          {/* Bubble over the escape car (row 1, left side), tilted with the picture. Physical left on purpose: the board is never mirrored in Hebrew. Shape and symbol change together, not colour alone. */}
          <div
            className={`absolute left-[7%] top-0 grid h-10 min-w-14 place-items-center rounded-2xl px-3 font-display text-xl font-black text-ink shadow-md after:absolute after:-bottom-1.5 after:left-5 after:h-3 after:w-3 after:rotate-45 after:rounded-sm after:bg-inherit ${
              freed ? "bg-transit" : "bg-sun"
            }`}
          >
            {freed ? "✓" : "?!"}
          </div>
        </div>
      </div>
    </div>
  );
}
