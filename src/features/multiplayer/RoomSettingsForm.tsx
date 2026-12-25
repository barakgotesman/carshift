import { useId, useState, type ReactNode } from "react";
import { CountStepper } from "../../components/common/CountStepper";
import { Icon } from "../../components/common/Icon";
import { SegmentedControl } from "../../components/common/SegmentedControl";
import { BUILT_IN_LEVELS, DIFFICULTY_ORDER, getLevelNumber } from "../../data/level-packs";
import type { Difficulty } from "../../game/engine";
import {
  MAX_PLAYLIST,
  MAX_VS_HINTS,
  TIME_LIMITS,
  type RoomMode,
  type RoomSettings,
} from "../../game/multiplayer/protocol";
import { useI18n } from "../../hooks/useI18n";
import { playSound } from "../../hooks/useSound";
import { PLAYER_COLORS } from "./room-ui";

/** Props of {@link ModePicker} and {@link MatchRules}. */
export interface RoomSettingsProps {
  settings: RoomSettings;
  /** Only the host may change anything; everyone else reads the same summary. */
  editable: boolean;
  onChange(settings: RoomSettings): void;
}

/** Playlist lengths offered for a random playlist. */
const COUNTS = [1, 2, 3, 5, 8, 10] as const;

/**
 * The biggest choice of the lobby: race or play together, as two plates side by side with a small
 * picture of each. The chosen one is lit sun-yellow and carries a tick, so it does not rely on
 * colour alone. Non-hosts see which one the host picked.
 *
 * @param props - See {@link RoomSettingsProps}.
 * @returns A radio group of two plates.
 */
