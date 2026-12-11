import { BUILT_IN_LEVELS } from "../../data/level-packs";
import { achievementLabel, formatDay, formatDayTime, type PlayerRow } from "./admin-stats";

/** Props of {@link PlayerRowView}. */
interface PlayerRowViewProps {
  row: PlayerRow;
  /** Whether the detail row underneath is shown. */
  open: boolean;
  onToggle: () => void;
}

/**
 * One player in the table, with a detail row underneath when opened.
 *
 * @param props - The row, whether it is open, and the toggle.
 * @returns Two table rows (the summary, and the detail when open).
 */
export function PlayerRowView({ row, open, onToggle }: PlayerRowViewProps) {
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
        <td className="px-3 py-1 tabular-nums">{row.hints < 0 ? "-" : row.hints}</td>
        <td className="px-3 py-1">{formatDayTime(row.lastActive)}</td>
      </tr>
      {open ? (
        <tr className="bg-paper/5">
          <td colSpan={7} className="px-3 py-3">
            <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
              <dt className="opacity-70">Joined</dt><dd>{formatDay(player.createdAt)}</dd>
              <dt className="opacity-70">Last sign-in</dt><dd>{formatDay(player.lastSignInAt)}</dd>
              <dt className="opacity-70">Last level opened</dt><dd>{player.lastPlayed ? `${player.lastPlayed.levelId} (${formatDay(player.lastPlayed.at)})` : "-"}</dd>
              <dt className="opacity-70">Hints held</dt><dd>{player.hints ?? "-"}</dd>
            </dl>
            <p className="mt-3 font-bold">Achievements ({unlocked.length})</p>
            <p className="text-sm">{unlocked.length ? unlocked.map(([id, at]) => `${achievementLabel(id)} (${formatDay(at)})`).join(", ") : "none"}</p>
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
