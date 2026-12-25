import { useEffect, useState } from "react";
import { RoomClient, type RoomClientState } from "../../services/multiplayer/room-client";

/**
 * Opens one connection to the multiplayer server for as long as the screen is mounted.
 *
 * The client is created in an effect (not during render), so React's development double-mount
 * opens and closes a socket cleanly instead of leaking one.
 *
 * @param url - Server address, or `undefined` when this build has none.
 * @returns The client and its latest state (both `null` until connected for the first time).
 */
export function useRoomClient(url: string | undefined): { client: RoomClient | null; state: RoomClientState | null } {
  const [client, setClient] = useState<RoomClient | null>(null);
  const [state, setState] = useState<RoomClientState | null>(null);
  useEffect(() => {
    if (!url) return;
    const next = new RoomClient(url);
    // The socket is an external system: its state is mirrored into React once it exists.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setClient(next);
    setState(next.getState());
    const stop = next.subscribe(setState);
    return () => {
      stop();
      next.dispose();
      setClient(null);
      setState(null);
    };
  }, [url]);
  return { client, state };
}
