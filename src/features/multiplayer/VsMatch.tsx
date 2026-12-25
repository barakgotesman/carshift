import { useState } from "react";
import { PlateKey } from "../../components/common/PlateKey";
import { getLevelById } from "../../data/level-packs";
import type { RoomSnapshot } from "../../game/multiplayer/protocol";
import { useI18n } from "../../hooks/useI18n";
import { playSound } from "../../hooks/useSound";
import type { RoomClient, RoomClientState } from "../../services/multiplayer/room-client";
import { FeedList } from "./FeedList";
import { MatchBoard } from "./MatchBoard";
import { MatchLayout } from "./MatchLayout";
import { CountdownOverlay, MatchHud } from "./MatchHud";
import { RaceBoard } from "./RaceBoard";
import { useServerNow } from "./room-ui";

/** Props of {@link VsMatch}. */
export interface VsMatchProps {
  room: RoomSnapshot;
  state: RoomClientState;
  client: RoomClient;
}

/**
 * The VS race: the player's own board, the live race of everyone, the feed and the control deck.
 *
 * When the player clears a level, the board stays on it until the escape vehicle has driven off,
 * even though the server has already opened the next level; only then does the next level appear.
 *
 * @param props - See {@link VsMatchProps}.
 * @returns The race screen.
 */
export function VsMatch({ room, state, client }: VsMatchProps) {
  const { t } = useI18n();
  const now = useServerNow(state.clockOffset);
  const me = room.players.find((p) => p.id === state.playerId);
  const serverIndex = me?.levelIndex ?? 0;
  // Which playlist level this screen shows. It lags the server's while a solved board drives off.
  const [viewIndex, setViewIndex] = useState(serverIndex);
  // A reconnect can find the player further along (or a new round back at the start): follow it.
  const [lastServerIndex, setLastServerIndex] = useState(serverIndex);
  if (serverIndex !== lastServerIndex) {
    setLastServerIndex(serverIndex);
    if (serverIndex < viewIndex || serverIndex > viewIndex + 1) setViewIndex(serverIndex);
  }
  const total = room.playlist.length;
  const finished = viewIndex >= total;
  const levelId = room.playlist[Math.min(viewIndex, total - 1)];
  const level = levelId ? getLevelById(levelId) : undefined;
  const self = room.self;
  const onServerLevel = viewIndex === serverIndex;
  const counting = room.phase === "countdown";
  const isHost = room.hostId === state.playerId;
  const hintsLeft = me?.hintsLeft ?? 0;
  const hintShown = self?.hint !== undefined;

  /** Runs a history key with its click. */
  const history = (type: "undo" | "redo" | "restart") => {
    playSound("ui-click");
    client.act({ type });
  };

  return (
    <MatchLayout
      hud={<MatchHud room={room} now={now} levelIndex={viewIndex} moves={onServerLevel ? (self?.state.moveCount ?? 0) : 0} />}
      board={
        <>
          {finished || !level ? (
            <p role="status" className="well grid h-full place-items-center px-4 text-center text-lg font-bold">
              {t("mp.yourDone")}
            </p>
          ) : (
            <MatchBoard
              key={`${level.id}:${viewIndex}`}
              level={level}
              serverState={onServerLevel ? self?.state : undefined}
              ackSeq={self?.ackSeq ?? 0}
              hint={onServerLevel ? self?.hint : undefined}
              disabled={counting || !onServerLevel || room.phase !== "playing"}
              onMove={(move) => client.act({ type: "move", move })}
              onSolvedExit={() => setViewIndex(Math.max(viewIndex + 1, serverIndex))}
            />
          )}
          {counting && room.startsAt !== undefined ? <CountdownOverlay seconds={Math.ceil((room.startsAt - now) / 1000)} /> : null}
        </>
      }
      deck={
        finished ? null : (
          <div className="deck plate plate-night flex gap-2 p-3">
            <PlateKey size="tile" icon="undo" disabled={counting || !self?.canUndo} onClick={() => history("undo")}>
              <span className="deck-label">{t("game.undo")}</span>
            </PlateKey>
            <PlateKey size="tile" icon="redo" disabled={counting || !self?.canRedo} onClick={() => history("redo")}>
              <span className="deck-label">{t("game.redo")}</span>
            </PlateKey>
            <PlateKey size="tile" icon="restart" disabled={counting} onClick={() => history("restart")}>
              <span className="deck-label">{t("game.restart")}</span>
            </PlateKey>
            <PlateKey
              size="tile"
              icon="hint"
              // Empty stock turns the key plain; the badge and the hidden text say it in words too.
              tone={hintsLeft > 0 || hintShown ? "sun" : "paper"}
              disabled={counting || (hintsLeft <= 0 && !hintShown)}
              className="relative"
              onClick={() => {
                playSound("hint");
                client.hint();
              }}
            >
              <span aria-hidden="true" className="absolute end-1.5 top-1 text-xs font-black tabular-nums leading-none">
                {hintsLeft}
              </span>
              <span className="deck-label">{t("game.hint")}</span>{" "}
              <span className="sr-only">{t("game.hintsLeft", { n: hintsLeft, max: room.settings.hintsPerPlayer })}</span>
            </PlateKey>
          </div>
        )
      }
      side={
        <>
          {state.error === "no-hints" ? (
            <p role="status" className="text-center text-sm font-semibold">
              {t("mp.error.no-hints")}
            </p>
          ) : null}
          <div className="plate plate-night p-3">
            <RaceBoard players={room.players} playlistLength={total} selfId={state.playerId} />
          </div>
          <FeedList feed={room.feed} limit={3} />
          <div className="flex flex-wrap gap-3">
            {isHost ? (
              <PlateKey icon="close" onClick={() => client.end()}>
                {t("mp.endMatch")}
              </PlateKey>
            ) : null}
            <PlateKey icon="back" className="rtl:[&_svg]:-scale-x-100" onClick={() => client.leave()}>
              {t("mp.leave")}
            </PlateKey>
          </div>
        </>
      }
    />
  );
}
