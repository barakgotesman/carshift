import { useState } from "react";
import { PlateKey } from "../../components/common/PlateKey";
import { MAX_PLAYERS, type RoomSnapshot } from "../../game/multiplayer/protocol";
import { useI18n } from "../../hooks/useI18n";
import { playSound } from "../../hooks/useSound";
import type { RoomClient } from "../../services/multiplayer/room-client";
import { FeedList } from "./FeedList";
import { PlayerList } from "./PlayerList";
import { RoomSettingsForm } from "./RoomSettingsForm";
import { inviteLink } from "./room-ui";

/** Props of {@link LobbyScreen}. */
export interface LobbyScreenProps {
  room: RoomSnapshot;
  selfId: string | undefined;
  client: RoomClient;
}

/**
 * The lobby: room code and invite, the players, the match settings and the start key.
 *
 * @param props - See {@link LobbyScreenProps}.
 * @returns The lobby screen.
 */
export function LobbyScreen({ room, selfId, client }: LobbyScreenProps) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const isHost = room.hostId === selfId;
  const host = room.players.find((p) => p.id === room.hostId);
  const link = inviteLink(room.code);
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const playlistEmpty = room.settings.source === "pick" && room.settings.levelIds.length === 0;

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
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <section className="plate plate-night bolts flex flex-col items-center gap-3 p-5 text-center">
        <h1 className="font-display text-xl font-black uppercase">{t("mp.lobby")}</h1>
        <span className="text-xs font-bold uppercase tracking-wider text-muted">{t("mp.roomCode")}</span>
        {/* The code is read aloud and typed on another phone: large, spaced, always left-to-right. */}
        <span dir="ltr" className="well px-5 py-2 font-display text-4xl font-black tracking-[0.3em] text-sun">
          {room.code}
        </span>
        <PlateKey tone="blue" icon="plus" onClick={() => void invite()}>
          {canShare ? t("mp.shareLink") : t("mp.copyLink")}
        </PlateKey>
        {copied ? (
          <p role="status" className="text-sm">
            {t("mp.linkCopied")}
          </p>
        ) : null}
      </section>

      <section className="plate plate-night flex flex-col gap-3 p-5">
        <h2 className="font-display text-lg font-black uppercase">
          {t("mp.players")}{" "}
          <span dir="ltr" className="tabular-nums text-muted">
            {room.players.length}/{MAX_PLAYERS}
          </span>
        </h2>
        <PlayerList players={room.players} hostId={room.hostId} selfId={selfId} onKick={isHost ? (id) => client.kick(id) : undefined} />
      </section>

      <section className="plate plate-night flex flex-col gap-4 p-5">
        <h2 className="font-display text-lg font-black uppercase">{t("mp.settings")}</h2>
        <RoomSettingsForm settings={room.settings} editable={isHost} onChange={(settings) => client.setSettings(settings)} />
      </section>

      <FeedList feed={room.feed} limit={4} />

      <div className="flex flex-col gap-3">
        {isHost ? (
          <PlateKey tone="orange" size="lg" icon="go" disabled={playlistEmpty} onClick={() => client.start()}>
            {t("mp.start")}
          </PlateKey>
        ) : (
          <p role="status" className="well px-4 py-3 text-center font-semibold">
            {t("mp.waitHost", { name: host?.name ?? "" })}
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
