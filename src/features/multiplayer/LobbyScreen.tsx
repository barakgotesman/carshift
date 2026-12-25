import { useEffect, useState } from "react";
import { Icon } from "../../components/common/Icon";
import { PlateKey } from "../../components/common/PlateKey";
import { MAX_PLAYERS, MIN_PLAYERS, type PublicPlayer, type RoomSnapshot } from "../../game/multiplayer/protocol";
import { useI18n } from "../../hooks/useI18n";
import { playSound } from "../../hooks/useSound";
import type { RoomClient } from "../../services/multiplayer/room-client";
import { FeedList } from "./FeedList";
import { PingBadge, PlayerBadge } from "./PlayerList";
import { MatchRules, ModePicker } from "./RoomSettingsForm";
import { RoomExitKey } from "./RoomExitKey";
import { inviteLink } from "./room-ui";

/** Props of {@link LobbyScreen}. */
export interface LobbyScreenProps {
  room: RoomSnapshot;
  selfId: string | undefined;
  client: RoomClient;
}

/**
 * The lobby, in the order a room is set up: who is here and how to invite more (one plate), the
 * mode (two choice plates), the match rules (three summary rows that open in place), and a bar at
 * the bottom with the one main action, always within thumb reach.
 *
 * @param props - See {@link LobbyScreenProps}.
 * @returns The lobby screen.
 */
export function LobbyScreen({ room, selfId, client }: LobbyScreenProps) {
  const { t } = useI18n();
  const isHost = room.hostId === selfId;
  const host = room.players.find((p) => p.id === room.hostId);
  const playlistEmpty = room.settings.source === "pick" && room.settings.levelIds.length === 0;
  // Same rule as the server: a match needs at least two players who are connected right now.
  const enoughPlayers = room.players.filter((p) => p.connected && !p.left).length >= MIN_PLAYERS;

  return (
    <div className="flex flex-col gap-5">
      <RoomPlate room={room} selfId={selfId} isHost={isHost} client={client} />

      <ModePicker settings={room.settings} editable={isHost} onChange={(settings) => client.setSettings(settings)} />

      <div className="flex flex-col gap-2">
        <h2 className="text-xs font-bold uppercase tracking-wider text-muted">{t("mp.rules")}</h2>
        <MatchRules settings={room.settings} editable={isHost} onChange={(settings) => client.setSettings(settings)} />
        <p className="text-xs text-muted">{t("mp.notPersonal")}</p>
      </div>

      <FeedList feed={room.feed} limit={2} />

      {/* The one main action stays on screen however long the rules get; guests see who they wait for. */}
      <div className="sticky bottom-0 z-10 -mb-3 flex items-stretch gap-3 bg-gradient-to-t from-night from-70% to-transparent pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-6">
        <RoomExitKey client={client} isHost={isHost} size="icon" />
        {isHost && enoughPlayers ? (
          <PlateKey tone="orange" size="lg" icon="go" disabled={playlistEmpty} className="flex-1" onClick={() => client.start()}>
            {t("mp.start")}
          </PlateKey>
        ) : isHost ? (
          // Alone in the room: there is no match to start yet, so the bar says what it waits for.
          <p role="status" className="well flex flex-1 items-center justify-center px-4 py-3 text-center text-sm font-semibold">
            {t("mp.needPlayers")}
          </p>
        ) : (
          <p role="status" className="well flex flex-1 items-center justify-center px-4 py-3 text-center text-sm font-semibold">
            {t("mp.waitHost", { name: host?.name ?? "" })}
          </p>
        )}
      </div>
    </div>
  );
}

/** Props of {@link RoomPlate}. */
interface RoomPlateProps {
  room: RoomSnapshot;
  selfId: string | undefined;
  isHost: boolean;
  client: RoomClient;
}

/**
 * The room at a glance: its code with the invite key beside it, then everyone in it.
 *
 * @param props - See {@link RoomPlateProps}.
 * @returns The room plate.
 */
