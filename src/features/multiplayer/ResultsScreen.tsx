import { PlateKey } from "../../components/common/PlateKey";
import { getLevelNumber } from "../../data/level-packs";
import { LEVEL_OPTIMALS } from "../../data/level-optimals";
import type { RoomSnapshot } from "../../game/multiplayer/protocol";
import { rankPlayers } from "../../game/multiplayer/standings";
import { useI18n } from "../../hooks/useI18n";
import type { RoomClient, RoomClientState } from "../../services/multiplayer/room-client";
import { formatTime } from "../../utils/format-time";
import { FeedList } from "./FeedList";
import { PlayerBadge } from "./PlayerList";

/** Props of {@link ResultsScreen}. */
export interface ResultsScreenProps {
  room: RoomSnapshot;
  state: RoomClientState;
  client: RoomClient;
}

/**
 * The end of a match: places for a race, or the team's result for co-op; the moves on each level
 * next to its shortest solution; "play again" for the host.
 *
 * @param props - See {@link ResultsScreenProps}.
 * @returns The results screen.
 */
export function ResultsScreen({ room, state, client }: ResultsScreenProps) {
  const { t } = useI18n();
  const isHost = room.hostId === state.playerId;
  const host = room.players.find((p) => p.id === room.hostId);
  const total = room.playlist.length;
  const coop = room.coop;
  // My own levels (VS) or the team's (co-op), for the per-level table.
  const results = coop?.results ?? room.players.find((p) => p.id === state.playerId)?.results ?? [];

  return (
    <div className="flex flex-col gap-5">
      <section className="plate plate-night bolts flex flex-col gap-4 p-5">
        <h1 className="font-display text-2xl font-black uppercase">{coop ? t("mp.resultsCoop") : t("mp.results")}</h1>
        {coop ? (
          <p className="text-lg">
            {t("mp.resultsCoopNote", {
              levels: coop.results.length,
              total,
              time: formatTime((room.endedAt ?? 0) - (room.startsAt ?? 0)),
              moves: coop.results.reduce((sum, r) => sum + r.moves, 0),
            })}
          </p>
        ) : (
          <ol className="flex flex-col gap-2">
            {rankPlayers(room.players).map(({ player, place, cleared, totalMoves }) => (
              <li
                key={player.id}
                className={`well flex items-center gap-3 px-3 py-2 ${player.id === state.playerId ? "ring-2 ring-sun" : ""} ${player.left ? "opacity-60" : ""}`}
              >
                <span dir="ltr" className="w-7 text-center font-display text-2xl font-black tabular-nums text-sun">
                  {place ?? "–"}
                </span>
                <PlayerBadge player={player} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{player.name}</span>
                  <span className="flex flex-wrap gap-x-2 text-xs text-muted">
                    <span>{t("mp.levelsDone", { done: cleared, total })}</span>
                    <span>{t("mp.totalMoves", { n: totalMoves })}</span>
                    {player.left ? <span>{t("mp.leftTag")}</span> : null}
                  </span>
                </span>
                {player.finishMs !== undefined ? (
                  <span dir="ltr" className="font-display font-black tabular-nums">
                    {formatTime(player.finishMs)}
                  </span>
                ) : null}
              </li>
            ))}
          </ol>
        )}
      </section>

      {results.length > 0 ? (
        <section className="plate plate-night flex flex-col gap-2 p-5">
          <table className="w-full text-sm">
            <thead className="text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="py-1 text-start font-bold">{t("mp.levelColumn")}</th>
                <th className="py-1 text-start font-bold">{t("hud.moves")}</th>
                <th className="py-1 text-start font-bold">{t("hud.time")}</th>
              </tr>
            </thead>
            <tbody>
              {results.map((result) => {
                const optimal = LEVEL_OPTIMALS[result.levelId];
                return (
                  <tr key={result.levelId} className="border-t border-paper/10">
                    <td className="py-1.5 font-display font-black tabular-nums">{getLevelNumber(result.levelId)}</td>
                    <td className="py-1.5 tabular-nums">
                      {result.moves}
                      {optimal !== undefined ? <span className="text-muted"> · {t("mp.shortest", { n: optimal })}</span> : null}
                    </td>
                    <td dir="ltr" className="py-1.5 text-start tabular-nums">
                      {formatTime(result.timeMs)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ) : null}

      <FeedList feed={room.feed} limit={4} />

      <div className="flex flex-col gap-3">
        {isHost ? (
          <PlateKey tone="orange" size="lg" icon="restart" onClick={() => client.again()}>
            {t("mp.again")}
          </PlateKey>
        ) : (
          <p role="status" className="well px-4 py-3 text-center font-semibold">
            {t("mp.waitAgain", { name: host?.name ?? "" })}
          </p>
        )}
        <PlateKey icon="back" className="rtl:[&_svg]:-scale-x-100" onClick={() => client.leave()}>
          {t("mp.leave")}
        </PlateKey>
        <p className="text-sm text-muted">{t("mp.notPersonal")}</p>
      </div>
    </div>
  );
}
