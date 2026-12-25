import { useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import type { MessageKey } from "../../i18n";
import { useI18n } from "../../hooks/useI18n";
import { getMultiplayerUrl, type RoomClient, type RoomClientState } from "../../services/multiplayer/room-client";
import { multiplayerSeatRepository } from "../../storage/multiplayer-seat-repository";
import { EntryScreen } from "./EntryScreen";
import { LobbyScreen } from "./LobbyScreen";
import { MatchScreen } from "./MatchScreen";
import { useRoomClient } from "./useRoomClient";

/**
 * Route component for `/together` and `/together/:code`: connects to the multiplayer server and
 * shows the entry form, the lobby or the match, depending on where the player is.
 *
 * @returns The "Play together" screen.
 */
export function TogetherPage() {
  const { t } = useI18n();
  const url = getMultiplayerUrl();
  const { code: routeCode } = useParams();
  const { client, state } = useRoomClient(url);
  const navigate = useNavigate();
  const roomCode = state?.room?.code;

  // An invite link opened in this tab is remembered until it is joined, so a trip to another screen
  // (Settings, to change the language) and back through the menu still lands on the invite.
  useEffect(() => {
    if (routeCode && !roomCode) multiplayerSeatRepository.saveInvite(routeCode.toUpperCase());
  }, [routeCode, roomCode]);

  // Keep the address on the room the player is in, so a reload or a copied address lands there,
  // and back on the plain page once they are out.
  useEffect(() => {
    if (roomCode && routeCode !== roomCode) navigate(`/together/${roomCode}`, { replace: true });
  }, [roomCode, routeCode, navigate]);

  if (!url) {
    return (
      <div className="flex flex-col items-start gap-4 py-10">
        <h1 className="font-display text-2xl font-black uppercase">{t("mp.title")}</h1>
        <p>{t("mp.unavailable")}</p>
        <Link to="/" className="font-semibold text-sun underline underline-offset-4">
          {t("notFound.back")}
        </Link>
      </div>
    );
  }
  if (!client || !state) return <p className="py-10">{t("mp.connecting")}</p>;
  // A match puts the board beside a side column on wide screens, so it gets more room than the forms.
  const playing = state.room?.phase === "countdown" || state.room?.phase === "playing";
  return (
    <div className={`mx-auto flex w-full flex-col gap-4 py-3 ${playing ? "max-w-5xl" : "max-w-xl"}`}>
      <ConnectionBanner status={state.status} />
      <RoomView client={client} state={state} routeCode={routeCode} />
    </div>
  );
}

/** Props of {@link RoomView}. */
interface RoomViewProps {
  client: RoomClient;
  state: RoomClientState;
  routeCode: string | undefined;
}

/**
 * Picks the screen for the player's current place in the room.
 *
 * @param props - See {@link RoomViewProps}.
 * @returns The screen.
 */
function RoomView({ client, state, routeCode }: RoomViewProps) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { room } = state;
  // The room behind an invite cannot be joined any more (it closed, never existed, is full or already
  // racing): offering its Join key would only fail again, so the invite is dropped and the player is
  // back on the plain screen, where starting a room is the main action.
  const inviteDead =
    !room &&
    (state.closed !== undefined ||
      state.resumeFailed === true ||
      state.error === "no-room" ||
      state.error === "room-full" ||
      state.error === "match-started" ||
      state.error === "removed");
  useEffect(() => {
    if (!inviteDead) return;
    multiplayerSeatRepository.clearInvite();
    if (routeCode) navigate("/together", { replace: true });
  }, [inviteDead, routeCode, navigate]);
  if (room) {
    return room.phase === "lobby" ? (
      <LobbyScreen room={room} selfId={state.playerId} client={client} />
    ) : (
      <MatchScreen room={room} state={state} client={client} />
    );
  }
  // A saved seat is being taken back after a reload: wait for the server instead of showing the form.
  if (client.hasSeat && state.status !== "offline" && !state.closed) return <p className="py-10">{t("mp.connecting")}</p>;
  const notice = state.closed
    ? t(`mp.closed.${state.closed}` as MessageKey)
    : state.error
      ? t(`mp.error.${state.error}` as MessageKey)
      : state.resumeFailed
        ? t("mp.resumeFailed")
        : undefined;
  return (
    <EntryScreen
      // An invite is offered only while its room can still be joined; without one in the address, the
      // invite this tab opened earlier is offered again.
      initialCode={inviteDead ? "" : (routeCode ?? multiplayerSeatRepository.loadInvite())}
      busy={state.status !== "open"}
      notice={notice}
      // A refusal of a typed code keeps Join off until the code is changed.
      refused={state.error === "no-room" || state.error === "room-full" || state.error === "match-started"}
      onCreate={(name) => client.create(name)}
      onJoin={(code, name) => client.join(code, name)}
    />
  );
}

/**
 * Says so when the connection to the server is down (moves made meanwhile wait and are sent later).
 *
 * @param props - The connection status.
 * @returns A banner, or nothing while connected.
 */
function ConnectionBanner({ status }: { status: RoomClientState["status"] }) {
  const { t } = useI18n();
  if (status === "open") return null;
  const key = status === "connecting" ? "mp.connecting" : status === "reconnecting" ? "mp.reconnecting" : "mp.offline";
  return (
    <p role="status" className="well px-4 py-2 text-center text-sm font-semibold">
      {t(key)}
    </p>
  );
}
