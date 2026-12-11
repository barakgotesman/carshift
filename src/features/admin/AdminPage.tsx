import { Plate } from "../../components/common/Plate";
import { PlateKey } from "../../components/common/PlateKey";
import { ACHIEVEMENTS } from "../../game/achievements";
import { useAdminPanel, type AdminSortKey } from "../../hooks/useAdminPanel";
import { NotFoundPage } from "../home/NotFoundPage";
import { achievementLabel } from "./admin-stats";
import { PlayerRowView } from "./PlayerRowView";

/**
 * The owner's admin panel (`#/admin`): who signed in, how far each player has got, their
 * achievements, and a few facts about where players get stuck. English only. The one action is
 * setting a player's hint stock (in the player's details).
 *
 * The server decides who may see the data (`api/admin.ts`); anyone else, signed in or not, sees
 * the ordinary "page not found" page, so the panel does not advertise itself. All state and logic
 * live in {@link useAdminPanel}; this component only draws it.
 *
 * @returns The admin page.
 */
export function AdminPage() {
  const { signedIn, load, data, counts, walls, holders, visible, query, setQuery, sort, sortBy, openUid, toggleOpen, refresh, exportCsv, setHints, hintsNotice } =
    useAdminPanel();

  // Signed out, or refused by the server: behave like any unknown address.
  if (!signedIn || load.status === "forbidden") return <NotFoundPage />;

  /** Column header button; shows the sort direction with an arrow and a label for screen readers. */
  const header = (key: AdminSortKey, text: string) => (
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
          Players with cloud save only. Players who never signed in are not counted here.
        </p>
      </div>

      {load.status === "loading" ? <p role="status">Loading players...</p> : null}
      {load.status === "failed" ? (
        <p role="alert">
          Could not load the players.{" "}
          <button type="button" className="underline" onClick={refresh}>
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
                    <span>{achievementLabel(achievement.id)}</span>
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
              <PlateKey tone="paper" size="sm" onClick={refresh}>Refresh</PlateKey>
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
                    {header("hints", "Hints")}
                    {header("lastActive", "Last active")}
                  </tr>
                </thead>
                <tbody>
                  {visible.map((row) => (
                    <PlayerRowView
                      key={row.player.uid}
                      row={row}
                      open={openUid === row.player.uid}
                      onToggle={() => toggleOpen(row.player.uid)}
                      onSetHints={setHints}
                      notice={hintsNotice?.uid === row.player.uid ? hintsNotice.text : undefined}
                    />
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