export function ModePicker({ settings, editable, onChange }: RoomSettingsProps) {
  const { t } = useI18n();
  const name = useId();
  const modes: { value: RoomMode; label: string; note: string; picture: ReactNode }[] = [
    { value: "vs", label: t("mp.mode.vs"), note: t("mp.mode.vsShort"), picture: <RacePicture /> },
    { value: "coop", label: t("mp.mode.coop"), note: t("mp.mode.coopShort"), picture: <TogetherPicture /> },
  ];
  return (
    <fieldset disabled={!editable} className="flex flex-col gap-2">
      <legend className="sr-only">{t("mp.mode")}</legend>
      <div className="grid grid-cols-2 gap-3">
        {modes.map((mode) => {
          const on = settings.mode === mode.value;
          return (
            <label
              key={mode.value}
              className={`plate relative flex cursor-pointer flex-col items-center gap-2 px-3 pb-3 pt-4 text-center transition-transform duration-100 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:disabled]:cursor-default ${
                on ? "plate-sun text-night" : "plate-night"
              }`}
            >
              <input
                type="radio"
                name={name}
                className="sr-only"
                checked={on}
                onChange={() => {
                  playSound("ui-click");
                  onChange({ ...settings, mode: mode.value });
                }}
              />
              {on ? (
                <span aria-hidden="true" className="absolute end-2 top-2">
                  <Icon name="check" size={18} />
                </span>
              ) : null}
              {mode.picture}
              <span className="font-display text-lg font-black uppercase" style={{ fontStretch: "118%" }}>
                {mode.label}
              </span>
              <span className={`text-xs leading-snug ${on ? "text-night/80" : "text-muted"}`}>{mode.note}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/**
 * Three bars of different lengths in player colours: a race, read at a glance.
 *
 * @returns A decorative picture.
 */
export function RacePicture() {
  return (
    <span aria-hidden="true" className="well flex h-14 w-20 flex-col justify-center gap-1.5 px-2">
      {[0.85, 0.55, 0.35].map((width, i) => (
        <span key={i} className="h-2 rounded-[2px]" style={{ width: `${width * 100}%`, background: PLAYER_COLORS[i] }} />
      ))}
    </span>
  );
}

/**
 * One small board with two players' rings on its cars: everyone on the same board.
 *
 * @returns A decorative picture.
 */
export function TogetherPicture() {
  return (
    <span aria-hidden="true" className="relative grid h-14 w-20 place-items-center rounded-[0.6rem] bg-[#ece8da] p-1.5">
      <span className="absolute start-2 top-[1.15rem] h-3 w-8 rounded-[3px] bg-[#ff5a1f]" />
      <span
        className="absolute end-3 top-1.5 h-8 w-3 rounded-[3px] bg-[#2663eb]"
        style={{ boxShadow: `0 0 0 2px #0c1124, 0 0 0 4px ${PLAYER_COLORS[0]}` }}
      />
      <span
        className="absolute bottom-1.5 start-4 h-3 w-7 rounded-[3px] bg-[#12b886]"
        style={{ boxShadow: `0 0 0 2px #0c1124, 0 0 0 4px ${PLAYER_COLORS[1]}` }}
      />
    </span>
  );
}

/** Which rule row is open. */
type RuleRow = "levels" | "hints" | "time";

/**
 * The match rules as three summary rows (levels, hints, time limit). Each shows its current value;
 * the host taps a row to open its controls right below it, one row at a time, so the lobby stays
 * short instead of being one long form. Guests read the same summary.
 *
 * @param props - See {@link RoomSettingsProps}.
 * @returns The rule rows.
 */
export function MatchRules({ settings, editable, onChange }: RoomSettingsProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState<RuleRow | null>(null);
  const set = (patch: Partial<RoomSettings>) => onChange({ ...settings, ...patch });
  const toggle = (row: RuleRow) => {
    playSound("ui-click");
    setOpen((current) => (current === row ? null : row));
  };

  const bandNames = settings.bands.map((band) => t(`difficulty.${band}` as const)).join(", ");
  const levelsValue =
    settings.source === "pick"
      ? settings.levelIds.length > 0
        ? t("mp.levelsPicked", { list: settings.levelIds.map(getLevelNumber).join(", ") })
        : t("mp.levelsNone")
      : `${t("mp.levelsRandom", { count: t("mp.summaryLevels", { n: settings.randomCount }), bands: bandNames })}${
          settings.order === "shuffled" ? ` · ${t("mp.levelsMixed")}` : ""
        }`;
  const hintsValue =
    settings.mode === "coop"
      ? settings.hintsPerPlayer === 0
        ? t("mp.summaryNoHints")
        : t("mp.hintsShared", { n: settings.hintsPerPlayer })
      : settings.hintsPerPlayer === 0
        ? t("mp.summaryNoHints")
        : t("mp.hintsEach", { n: settings.hintsPerPlayer });
  const timeValue = settings.timeLimitMin === 0 ? t("mp.timeLimit.none") : t("mp.timeLimit.min", { n: settings.timeLimitMin });
  const levelsMissing = settings.source === "pick" && settings.levelIds.length === 0;

  return (
    <section aria-label={t("mp.rules")} className="well flex flex-col p-1.5">
      <Row
        label={t("mp.rowLevels")}
        value={levelsValue}
        warn={levelsMissing}
        editable={editable}
        open={open === "levels"}
        onToggle={() => toggle("levels")}
      >
        <LevelSettings settings={settings} set={set} />
      </Row>
      <Row
        label={t("mp.rowHints")}
        value={hintsValue}
        editable={editable}
        open={open === "hints"}
        onToggle={() => toggle("hints")}
      >
        <CountStepper
          label={t(settings.mode === "coop" ? "mp.hintsTeam" : "mp.hints")}
          picture={<Icon name="hint" size={28} />}
          value={settings.hintsPerPlayer}
          min={0}
          max={MAX_VS_HINTS}
          onChange={(hintsPerPlayer) => set({ hintsPerPlayer })}
        />
        {settings.mode === "coop" ? <p className="text-xs text-muted">{t("mp.hintsTeamNote")}</p> : null}
      </Row>
      <Row label={t("mp.rowTime")} value={timeValue} editable={editable} open={open === "time"} onToggle={() => toggle("time")}>
        <SegmentedControl
          label={t("mp.timeLimit")}
          options={TIME_LIMITS.map((n) => ({ value: n, label: n === 0 ? t("mp.timeLimit.none") : t("mp.timeLimit.min", { n }) }))}
          value={settings.timeLimitMin}
          onChange={(timeLimitMin) => set({ timeLimitMin })}
        />
      </Row>
    </section>
  );
}

/** Props of {@link Row}. */
interface RowProps {
  label: string;
  value: string;
  /** The value needs the host's attention (shown with an icon and in text, not by colour alone). */
  warn?: boolean;
  editable: boolean;
  open: boolean;
  onToggle(): void;
  children: ReactNode;
}

/**
 * One rule: its name and current value, and for the host a disclosure that opens its controls.
 *
 * @param props - See {@link RowProps}.
 * @returns The row.
 */
function Row({ label, value, warn = false, editable, open, onToggle, children }: RowProps) {
  const { t } = useI18n();
  const panelId = useId();
  const content = (
    <>
      <span className="text-xs font-bold uppercase tracking-wider text-muted">{label}</span>
      <span className={`flex min-w-0 flex-1 items-center justify-end gap-1.5 text-end font-semibold ${warn ? "text-sun" : ""}`}>
        {warn ? <Icon name="hint" size={16} /> : null}
        <span className="min-w-0">{value}</span>
      </span>
    </>
  );
  return (
    <div className="border-b border-paper/10 last:border-b-0">
      {editable ? (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          aria-label={`${t("mp.change", { setting: label })}: ${value}`}
          onClick={onToggle}
          className="flex min-h-14 w-full items-center gap-3 rounded-lg px-3 py-2 text-start hover:bg-paper/5 focus-visible:outline focus-visible:outline-2"
        >
          {content}
          <span aria-hidden="true" className={`shrink-0 text-muted transition-transform duration-150 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}>
            <Icon name="down" size={18} />
          </span>
        </button>
      ) : (
        <div className="flex min-h-14 items-center gap-3 px-3 py-2">{content}</div>
      )}
      {open ? (
        <div id={panelId} className="flex flex-col gap-4 px-3 pb-4 pt-1">
          {children}
        </div>
      ) : null}
    </div>
  );
}

/** Props of {@link LevelSettings}. */
interface LevelSettingsProps {
  settings: RoomSettings;
  set(patch: Partial<RoomSettings>): void;
}

/**
 * Where the levels come from: random (how many, which bands, which order) or chosen by hand.
 *
 * @param props - See {@link LevelSettingsProps}.
 * @returns The level controls.
 */
function LevelSettings({ settings, set }: LevelSettingsProps) {
  const { t } = useI18n();

  /**
   * Turns a band on or off for a random playlist; the last band cannot be turned off.
   *
   * @param band - The band.
   */
  const toggleBand = (band: Difficulty) => {
    const on = settings.bands.includes(band);
    if (on && settings.bands.length === 1) return;
    set({ bands: on ? settings.bands.filter((b) => b !== band) : DIFFICULTY_ORDER.filter((b) => b === band || settings.bands.includes(b)) });
  };

  return (
    <>
      <SegmentedControl
        label={t("mp.source")}
        options={[
          { value: "random", label: t("mp.source.random") },
          { value: "pick", label: t("mp.source.pick") },
        ]}
        value={settings.source}
        onChange={(source) => set({ source })}
      />
      {settings.source === "random" ? (
        <>
          <SegmentedControl
            label={t("mp.count")}
            options={COUNTS.map((n) => ({ value: n, label: String(n) }))}
            value={(COUNTS as readonly number[]).includes(settings.randomCount) ? settings.randomCount : 3}
            onChange={(randomCount) => set({ randomCount })}
          />
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-bold">{t("mp.bands")}</span>
            <div className="flex flex-wrap gap-2">
              {DIFFICULTY_ORDER.map((band) => {
                const on = settings.bands.includes(band);
                return (
                  <button
                    key={band}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleBand(band)}
                    className={`flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-bold focus-visible:outline focus-visible:outline-2 ${
                      on ? "bg-sun text-night" : "bg-paper/10 text-paper hover:bg-paper/20"
                    }`}
                  >
                    {/* A tick as well as the colour, so the choice is not shown by colour alone. */}
                    {on ? <Icon name="check" size={16} /> : null}
                    {t(`difficulty.${band}` as const)}
                  </button>
                );
              })}
            </div>
          </div>
          <SegmentedControl
            label={t("mp.order")}
            options={[
              { value: "easy-first", label: t("mp.order.easy-first") },
              { value: "shuffled", label: t("mp.order.shuffled") },
            ]}
            value={settings.order}
            onChange={(order) => set({ order })}
          />
        </>
      ) : (
        <LevelPicker levelIds={settings.levelIds} onChange={(levelIds) => set({ levelIds })} />
      )}
    </>
  );
}

/** Props of {@link LevelPicker}. */
interface LevelPickerProps {
  levelIds: readonly string[];
  onChange(levelIds: string[]): void;
}

/**
 * Hand-picks a playlist: the chosen levels in order (tap to remove), then the level numbers of one
 * band at a time (tap to add).
 *
 * @param props - See {@link LevelPickerProps}.
 * @returns The picker.
 */
function LevelPicker({ levelIds, onChange }: LevelPickerProps) {
  const { t } = useI18n();
  const [band, setBand] = useState<Difficulty>("starter");
  const inBand = BUILT_IN_LEVELS.filter((level) => level.difficulty === band);
  const full = levelIds.length >= MAX_PLAYLIST;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-bold">
          {t("mp.pick")} <span dir="ltr" className="tabular-nums text-muted">({levelIds.length}/{MAX_PLAYLIST})</span>
        </span>
        {levelIds.length === 0 ? (
          <p className="text-sm text-muted">{t("mp.pickEmpty")}</p>
        ) : (
          <ol className="flex flex-wrap gap-2">
            {levelIds.map((id) => {
              const n = getLevelNumber(id);
              return (
                <li key={id}>
                  <button
                    type="button"
                    aria-label={t("mp.pickRemove", { n })}
                    onClick={() => onChange(levelIds.filter((other) => other !== id))}
                    className="flex min-h-11 items-center gap-1 rounded-lg bg-sun px-3 font-display font-black tabular-nums text-night focus-visible:outline focus-visible:outline-2"
                  >
                    {n}
                    <Icon name="close" size={14} />
                  </button>
                </li>
              );
            })}
          </ol>
        )}
      </div>
      {/* Which band's level numbers are listed below (one at a time). */}
      <div role="group" aria-label={t("mp.bands")} className="flex flex-wrap gap-1.5">
        {DIFFICULTY_ORDER.map((b) => (
          <button
            key={b}
            type="button"
            aria-pressed={band === b}
            onClick={() => setBand(b)}
            className={`min-h-11 rounded-lg px-3 text-sm font-bold focus-visible:outline focus-visible:outline-2 ${
              band === b ? "bg-paper text-night" : "bg-paper/10 text-paper hover:bg-paper/20"
            }`}
          >
            {t(`difficulty.${b}` as const)}
          </button>
        ))}
      </div>
      {/* Level numbers stay left-to-right in Hebrew, like the level list. */}
      <div dir="ltr" className="grid max-h-52 grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1.5 overflow-y-auto pe-1">
        {inBand.map((level) => {
          const n = getLevelNumber(level.id);
          const chosen = levelIds.includes(level.id);
          return (
            <button
              key={level.id}
              type="button"
              aria-pressed={chosen}
              aria-label={chosen ? t("mp.pickRemove", { n }) : t("mp.pickAdd", { n })}
              disabled={!chosen && full}
              onClick={() => onChange(chosen ? levelIds.filter((id) => id !== level.id) : [...levelIds, level.id])}
              className={`min-h-11 rounded-md font-display text-sm font-black tabular-nums focus-visible:outline focus-visible:outline-2 disabled:opacity-30 ${
                chosen ? "bg-sun text-night underline underline-offset-2" : "bg-paper/10 text-paper hover:bg-paper/20"
              }`}
            >
              {n}
            </button>
          );
        })}
      </div>
    </div>
  );
}
