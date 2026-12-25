import type { RoomSnapshot } from "../../game/multiplayer/protocol";
import type { RoomClient, RoomClientState } from "../../services/multiplayer/room-client";
import { CoopMatch } from "./CoopMatch";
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
  if (room.phase === "finished") return <ResultsScreen room={room} state={state} client={client} />;
  if (room.settings.mode === "coop") return <CoopMatch room={room} state={state} client={client} />;
  return <VsMatch room={room} state={state} client={client} />;
}
