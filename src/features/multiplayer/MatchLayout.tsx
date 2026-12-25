import type { ReactNode } from "react";

/** Props of {@link MatchLayout}. */
export interface MatchLayoutProps {
  /** The header (level, moves, clock). */
  hud: ReactNode;
  /** The board and anything drawn over it. */
  board: ReactNode;
  /** The control deck, right under the board on phones. */
  deck: ReactNode;
  /** Everything else (race, feed, votes, leave). */
  side: ReactNode;
}

/**
 * Lays out a match screen. Phones: header, board, controls, then the rest, in one column with the
 * board as large as the width (and at most most of the height) allows. Wide screens: the board on
 * one side and a column with the header, controls and the rest on the other.
 *
 * @param props - See {@link MatchLayoutProps}.
 * @returns The layout.
 */
export function MatchLayout({ hud, board, deck, side }: MatchLayoutProps) {
  return (
    <div className="flex flex-col gap-3 lg:grid lg:grid-cols-[minmax(0,1fr)_21rem] lg:grid-rows-[auto_auto_1fr] lg:items-start lg:gap-x-6">
      <div className="lg:col-start-2">{hud}</div>
      {/* A sized square: the board inside fits itself to this box (it is a size container). */}
      <div className="board-region relative mx-auto aspect-square w-full max-w-[min(100%,68dvh)] lg:col-start-1 lg:row-span-3 lg:row-start-1 lg:max-w-[min(100%,calc(100dvh-10rem))]">
        {board}
      </div>
      <div className="lg:col-start-2">{deck}</div>
      <div className="flex flex-col gap-3 lg:col-start-2">{side}</div>
    </div>
  );
}
