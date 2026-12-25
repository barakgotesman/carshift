import { useEffect, useMemo, useRef } from "react";
import { PlateKey } from "../../components/common/PlateKey";
import { getLevelById } from "../../data/level-packs";
import type { PublicVote, RoomSnapshot } from "../../game/multiplayer/protocol";
import { useI18n } from "../../hooks/useI18n";
import { playSound } from "../../hooks/useSound";
import type { RoomClient, RoomClientState } from "../../services/multiplayer/room-client";
import type { GameBoardHandle, HoldInfo } from "../gameplay/GameBoard";
import { FeedList } from "./FeedList";
import { MatchBoard } from "./MatchBoard";
import { CountdownOverlay, MatchHud } from "./MatchHud";
import { MatchLayout } from "./MatchLayout";
import { RoomExitKey } from "./RoomExitKey";
import { PlayerBadge } from "./PlayerList";
import { playerColor, useServerNow } from "./room-ui";

/** Props of {@link CoopMatch}. */
export interface CoopMatchProps {
  room: RoomSnapshot;
  state: RoomClientState;
  client: RoomClient;
}

/** Fewest milliseconds between two live-drag messages (about 15 a second). */
const DRAG_EVERY_MS = 66;

/**
 * Co-op: one shared board everybody moves cars on. A car someone holds is ringed in their colour and
 * cannot be dragged by the others; their drag is shown live. Undo and redo are free for anyone;
 * restarting and hints go to a vote of the room.
 *
 * @param props - See {@link CoopMatchProps}.
 * @returns The co-op screen.
 */
export function CoopMatch({ room, state, client }: CoopMatchProps) {
  const { t } = useI18n();
  const now = useServerNow(state.clockOffset);
  const coop = room.coop;
  const selfId = state.playerId;
  const boardRef = useRef<GameBoardHandle>(null);
  const lastDrag = useRef(0);
  const total = room.playlist.length;
  const levelIndex = Math.min(coop?.levelIndex ?? 0, total - 1);
  const levelId = room.playlist[levelIndex];
  const level = levelId ? getLevelById(levelId) : undefined;
  const counting = room.phase === "countdown";
  const isHost = room.hostId === selfId;
  const locks = useMemo(() => coop?.locks ?? {}, [coop?.locks]);

  // Cars the OTHER players hold: their colour for the ring, their initial for the badge on the car.
  // The player's own held car gets neither (they can see their own finger).
  const holds = useMemo(() => {
    const map = new Map<string, HoldInfo>();
    for (const [vehicleId, playerId] of Object.entries(locks)) {
      if (playerId === selfId) continue;
      const holder = room.players.find((p) => p.id === playerId);
      if (holder) {
        map.set(vehicleId, {
          color: playerColor(holder),
          initial: [...holder.name][0]?.toLocaleUpperCase() ?? "?",
          name: holder.name,
        });
      }
    }
    return map;
  }, [locks, selfId, room.players]);

  // Where every OTHER player is: the car they hold or have selected, with their badge.
  const markers = useMemo(() => {
    const map = new Map<string, HoldInfo[]>();
    const add = (vehicleId: string, playerId: string) => {
      const player = room.players.find((p) => p.id === playerId);
      if (!player || playerId === selfId || player.left) return;
      const list = map.get(vehicleId) ?? [];
      if (list.some((info) => info.name === player.name)) return;
      list.push({ color: playerColor(player), initial: [...player.name][0]?.toLocaleUpperCase() ?? "?", name: player.name });
      map.set(vehicleId, list);
    };
    for (const [vehicleId, playerId] of Object.entries(locks)) add(vehicleId, playerId);
    for (const [playerId, vehicleId] of Object.entries(coop?.focus ?? {})) add(vehicleId, playerId);
    return map;
  }, [locks, coop?.focus, selfId, room.players]);

  // Show another player's drag only while the server still says that car is theirs.
  const locksRef = useRef(locks);
  useEffect(() => {
    locksRef.current = locks;
  }, [locks]);
  useEffect(
    () =>
      client.onDrag((drag) => {
        if (drag.playerId !== selfId && locksRef.current[drag.vehicleId] === drag.playerId) {
          boardRef.current?.showRemoteDrag(drag.vehicleId, drag.at);
        }
      }),
    [client, selfId],
  );

  if (!coop || !level) return null;
  const holders = [...new Set(Object.values(locks))]
    .filter((id) => id !== selfId)
    .map((id) => room.players.find((p) => p.id === id))
    .filter((p) => p !== undefined);
  const hintShown = coop.hint !== undefined;
  const busy = counting || coop.solvedAt !== undefined;

  return (
    <MatchLayout
      hud={<MatchHud room={room} now={now} levelIndex={levelIndex} moves={coop.state.moveCount} />}
      board={
        <>
          <MatchBoard
            key={`${level.id}:${levelIndex}`}
            level={level}
            serverState={coop.state}
            ackSeq={room.self?.ackSeq ?? 0}
            hint={coop.hint}
            disabled={busy || room.phase !== "playing"}
            onMove={(move) => client.act({ type: "move", move })}
            onSolvedExit={() => undefined}
            coop={{
              holds,
              markers,
              handleRef: boardRef,
              onFocus: (vehicleId) => client.focus(vehicleId),
              onGrab: (vehicleId) => client.grab(vehicleId),
              onDragMove: (vehicleId, at) => {
                // Throttled: a drag fires on every pointer move, the others only need a smooth sample.
                const time = performance.now();
                if (time - lastDrag.current < DRAG_EVERY_MS) return;
                lastDrag.current = time;
                client.drag(vehicleId, at);
              },
              onRelease: (vehicleId) => client.release(vehicleId),
            }}
          />
          {counting && room.startsAt !== undefined ? <CountdownOverlay seconds={Math.ceil((room.startsAt - now) / 1000)} /> : null}
          {coop.solvedAt !== undefined ? (
            <p role="status" className="plate plate-night absolute inset-x-4 bottom-4 z-10 px-4 py-3 text-center font-bold">
              {t("mp.coopCleared")}
            </p>
          ) : null}
        </>
      }
      deck={
        <div className="flex flex-col gap-3">
          {coop.vote ? <VoteCard vote={coop.vote} room={room} selfId={selfId} now={now} client={client} /> : null}
          <div className="deck plate plate-night flex gap-2 p-3">
            <PlateKey size="tile" icon="undo" disabled={busy || !coop.canUndo} onClick={() => {
              playSound("ui-click");
              client.act({ type: "undo" });
            }}>
              <span className="deck-label">{t("game.undo")}</span>
            </PlateKey>
            <PlateKey size="tile" icon="redo" disabled={busy || !coop.canRedo} onClick={() => {
              playSound("ui-click");
              client.act({ type: "redo" });
            }}>
              <span className="deck-label">{t("game.redo")}</span>
            </PlateKey>
            <PlateKey size="tile" icon="restart" disabled={busy || coop.vote !== undefined} onClick={() => {
              playSound("ui-click");
              client.act({ type: "restart" });
            }}>
              <span className="deck-label">{t("game.restart")}</span>
            </PlateKey>
            <PlateKey
              size="tile"
              icon="hint"
              tone={coop.hintsLeft > 0 || hintShown ? "sun" : "paper"}
              disabled={busy || coop.vote !== undefined || (coop.hintsLeft <= 0 && !hintShown)}
              className="relative"
              onClick={() => {
                playSound("ui-click");
                client.hint();
              }}
            >
              <span aria-hidden="true" className="absolute end-1.5 top-1 text-xs font-black tabular-nums leading-none">
                {coop.hintsLeft}
              </span>
              <span className="deck-label">{t("game.hint")}</span>{" "}
              <span className="sr-only">{t("mp.teamHints", { n: coop.hintsLeft })}</span>
            </PlateKey>
          </div>
        </div>
      }
      side={
        <>
          {holders.length > 0 ? (
            <ul aria-live="polite" className="flex flex-col gap-1 text-sm">
              {holders.map((holder) => (
                <li key={holder.id} className="flex items-center gap-2">
                  <PlayerBadge player={holder} size={22} />
                  {t("mp.holding", { name: holder.name })}
                </li>
              ))}
            </ul>
          ) : null}
          <ul className="plate plate-night flex flex-wrap gap-x-4 gap-y-2 p-3">
            {room.players
              .filter((p) => !p.left)
              .map((player) => (
                <li key={player.id} className={`flex items-center gap-2 text-sm ${player.connected ? "" : "opacity-60"}`}>
                  <PlayerBadge player={player} size={26} />
                  <span className={`max-w-[8rem] truncate font-bold ${player.id === selfId ? "text-sun" : ""}`}>{player.name}</span>
                  {!player.connected ? <span className="text-xs text-muted">{t("mp.away")}</span> : null}
                </li>
              ))}
          </ul>
          {state.error === "no-hints" || state.error === "vote-open" ? (
            <p role="status" className="text-center text-sm font-semibold">
              {t(`mp.error.${state.error}`)}
            </p>
          ) : null}
          <FeedList feed={room.feed} limit={4} />
          <div className="flex flex-wrap gap-3">
            <RoomExitKey client={client} isHost={isHost} />
          </div>
        </>
      }
    />
  );
}

