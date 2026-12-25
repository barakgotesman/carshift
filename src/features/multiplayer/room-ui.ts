/**
 * Small helpers shared by the "Play together" screens: player colours, feed wording and the
 * server-corrected clock.
 */
import { useEffect, useState } from "react";
import type { FeedEvent, PublicPlayer } from "../../game/multiplayer/protocol";
import type { MessageKey, MessageParams } from "../../i18n";
import { formatTime } from "../../utils/format-time";

/**
 * One colour per seat (index = `PublicPlayer.color`). They are told apart from each other and from
 * the board paper; a name or initial is always shown beside them, so colour is never the only cue.
 */
export const PLAYER_COLORS = [
  "#4dabf7",
  "#f783ac",
  "#69db7c",
  "#ffd43b",
  "#b197fc",
  "#ff8787",
  "#63e6be",
  "#ffa94d",
] as const;

/**
 * Gets a player's colour.
 *
 * @param player - The player (or just their colour index).
 * @returns A `#rrggbb` colour.
 */
export function playerColor(player: Pick<PublicPlayer, "color">): string {
  return PLAYER_COLORS[player.color % PLAYER_COLORS.length]!;
}

/**
 * Turns a feed event into a translated line.
 *
 * @param event - The event.
 * @param t - Translator.
 * @returns The sentence.
 */
export function feedText(event: FeedEvent, t: (key: MessageKey, params?: MessageParams) => string): string {
  switch (event.kind) {
    case "joined":
    case "left":
    case "removed":
    case "host":
      return t(`mp.feed.${event.kind}`, { player: event.player });
    case "started":
    case "time-up":
    case "ended":
      return t(`mp.feed.${event.kind}`);
    case "restarted":
    case "hint":
      return t(`mp.feed.${event.kind}`, { player: event.player, level: event.level });
    case "cleared":
      return t("mp.feed.cleared", { player: event.player, level: event.level, moves: event.moves });
    case "finished":
      return t("mp.feed.finished", { player: event.player, time: formatTime(event.timeMs) });
    case "vote":
      return t(`mp.feed.vote.${event.vote}`, { player: event.player });
    case "vote-passed":
    case "vote-failed":
      return t(`mp.feed.${event.kind}.${event.vote}`);
  }
}

/**
 * Builds the invite link for a room (hash routing, so it works on the static site).
 *
 * @param code - Room code.
 * @returns The full link.
 */
export function inviteLink(code: string): string {
  return `${window.location.origin}${window.location.pathname}#/together/${code}`;
}

/**
 * The current time on the server's clock, refreshed on an interval, so countdowns agree across
 * devices whose clocks differ.
 *
 * @param offset - Server clock minus this browser's clock.
 * @param intervalMs - How often to refresh.
 * @returns Server time in ms.
 */
export function useServerNow(offset: number, intervalMs = 250): number {
  const [now, setNow] = useState(() => Date.now() + offset);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now() + offset), intervalMs);
    return () => window.clearInterval(timer);
  }, [offset, intervalMs]);
  return now;
}
