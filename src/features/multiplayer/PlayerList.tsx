import type { ReactNode } from "react";
import { Icon } from "../../components/common/Icon";
import type { PublicPlayer } from "../../game/multiplayer/protocol";
import { useI18n } from "../../hooks/useI18n";
import { playerColor } from "./room-ui";

/** Props of {@link PlayerBadge}. */
export interface PlayerBadgeProps {
  player: Pick<PublicPlayer, "name" | "color">;
  size?: number;
}

/**
 * A round badge in the player's colour with their first letter, so a player is never told apart by
 * colour alone.
 *
 * @param props - See {@link PlayerBadgeProps}.
 * @returns The badge.
 */
export function PlayerBadge({ player, size = 32 }: PlayerBadgeProps) {
  return (
    <span
      aria-hidden="true"
      className="grid shrink-0 place-items-center rounded-full font-display font-black text-night"
      style={{ width: size, height: size, background: playerColor(player), fontSize: size * 0.45 }}
    >
      {[...player.name][0]?.toLocaleUpperCase() ?? "?"}
    </span>
  );
}

/**
 * A player's connection quality: three square signal bars plus the round trip in ms, so it never
 * relies on colour alone. Good (up to 80 ms) lights three green bars, fair (up to 200 ms) two sun
 * bars, slow one bar.
 *
 * @param props - The round trip in ms, if measured yet.
 * @returns The badge, or nothing before the first measurement.
 */
export function PingBadge({ ms }: { ms: number | undefined }) {
  const { t } = useI18n();
  if (ms === undefined) return null;
  const level = ms <= 80 ? 3 : ms <= 200 ? 2 : 1;
  const lit = level === 3 ? "bg-transit" : level === 2 ? "bg-sun" : "bg-paper/70";
  return (
    <span
      className="inline-flex shrink-0 items-end gap-1 text-[0.65rem] font-bold tabular-nums text-muted"
      title={t("mp.ping", { ms })}
      aria-label={t("mp.ping", { ms })}
    >
      <span aria-hidden="true" className="flex items-end gap-[2px]">
        {[1, 2, 3].map((bar) => (
          <span key={bar} className={`w-[3px] rounded-[1px] ${bar <= level ? lit : "bg-paper/15"}`} style={{ height: 3 + bar * 3 }} />
        ))}
      </span>
      <span aria-hidden="true" dir="ltr">
        {ms}
      </span>
    </span>
  );
}

/** Props of {@link PlayerList}. */
export interface PlayerListProps {
  players: readonly PublicPlayer[];
  hostId: string;
  selfId: string | undefined;
  /** Host only: removes a player. */
  onKick?(playerId: string): void;
  /** Extra content per row (a VS progress bar, for example). */
  detail?(player: PublicPlayer): ReactNode;
}

/**
 * The players in the room, with host, "you", away and left markers in text (not colour only).
 *
 * @param props - See {@link PlayerListProps}.
 * @returns A list.
 */
export function PlayerList({ players, hostId, selfId, onKick, detail }: PlayerListProps) {
  const { t } = useI18n();
  return (
    <ul className="flex flex-col gap-2">
      {players.map((player) => (
        <li key={player.id} className={`well flex flex-col gap-2 px-3 py-2 ${player.left ? "opacity-60" : ""}`}>
          <div className="flex min-h-11 items-center gap-3">
            <PlayerBadge player={player} />
            <span className="min-w-0 flex-1">
              {/* Nicknames are player text: React renders them as text, never as markup. */}
              <span className="block truncate font-bold">{player.name}</span>
              <span className="flex flex-wrap gap-x-2 text-xs font-semibold uppercase tracking-wide text-muted">
                {player.id === hostId ? <span className="text-sun">{t("mp.host")}</span> : null}
                {player.id === selfId ? <span>{t("mp.you")}</span> : null}
                {player.left ? <span>{t("mp.leftTag")}</span> : !player.connected ? <span>{t("mp.away")}</span> : null}
              </span>
            </span>
            {onKick && player.id !== selfId && !player.left ? (
              <button
                type="button"
                aria-label={t("mp.kick", { name: player.name })}
                title={t("mp.kick", { name: player.name })}
                onClick={() => onKick(player.id)}
                className="grid h-11 w-11 place-items-center rounded-lg text-muted hover:bg-paper/10 hover:text-paper focus-visible:outline focus-visible:outline-2"
              >
                <Icon name="close" size={20} />
              </button>
            ) : null}
          </div>
          {detail?.(player)}
        </li>
      ))}
    </ul>
  );
}
