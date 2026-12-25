import { SegmentClock, SegmentDisplay } from "../../components/common/SegmentDisplay";
import type { RoomSnapshot } from "../../game/multiplayer/protocol";
import { useI18n } from "../../hooks/useI18n";
import { formatTime } from "../../utils/format-time";

/** Props of {@link MatchHud}. */
export interface MatchHudProps {
  room: RoomSnapshot;
  /** Current server time. */
  now: number;
  /** Playlist position shown (0-based). */
  levelIndex: number;
  moves: number;
}

/**
 * The match header: level of the playlist, moves on this board, and the match clock (time left when
 * there is a limit, otherwise time since the start). Same lit-digit look as the single-player screen.
 *
 * @param props - See {@link MatchHudProps}.
 * @returns The header plate.
 */
export function MatchHud({ room, now, levelIndex, moves }: MatchHudProps) {
  const { t } = useI18n();
  const total = room.playlist.length;
  const n = Math.min(levelIndex + 1, total);
  const end = room.endedAt ?? now;
  const clockMs =
    room.endsAt !== undefined ? Math.max(0, room.endsAt - end) : Math.max(0, end - (room.startsAt ?? end));
  const clockLabel = room.endsAt !== undefined ? t("mp.timeLeft") : t("mp.elapsed");
  return (
    <div className="plate plate-night flex items-center justify-between gap-2 px-3 py-2.5">
      <div className="flex flex-col items-center gap-1">
        <span className="text-xs font-bold uppercase tracking-wider text-muted">{t("hud.level")}</span>
        {/* "n/total" is a number pair: kept left-to-right as a whole, or Hebrew would flip it to "/total n". */}
        <span dir="ltr" className="well flex items-center gap-1 px-2 py-1" aria-label={t("mp.levelOf", { n, total })}>
          <SegmentDisplay value={n} digits={2} tone="paper" height={22} />
          <span aria-hidden="true" className="text-sm font-bold text-muted">
            /{total}
          </span>
        </span>
      </div>
      <div className="flex flex-col items-center gap-1">
        <span aria-hidden="true" className="text-xs font-bold uppercase tracking-wider text-muted">
          {t("hud.moves")}
        </span>
        <span className="well px-2 py-1">
          <SegmentDisplay value={moves} digits={3} tone="sun" height={22} />
        </span>
        <span className="sr-only">{t("game.moves", { n: moves })}</span>
      </div>
      <div className="flex flex-col items-center gap-1">
        <span aria-hidden="true" className="text-xs font-bold uppercase tracking-wider text-muted">
          {clockLabel}
        </span>
        <span className="well px-2 py-1">
          <SegmentClock ms={clockMs} tone="paper" height={22} />
        </span>
        <span className="sr-only">
          {clockLabel}: {formatTime(clockMs)}
        </span>
      </div>
    </div>
  );
}

/**
 * The 3-2-1 before a match, over the board.
 *
 * @param props - Seconds left.
 * @returns The overlay.
 */
export function CountdownOverlay({ seconds }: { seconds: number }) {
  const { t } = useI18n();
  return (
    <div role="status" className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
      <div className="plate plate-night flex flex-col items-center gap-1 px-10 py-6">
        <span className="text-sm font-bold uppercase tracking-wider text-muted">{t("mp.countdown")}</span>
        <span className="font-display text-7xl font-black tabular-nums text-sun">{Math.max(1, seconds)}</span>
      </div>
    </div>
  );
}
