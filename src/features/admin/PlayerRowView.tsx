import { useState } from "react";
import { PlateKey } from "../../components/common/PlateKey";
import { BUILT_IN_LEVELS } from "../../data/level-packs";
import { MAX_HINTS } from "../../game/hints/hint-stock";
import { achievementLabel, formatDay, formatDayTime, type PlayerRow } from "./admin-stats";

/** Props of {@link PlayerRowView}. */
interface PlayerRowViewProps {
  row: PlayerRow;
  /** Whether the detail row underneath is shown. */
  open: boolean;
  onToggle: () => void;
  /** Sets this player's hint stock on the server. */
  onSetHints: (uid: string, count: number) => Promise<void>;
  /** The result of the last "set hints" for this player, if any. */
  notice?: string;
}

/**
 * The "set hints" control in a player's details: a number from 0 to the maximum (the maximum by
 * default, so one press fills the stock) and a button.
 *
 * @param props - The player's id, their current hints (or undefined), the action, and the last result.
 * @returns The control.
 */
function SetHintsControl({
  uid,
  onSetHints,
  notice,
}: {
  uid: string;
  onSetHints: (uid: string, count: number) => Promise<void>;
  notice?: string;
}) {
  const [value, setValue] = useState(String(MAX_HINTS));
  const count = Number(value);
  // The server checks again; this only keeps the button from sending an obviously wrong number.
  const valid = value !== "" && Number.isInteger(count) && count >= 0 && count <= MAX_HINTS;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-3">
      <label className="flex items-center gap-2">
        <span className="font-bold">Set hints (0-{MAX_HINTS})</span>
        <input
          type="number"
          inputMode="numeric"
          min={0}
          max={MAX_HINTS}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className="min-h-11 w-20 rounded-lg bg-paper/10 px-3 tabular-nums"
        />
      </label>
      <PlateKey tone="paper" size="sm" onClick={() => void onSetHints(uid, count)} disabled={!valid}>
        Set hints
      </PlateKey>
      {notice ? <span role="status" className="text-sm">{notice}</span> : null}
    </div>
  );
}

/**
 * One player in the table, with a detail row underneath when opened.
 *
 * @param props - The row, whether it is open, the toggle, the hints action and its last result.
 * @returns Two table rows (the summary, and the detail when open).
 */
export function PlayerRowView({ row, open, onToggle, onSetHints, notice }: PlayerRowViewProps) {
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
              <dt className="opacity-70">Joined</dt><dd>{formatDayTime(player.createdAt)}</dd>
              <dt className="opacity-70">Last sign-in</dt><dd>{formatDayTime(player.lastSignInAt)}</dd>
              <dt className="opacity-70">Last level opened</dt><dd>{player.lastPlayed ? `${player.lastPlayed.levelId} (${formatDayTime(player.lastPlayed.at)})` : "-"}</dd>
              <dt className="opacity-70">Hints held</dt><dd>{player.hints ?? "-"}</dd>
            </dl>
            <SetHintsControl uid={player.uid} onSetHints={onSetHints} notice={notice} />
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
