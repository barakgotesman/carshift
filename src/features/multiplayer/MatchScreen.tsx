import { PlateKey } from "../../components/common/PlateKey";
import type { RoomSnapshot } from "../../game/multiplayer/protocol";
import { useI18n } from "../../hooks/useI18n";
import type { RoomClient, RoomClientState } from "../../services/multiplayer/room-client";
import { FeedList } from "./FeedList";
import { PlayerList } from "./PlayerList";

/** Props of {@link MatchScreen}. */
export interface MatchScreenProps {
  room: RoomSnapshot;
  state: RoomClientState;
  client: RoomClient;
}

/**
 * The match itself (countdown, play and results). The boards come in the next steps; for now it
 * shows who is in the match and the live feed.
 *
 * @param props - See {@link MatchScreenProps}.
 * @returns The match screen.
 */
export function MatchScreen({ room, state, client }: MatchScreenProps) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-xl font-black uppercase">{t(room.settings.mode === "vs" ? "mp.mode.vs" : "mp.mode.coop")}</h1>
      <PlayerList players={room.players} hostId={room.hostId} selfId={state.playerId} />
      <FeedList feed={room.feed} />
      <PlateKey icon="back" className="rtl:[&_svg]:-scale-x-100" onClick={() => client.leave()}>
        {t("mp.leave")}
      </PlateKey>
    </div>
  );
}
