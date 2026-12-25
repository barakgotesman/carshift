import type { PublicPlayer } from "../../game/multiplayer/protocol";
import { playlistProgress, rankPlayers } from "../../game/multiplayer/standings";
import { useI18n } from "../../hooks/useI18n";
import { formatTime } from "../../utils/format-time";
import { PlayerBadge } from "./PlayerList";
import { playerColor } from "./room-ui";

/** Props of {@link RaceBoard}. */
export interface RaceBoardProps {
  players: readonly PublicPlayer[];
  playlistLength: number;
  selfId: string | undefined;
}

/**
 * The live race: every player in current order with a progress bar through the playlist and what
 * they are doing now ("Level 2 · 5 moves", "Finished · 1:23").
 *
 * @param props - See {@link RaceBoardProps}.
 * @returns The race list.
 */
export function RaceBoard({ players, playlistLength, selfId }: RaceBoardProps) {
  const { t } = useI18n();
  return (
    <section aria-label={t("mp.race")} className="flex flex-col gap-1.5">
      <ol className="flex flex-col gap-1.5">
        {rankPlayers(players).map(({ player, place }) => {
          const progress = playlistProgress(player, playlistLength);
          const status = player.left
            ? t("mp.statusLeft")
            : player.finishMs !== undefined
              ? t("mp.statusDone", { time: formatTime(player.finishMs) })
              : t("mp.statusPlaying", { level: player.levelIndex + 1, moves: player.moves });
          return (
            <li key={player.id} className={`flex items-center gap-2 ${player.left ? "opacity-50" : ""}`}>
              <span dir="ltr" className="w-5 text-center font-display text-sm font-black tabular-nums text-muted">
                {place ?? "–"}
              </span>
              <PlayerBadge player={player} size={26} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className={`truncate font-bold ${player.id === selfId ? "text-sun" : ""}`}>
                    {player.name}
                    {!player.connected && !player.left ? <span className="font-normal text-muted"> · {t("mp.away")}</span> : null}
                  </span>
                  <span className="shrink-0 tabular-nums text-muted">{status}</span>
                </div>
                {/* Progress through the playlist; the text beside it says the same in words. */}
                <div
                  role="progressbar"
                  aria-label={player.name}
                  aria-valuemin={0}
                  aria-valuemax={playlistLength}
                  aria-valuenow={player.results.length}
                  aria-valuetext={t("mp.levelsDone", { done: player.results.length, total: playlistLength })}
                  className="mt-1 h-2 overflow-hidden rounded-full bg-paper/10"
                >
                  <div
                    className="h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none"
                    style={{ width: `${progress * 100}%`, background: playerColor(player) }}
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