function RoomPlate({ room, selfId, isHost, client }: RoomPlateProps) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const link = inviteLink(room.code);
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const seated = room.players.filter((p) => !p.left);

  /** Opens the phone's share sheet, or copies the link where there is none. */
  const invite = async () => {
    playSound("ui-click");
    if (canShare) {
      try {
        await navigator.share({ title: "CarShift", text: t("mp.inviteText", { code: room.code }), url: link });
        return;
      } catch {
        // Closing the share sheet is not an error; copying is the fallback below.
      }
    }
    try {
      await navigator.clipboard.writeText(link);
      setCodeCopied(false);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  /** Copies the room code alone, and shows a tick for a moment. */
  const copyCode = async () => {
    playSound("ui-click");
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(false);
      setCodeCopied(true);
    } catch {
      setCodeCopied(false);
    }
  };
  // The tick goes back to the copy icon after a short while.
  useEffect(() => {
    if (!codeCopied) return;
    const timer = window.setTimeout(() => setCodeCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [codeCopied]);

  return (
    <section className="plate plate-night bolts flex flex-col gap-4 p-4">
      <div className="flex flex-col items-center gap-2">
        <h1 className="text-xs font-bold uppercase tracking-wider text-muted">{t("mp.roomCode")}</h1>
        {/* The code is read aloud and typed on another phone: one recessed cell per character, like the
            game's lit digits. Always left-to-right, and centred so it sits the same in Hebrew. */}
        <div dir="ltr" className="flex items-center justify-center gap-2">
          <p aria-label={`${t("mp.roomCode")}: ${[...room.code].join(" ")}`} className="flex gap-1 sm:gap-1.5">
            {[...room.code].map((char, i) => (
              <span
                key={i}
                aria-hidden="true"
                // Cells shrink a little on the narrowest phones so the copy key still fits on the same row.
                className="well grid h-12 w-[clamp(1.9rem,9vw,2.5rem)] place-items-center font-display text-xl font-black text-sun min-[380px]:text-2xl sm:h-14 sm:w-12 sm:text-3xl"
              >
                {char}
              </span>
            ))}
          </p>
          {/* Copies just the code (to read out or paste); the key below shares the whole invite link. */}
          <button
            type="button"
            onClick={() => void copyCode()}
            aria-label={codeCopied ? t("mp.codeCopied") : t("mp.copyCode")}
            title={codeCopied ? t("mp.codeCopied") : t("mp.copyCode")}
            className={`grid h-12 w-11 shrink-0 place-items-center rounded-[0.8rem] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 sm:h-14 sm:w-12 ${
              codeCopied ? "copy-pop bg-transit text-night" : "bg-paper/10 text-paper transition-transform duration-100 hover:bg-paper/20 active:scale-90"
            }`}
          >
            <Icon name={codeCopied ? "check" : "copy"} size={20} />
          </button>
        </div>
        {/* No visible message: the key itself turns green with a tick and pops. Screen readers still hear it. */}
        <p role="status" className="sr-only">
          {codeCopied ? t("mp.codeCopied") : ""}
        </p>
        <PlateKey tone="blue" icon="plus" className="mt-1 w-full" onClick={() => void invite()}>
          {canShare ? t("mp.shareLink") : t("mp.copyLink")}
        </PlateKey>
        {copied ? (
          <p role="status" className="text-sm">
            {t("mp.linkCopied")}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="flex items-baseline justify-between text-xs font-bold uppercase tracking-wider text-muted">
          {t("mp.players")}
          <span dir="ltr" className="tabular-nums">
            {seated.length}/{MAX_PLAYERS}
          </span>
        </h2>
        <ul className="grid grid-cols-2 gap-2">
          {seated.map((player) => (
            <PlayerChip
              key={player.id}
              player={player}
              host={player.id === room.hostId}
              self={player.id === selfId}
              onKick={isHost && player.id !== selfId ? () => client.kick(player.id) : undefined}
            />
          ))}
        </ul>
        {seated.length === 1 ? <p className="text-sm text-muted">{t("mp.alone")}</p> : null}
      </div>
    </section>
  );
}

/** Props of {@link PlayerChip}. */
interface PlayerChipProps {
  player: PublicPlayer;
  host: boolean;
  self: boolean;
  onKick?: () => void;
}

/**
 * One player in the roster: colour badge with their initial, name, and host/you/away in text.
 *
 * @param props - See {@link PlayerChipProps}.
 * @returns A list item.
 */
function PlayerChip({ player, host, self, onKick }: PlayerChipProps) {
  const { t } = useI18n();
  const tag = host ? t("mp.host") : !player.connected ? t("mp.away") : self ? t("mp.you") : null;
  return (
    <li className={`well flex min-h-12 min-w-0 items-center gap-2 ps-2 ${onKick ? "pe-0" : "pe-3"} ${player.connected ? "" : "opacity-60"}`}>
      <PlayerBadge player={player} size={28} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          {/* Nicknames are player text: React renders them as text, never as markup. */}
          <span className={`min-w-0 truncate text-sm font-bold ${self ? "text-sun" : ""}`}>{player.name}</span>
          {player.connected ? <PingBadge ms={player.pingMs} /> : null}
        </span>
        {tag ? <span className={`block text-[0.65rem] font-bold uppercase tracking-wide ${host ? "text-sun" : "text-muted"}`}>{tag}</span> : null}
      </span>
      {onKick ? (
        <button
          type="button"
          aria-label={t("mp.kick", { name: player.name })}
          title={t("mp.kick", { name: player.name })}
          onClick={onKick}
          className="grid h-11 w-10 shrink-0 place-items-center rounded-lg text-muted hover:bg-paper/10 hover:text-paper focus-visible:outline focus-visible:outline-2"
        >
          <Icon name="close" size={16} />
        </button>
      ) : null}
    </li>
  );
}