/** Props of {@link VoteCard}. */
interface VoteCardProps {
  vote: PublicVote;
  room: RoomSnapshot;
  selfId: string | undefined;
  now: number;
  client: RoomClient;
}

/**
 * The open vote: the question with Yes/No for the others, a waiting line for the one who asked, the
 * count so far and the seconds left (silence counts as no).
 *
 * @param props - See {@link VoteCardProps}.
 * @returns The vote card.
 */
function VoteCard({ vote, room, selfId, now, client }: VoteCardProps) {
  const { t } = useI18n();
  const by = room.players.find((p) => p.id === vote.by);
  const seconds = Math.max(0, Math.ceil((vote.endsAt - now) / 1000));
  const mine = vote.by === selfId;
  const answered = selfId !== undefined && (vote.yes.includes(selfId) || vote.no.includes(selfId));
  return (
    <section role="alertdialog" aria-live="assertive" className="plate plate-sun flex flex-col gap-3 p-4 text-night">
      <p className="font-bold">
        {mine
          ? t("mp.vote.mine", { s: seconds })
          : t(vote.kind === "hint" ? "mp.vote.hint" : "mp.vote.restart", { name: by?.name ?? "" })}
      </p>
      <p className="text-sm font-semibold">
        {t("mp.vote.count", { yes: vote.yes.length, no: vote.no.length })}
        {!mine ? <> · {t("mp.vote.waiting", { s: seconds })}</> : null}
      </p>
      {!mine ? (
        <div className="flex gap-3">
          <PlateKey tone="green" icon="check" pressed={answered && vote.yes.includes(selfId ?? "")} className="flex-1" onClick={() => client.vote(vote.id, true)}>
            {t("mp.vote.yes")}
          </PlateKey>
          <PlateKey tone="paper" icon="close" pressed={answered && vote.no.includes(selfId ?? "")} className="flex-1" onClick={() => client.vote(vote.id, false)}>
            {t("mp.vote.no")}
          </PlateKey>
        </div>
      ) : null}
    </section>
  );
}
