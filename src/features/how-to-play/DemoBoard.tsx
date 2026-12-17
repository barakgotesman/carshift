import { useMemo } from "react";
import { BoardThumb } from "../../components/common/BoardThumb";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { demoFrames, type DemoDefinition } from "./demos";
import { useDemoPlayback } from "./use-demo-playback";

/**
 * A small looping lesson board: cars slide along a script, a pointer holds the car that is moving,
 * and a car that runs into something leans and comes back. Decorative: the lesson's text next to it
 * says the same in words, and with reduced motion only the finished board is shown.
 *
 * @param props.demo - The lesson to play.
 * @returns A board drawing with the pointer on top.
 */
export function DemoBoard({ demo }: { demo: DemoDefinition }) {
  const reducedMotion = useReducedMotion();
  const frames = useMemo(() => demoFrames(demo), [demo]);
  const { frame, jump } = useDemoPlayback(frames, !reducedMotion);

  // Each car is drawn where the level puts it; the offset is how far the frame has moved it from there.
  const offsets = Object.fromEntries(
    demo.level.vehicles.map((vehicle) => {
      const at = frame.positions[vehicle.id] ?? { row: vehicle.row, col: vehicle.col };
      return [vehicle.id, { dx: at.col - vehicle.col, dy: at.row - vehicle.row }];
    }),
  );

  const held = frame.pointerOn ? demo.level.vehicles.find((vehicle) => vehicle.id === frame.pointerOn) : undefined;
  const heldAt = held ? frame.positions[held.id] : undefined;
  const horizontal = held?.orientation === "horizontal";
  const pointerX = held && heldAt ? heldAt.col + (horizontal ? held.length / 2 : 0.5) : 0;
  const pointerY = held && heldAt ? heldAt.row + (horizontal ? 0.5 : held.length / 2) : 0;
  // Follows the car with the same glide as the car itself.
  const glide = jump || reducedMotion ? "none" : `transform ${frame.ms > 400 ? 900 : 220}ms ease-in-out`;

  return (
    <BoardThumb
      level={demo.level}
      className="mx-auto w-full max-w-[15rem]"
      offsets={offsets}
      offsetMs={jump || reducedMotion ? 0 : frame.ms > 400 && frame.pointerOn ? 900 : 220}
    >
      {held && !reducedMotion ? (
        <g style={{ transform: `translate(${pointerX}px, ${pointerY}px)`, transition: glide }} opacity={0.92}>
          {/* A fingertip: a pale disc with a dark rim and a small inner dot, readable on every car colour. */}
          <circle r={0.3} fill="#f3f0e6" stroke="#0c1124" strokeWidth={0.05} />
          <circle r={0.11} fill="#0c1124" opacity={0.55} />
        </g>
      ) : null}
    </BoardThumb>
  );
}
