import { useEffect, useState } from "react";
import type { DemoFrame } from "./demos";

/**
 * Steps through a demo's frames in a loop.
 *
 * @param frames - The frames to show.
 * @param play - `false` shows the finished board and never moves (reduced motion).
 * @returns The frame to draw, and whether this change should jump instead of glide (the restart).
 */
export function useDemoPlayback(frames: readonly DemoFrame[], play: boolean): { frame: DemoFrame; jump: boolean } {
  const [index, setIndex] = useState(0);
  const [jump, setJump] = useState(false);

  useEffect(() => {
    if (!play) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let at = 0;
    const schedule = (): void => {
      timer = setTimeout(() => {
        at = (at + 1) % frames.length;
        // Going back to the start is a jump: a glide would drive every car backwards across the board.
        setJump(at === 0);
        setIndex(at);
        schedule();
      }, frames[at]?.ms ?? 1000);
    };
    schedule();
    return () => {
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [frames, play]);

  const frame = play ? frames[Math.min(index, frames.length - 1)]! : frames[frames.length - 1]!;
  return { frame, jump: play && jump };
}
