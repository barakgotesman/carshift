import { useEffect, useMemo, useState } from "react";
import { Plate } from "../../components/common/Plate";
import { PlateKey } from "../../components/common/PlateKey";
import { BUILT_IN_LEVELS } from "../../data/level-packs";
import { LEVEL_OPTIMALS } from "../../data/level-optimals";
import { ACHIEVEMENTS } from "../../game/achievements";
import { useCloudSync } from "../../hooks/useCloudSync";
import { fetchAdminData, type AdminData } from "../../services/cloud/admin-client";
import { NotFoundPage } from "../home/NotFoundPage";
import {
  achievementHolders,
  biggestWalls,
  levelStats,
  playerCounts,
  rowsToCsv,
  toPlayerRow,
  type PlayerRow,
} from "./admin-stats";

/** What the table can be sorted by. */
type SortKey = "uid" | "cleared" | "stars" | "achievementCount" | "lastActive";

/** Loading state of the panel. `forbidden` renders as a page that does not exist. */
type Load = { status: "loading" } | { status: "failed" } | { status: "forbidden" } | { status: "ok"; data: AdminData };

/**
 * Formats an ISO date for the admin (always English, day precision).
 *
 * @param iso - The date, or undefined.
 * @returns For example "8 Dec 2026", or a dash.
 */
function day(iso: string | undefined): string {
  const time = iso ? Date.parse(iso) : Number.NaN;
  return Number.isNaN(time) ? "-" : new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(time);
}

/**
 * Turns an achievement id into a readable label (the panel is English only).
 *
 * @param id - For example `no-hint-10`.
 * @returns For example "no hint 10".
 */
function label(id: string): string {
  return id.replaceAll("-", " ");
}

/**
 * The owner's admin panel (`#/admin`): who signed in, how far each player has got, their
 * achievements, and a few facts about where players get stuck. Read only, English only.
 *
 * The server decides who may see the data (`api/admin.ts`); anyone else, signed in or not, sees
 * the ordinary "page not found" page, so the panel does not advertise itself. The data is held in
 * memory while the page is open and is never stored.
 *
 * @returns The admin page.
 */
export function AdminPage() {
  const { signedIn, getIdToken } = useCloudSync();
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [reloads, setReloads] = useState(0);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: "lastActive", desc: true });
  const [openUid, setOpenUid] = useState<string | undefined>(undefined);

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
    return [...filtered].sort((a, b) => {
      const left = sort.key === "uid" ? a.player.uid : a[sort.key];
      const right = sort.key === "uid" ? b.player.uid : b[sort.key];
      return (left < right ? -1 : left > right ? 1 : 0) * sign;
    });
  }, [rows, query, sort]);

  // Signed out, or refused by the server: behave like any unknown address.
  if (!signedIn || load.status === "forbidden") return <NotFoundPage />;

  /** Switches the sort column, or flips the direction when it is already the sort column. */
  const sortBy = (key: SortKey) => setSort((current) => ({ key, desc: current.key === key ? !current.desc : key !== "uid" }));

  /** Downloads the visible rows as a CSV file. */
  const exportCsv = () => {
    const url = URL.createObjectURL(new Blob([rowsToCsv(visible)], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "carshift-players.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  /** Column header button; shows the sort direction with an arrow and a label for screen readers. */
  const header = (key: SortKey, text: string) => (
    <th scope="col" aria-sort={sort.key === key ? (sort.desc ? "descending" : "ascending") : "none"} className="px-3 py-2 text-start">
      <button type="button" onClick={() => sortBy(key)} className="min-h-11 font-bold uppercase tracking-wide">
        {text} {sort.key === key ? (sort.desc ? "▾" : "▴") : ""}
      </button>
    </th>
  );

  return (
    <div className="flex flex-col gap-5 pt-1" dir="ltr">
      <div className="flex flex-col gap-4">
        <PlateKey to="/" icon="back" label="Back" size="icon" tone="night" className="w-fit" />
        <h1 className="font-display text-3xl font-black uppercase leading-tight sm:text-4xl" style={{ fontStretch: "125%" }}>
          Admin
        </h1>
        <p className="text-sm opacity-80">
          Players with cloud save only. Players who never signed in are not counted here. Read only.
        </p>
      </div>

      {load.status === "loading" ? <p role="status">Loading players...</p> : null}
      {load.status === "failed" ? (
        <p role="alert">
          Could not load the players.{" "}
          <button type="button" className="underline" onClick={() => { setLoad({ status: "loading" }); setReloads((n) => n + 1); }}>
            Try again
          </button>
        </p>
      ) : null}

      {data && counts ? (
        <>
          {data.truncated ? <p role="alert">The list was cut short; only the first players are shown.</p> : null}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              ["Players", counts.total],
              ["New (7 days)", counts.newLast7],
              ["New (30 days)", counts.newLast30],
              ["Active (7 days)", counts.activeLast7],
              ["Active (30 days)", counts.activeLast30],
            ].map(([name, value]) => (
              <Plate key={name} compact>
                <p className="text-xs uppercase opacity-70">{name}</p>
                <p className="font-display text-3xl font-black tabular-nums">{value}</p>
              </Plate>
            ))}
          </div>

          <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
            <Plate title="Where players are stuck">
              {walls.length === 0 ? (
                <p>No player is waiting on a level yet.</p>
              ) : (
                <ol className="flex flex-col gap-1">
                  {walls.map((wall) => (
                    <li key={wall.levelId} className="flex justify-between gap-3">
                      <span>{wall.levelId}</span>
                      <span className="tabular-nums">{wall.waiting} waiting, {wall.clears} cleared</span>
                    </li>
                  ))}
                </ol>
              )}
            </Plate>
            <Plate title="Achievements held">
              <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto">
                {ACHIEVEMENTS.map((achievement) => (
                  <li key={achievement.id} className="flex justify-between gap-3">
                    <span>{label(achievement.id)}</span>
                    <span className="tabular-nums">{holders[achievement.id] ?? 0}</span>
                  </li>
                ))}
              </ul>
            </Plate>
          </div>

          <Plate title="Players">
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2">
                <span className="sr-only">Search by player ID</span>
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search player ID"
                  className="min-h-11 rounded-lg bg-paper/10 px-3"
                />
              </label>
              <PlateKey tone="paper" size="sm" onClick={exportCsv}>Export CSV</PlateKey>
              <PlateKey tone="paper" size="sm" onClick={() => { setLoad({ status: "loading" }); setReloads((n) => n + 1); }}>Refresh</PlateKey>
              <span className="text-sm opacity-70">{visible.length} shown</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    {header("uid", "Player ID")}
                    {header("cleared", "Cleared")}
                    <th scope="col" className="px-3 py-2 text-start">Up to</th>
                    {header("stars", "Stars")}
                    {header("achievementCount", "Badges")}
                    {header("lastActive", "Last active")}
                  </tr>
                </thead>
                <tbody>
                  {visible.map((row) => (
                    <PlayerRowView key={row.player.uid} row={row} open={openUid === row.player.uid} onToggle={() => setOpenUid(openUid === row.player.uid ? undefined : row.player.uid)} />
                  ))}
                </tbody>
              </table>
            </div>
          </Plate>
        </>
      ) : null}
    </div>
  );
}

