import { useState } from "react";
import { CountStepper } from "../../components/common/CountStepper";
import { Icon } from "../../components/common/Icon";
import { SegmentedControl } from "../../components/common/SegmentedControl";
import { BUILT_IN_LEVELS, DIFFICULTY_ORDER, getLevelNumber } from "../../data/level-packs";
import type { Difficulty } from "../../game/engine";
import {
  COOP_HINTS,
  MAX_PLAYLIST,
  MAX_VS_HINTS,
  TIME_LIMITS,
  type RoomSettings,
} from "../../game/multiplayer/protocol";
import { useI18n } from "../../hooks/useI18n";

/** Props of {@link RoomSettingsForm}. */
export interface RoomSettingsFormProps {
  settings: RoomSettings;
  /** Only the host may change anything; everyone else sees the same controls switched off. */
  editable: boolean;
  onChange(settings: RoomSettings): void;
}

/** Playlist lengths offered for a random playlist. */
const COUNTS = [1, 2, 3, 5, 8, 10] as const;

/**
 * The match settings: mode, where the levels come from, hints and the time limit.
 *
 * @param props - See {@link RoomSettingsFormProps}.
 * @returns The form.
 */
export function RoomSettingsForm({ settings, editable, onChange }: RoomSettingsFormProps) {
  const { t } = useI18n();
  const set = (patch: Partial<RoomSettings>) => onChange({ ...settings, ...patch });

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
    <fieldset disabled={!editable} className="flex flex-col gap-5">
      <legend className="sr-only">{t("mp.settings")}</legend>
      <div className="flex flex-col gap-1.5">
        <SegmentedControl
          label={t("mp.mode")}
          options={[
            { value: "vs", label: t("mp.mode.vs") },
            { value: "coop", label: t("mp.mode.coop") },
          ]}
          value={settings.mode}
          onChange={(mode) => set({ mode })}
        />
        <p className="text-sm text-muted">{t(settings.mode === "vs" ? "mp.mode.vsNote" : "mp.mode.coopNote")}</p>
      </div>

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
                    } disabled:cursor-default`}
                  >
                    {/* A tick as well as the colour, so the choice is not shown by colour alone. */}
                    {on ? <Icon name="check" size={16} /> : null}
                    {t(`difficulty.${band}` as const)}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-muted">{t("mp.bandsNote")}</p>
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

      {settings.mode === "vs" ? (
        <CountStepper
          label={t("mp.hints")}
          picture={<Icon name="hint" size={28} />}
          value={settings.hintsPerPlayer}
          min={0}
          max={MAX_VS_HINTS}
          disabled={!editable}
          onChange={(hintsPerPlayer) => set({ hintsPerPlayer })}
        />
      ) : (
        <p className="flex items-center gap-3 text-sm">
          <Icon name="hint" size={28} />
          {t("mp.hintsCoop", { n: COOP_HINTS })}
        </p>
      )}

      <SegmentedControl
        label={t("mp.timeLimit")}
        options={TIME_LIMITS.map((n) => ({ value: n, label: n === 0 ? t("mp.timeLimit.none") : t("mp.timeLimit.min", { n }) }))}
        value={settings.timeLimitMin}
        onChange={(timeLimitMin) => set({ timeLimitMin })}
      />
    </fieldset>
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
      <label className="flex flex-col gap-1 text-sm font-bold">
        {t("mp.bands")}
        <select
          value={band}
          onChange={(event) => setBand(event.target.value as Difficulty)}
          className="min-h-11 rounded-md border border-current/20 bg-night px-3 text-paper"
        >
          {DIFFICULTY_ORDER.map((b) => (
            <option key={b} value={b}>
              {t(`difficulty.${b}` as const)}
            </option>
          ))}
        </select>
      </label>
      {/* Level numbers stay left-to-right in Hebrew, like the level list. */}
      <div dir="ltr" className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1.5">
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
