import { useCallback, useEffect, useMemo, useState } from "react";
import { BUILT_IN_LEVELS } from "../data/level-packs";
import { LEVEL_OPTIMALS } from "../data/level-optimals";
import {
  achievementHolders,
  biggestWalls,
  levelStats,
  playerCounts,
  rowsToCsv,
  toPlayerRow,
  type PlayerRow,
} from "../features/admin/admin-stats";
import { fetchAdminData, setPlayerHints, type AdminData } from "../services/cloud/admin-client";
import { useCloudSync } from "./useCloudSync";

/** What the players table can be sorted by. */
export type AdminSortKey = "uid" | "cleared" | "stars" | "achievementCount" | "hints" | "lastActive";

/** Loading state of the panel. `forbidden` renders as a page that does not exist. */
type Load = { status: "loading" } | { status: "failed" } | { status: "forbidden" } | { status: "ok"; data: AdminData };

/** The current sort column and direction. */
interface Sort {
  key: AdminSortKey;
  desc: boolean;
}

/**
 * Compares two table rows by one column.
 *
 * @param a - First row.
 * @param b - Second row.
 * @param key - The column to compare.
 * @returns Negative, zero or positive, like `Array.sort` expects (ascending).
 */
function compareRows(a: PlayerRow, b: PlayerRow, key: AdminSortKey): number {
  const left = key === "uid" ? a.player.uid : a[key];
  const right = key === "uid" ? b.player.uid : b[key];
  return left < right ? -1 : left > right ? 1 : 0;
}

/**
 * Downloads text as a CSV file through a temporary link.
 *
 * @param csv - The file contents.
 * @param filename - The name the browser saves it under.
 */
function downloadCsv(csv: string, filename: string): void {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * Everything the owner's admin panel needs besides markup: loading the players from the server,
 * working out the table rows and summary numbers, searching, sorting, which row is open, and
 * the CSV export. The data is held in memory only and never stored.
 *
 * @returns The panel state and its actions.
 */
export function useAdminPanel() {
  const { signedIn, getIdToken } = useCloudSync();
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [reloads, setReloads] = useState(0);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>({ key: "lastActive", desc: true });
  const [openUid, setOpenUid] = useState<string | undefined>(undefined);
  /** The last result of "set hints", shown under that player's details. */
  const [hintsNotice, setHintsNotice] = useState<{ uid: string; text: string } | undefined>(undefined);

  // Asked on arrival and on "Refresh"; a stale answer from an earlier call is ignored.
  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    void (async () => {
      const idToken = await getIdToken();
      const result = idToken ? await fetchAdminData(idToken) : ({ status: "failed" } as const);
      if (!cancelled) setLoad(result);
    })();
    return () => {
      cancelled = true;
    };
  }, [signedIn, getIdToken, reloads]);

  const data = load.status === "ok" ? load.data : undefined;
  const rows = useMemo(
    () => (data ? data.players.map((player) => toPlayerRow(player, BUILT_IN_LEVELS, LEVEL_OPTIMALS)) : []),
    [data],
  );
  const counts = useMemo(() => (data ? playerCounts(data.players, Date.parse(data.generatedAt)) : undefined), [data]);
  const walls = useMemo(() => biggestWalls(levelStats(rows, BUILT_IN_LEVELS, LEVEL_OPTIMALS), 10), [rows]);
  const holders = useMemo(() => (data ? achievementHolders(data.players) : {}), [data]);
  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = needle ? rows.filter((row) => row.player.uid.toLowerCase().includes(needle)) : rows;
    const sign = sort.desc ? -1 : 1;
    return [...filtered].sort((a, b) => compareRows(a, b, sort.key) * sign);
  }, [rows, query, sort]);

  /** Switches the sort column, or flips the direction when it is already the sort column. */
  const sortBy = useCallback(
    (key: AdminSortKey) => setSort((current) => ({ key, desc: current.key === key ? !current.desc : key !== "uid" })),
    [],
  );

  /** Asks the server again; the panel shows "loading" until the answer arrives. */
  const refresh = useCallback(() => {
    setLoad({ status: "loading" });
    setReloads((n) => n + 1);
  }, []);

  /** Opens a player's details, or closes them when they are already open. */
  const toggleOpen = useCallback((uid: string) => setOpenUid((current) => (current === uid ? undefined : uid)), []);

  /**
   * Sets a player's hint stock on the server and, when it worked, shows the new number in the table
   * at once (the player's device takes it at its next sync).
   *
   * @param uid - The player's account id.
   * @param count - The wanted stock.
   */
  const setHints = useCallback(
    async (uid: string, count: number) => {
      setHintsNotice({ uid, text: "Saving..." });
      const idToken = await getIdToken();
      const result = idToken ? await setPlayerHints(idToken, uid, count) : ({ status: "failed" } as const);
      if (result.status === "ok") {
        const hints = result.hints;
        setLoad((current) =>
          current.status === "ok"
            ? { status: "ok", data: { ...current.data, players: current.data.players.map((p) => (p.uid === uid ? { ...p, hints } : p)) } }
            : current,
        );
        setHintsNotice({ uid, text: `Set to ${hints}. The player gets it at their next sync.` });
      } else {
        const text =
          result.status === "missing" ? "This player has no cloud save to change." : "Could not set the hints. Try again.";
        setHintsNotice({ uid, text });
      }
    },
    [getIdToken],
  );

  /** Downloads the visible rows as a CSV file. */
  const exportCsv = useCallback(() => downloadCsv(rowsToCsv(visible), "carshift-players.csv"), [visible]);

  return {
    /** False when nobody is signed in; the page then behaves like an unknown address. */
    signedIn,
    load,
    data,
    counts,
    walls,
    holders,
    visible,
    query,
    setQuery,
    sort,
    sortBy,
    openUid,
    toggleOpen,
    refresh,
    exportCsv,
    setHints,
    hintsNotice,
  };
}