/**
 * One player in the table, with a detail row underneath when opened.
 *
 * @param props - The row, whether it is open, and the toggle.
 * @returns Two table rows (the summary, and the detail when open).
 */
function PlayerRowView({ row, open, onToggle }: { row: PlayerRow; open: boolean; onToggle: () => void }) {
  const { player } = row;
  const unlocked = Object.entries(player.achievements).sort((a, b) => a[1].localeCompare(b[1]));
  return (
    <>
      <tr className="border-t border-paper/10">
        <td className="px-3 py-1">
          <button type="button" aria-expanded={open} onClick={onToggle} className="min-h-11 break-all text-start font-mono text-xs underline-offset-2 hover:underline">
            {player.uid}
          </button>
        </td>
        <td className="px-3 py-1 tabular-nums">{row.cleared}/{BUILT_IN_LEVELS.length}</td>
        <td className="px-3 py-1">{row.upTo ?? "all cleared"}</td>
        <td className="px-3 py-1 tabular-nums">{row.stars}</td>
        <td className="px-3 py-1 tabular-nums">{row.achievementCount}</td>
        <td className="px-3 py-1">{day(row.lastActive)}</td>
      </tr>
      {open ? (
        <tr className="bg-paper/5">
          <td colSpan={6} className="px-3 py-3">
            <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
              <dt className="opacity-70">Joined</dt><dd>{day(player.createdAt)}</dd>
              <dt className="opacity-70">Last sign-in</dt><dd>{day(player.lastSignInAt)}</dd>
              <dt className="opacity-70">Last level opened</dt><dd>{player.lastPlayed ? `${player.lastPlayed.levelId} (${day(player.lastPlayed.at)})` : "-"}</dd>
              <dt className="opacity-70">Hints held</dt><dd>{player.hints ?? "-"}</dd>
            </dl>
            <p className="mt-3 font-bold">Achievements ({unlocked.length})</p>
            <p className="text-sm">{unlocked.length ? unlocked.map(([id, at]) => `${label(id)} (${day(at)})`).join(", ") : "none"}</p>
            <p className="mt-3 font-bold">Counters</p>
            <p className="text-sm">
              {Object.keys(player.counters).length
                ? Object.entries(player.counters).map(([name, value]) => `${name}: ${value}`).join(", ")
                : "none"}
            </p>
          </td>
        </tr>
      ) : null}
    </>
  );
}
