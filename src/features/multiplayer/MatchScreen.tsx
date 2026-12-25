import { PlateKey } from "../../components/common/PlateKey";
import type { RoomSnapshot } from "../../game/multiplayer/protocol";
import { useI18n } from "../../hooks/useI18n";
import type { RoomClient, RoomClientState } from "../../services/multiplayer/room-client";
import { FeedList } from "./FeedList";
import { PlayerList } from "./PlayerList";
import { ResultsScreen } from "./ResultsScreen";
import { VsMatch } from "./VsMatch";

/** Props of {@link MatchScreen}. */
export interface MatchScreenProps {
  room: RoomSnapshot;
  state: RoomClientState;
  client: RoomClient;
}

/**
 * The match once it has left the lobby: the countdown and play for the room's mode, then results.
 *
 * @param props - See {@link MatchScreenProps}.
 * @returns The match screen.
 */
export function MatchScreen({ room, state, client }: MatchScreenProps) {
  const { t } = useI18n();
  if (room.phase === "finished") return <ResultsScreen room={room} state={state} client={client} />;
  if (room.settings.mode === "vs") return <VsMatch room={room} state={state} client={client} />;
  // Co-op board: added in the next step.
  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-xl font-black uppercase">{t("mp.mode.coop")}</h1>
      <PlayerList players={room.players} hostId={room.hostId} selfId={state.playerId} />
      <FeedList feed={room.feed} />
      <PlateKey icon="back" className="rtl:[&_svg]:-scale-x-100" onClick={() => client.leave()}>
        {t("mp.leave")}
      </PlateKey>
    </div>
  );
}
