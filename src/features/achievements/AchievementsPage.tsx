import { useMemo } from "react";
import { PlateKey } from "../../components/common/PlateKey";
import { LEVEL_OPTIMALS } from "../../data/level-optimals";
import { BUILT_IN_LEVELS } from "../../data/level-packs";
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_CATEGORIES,
  LADDERS,
  getAchievement,
  progressOf,
  type AchievementContext,
  type AchievementDefinition,
} from "../../game/achievements";
import { useAchievements } from "../../hooks/useAchievements";
import { useCloudSync } from "../../hooks/useCloudSync";
import { useI18n } from "../../hooks/useI18n";
import { useProgress } from "../../hooks/useProgress";
import type { MessageKey } from "../../i18n";
import { AchievementBadge } from "./AchievementBadge";

/** Bundled levels with their band, built once. */
const LEVELS = BUILT_IN_LEVELS.map((level) => ({ id: level.id, difficulty: level.difficulty }));

/**
 * Formats an unlock time for the page's language.
 *
 * @param iso - The time as ISO 8601.
 * @param language - The page language (`en` or `he`).
 * @returns For example "8 December 2026", or an empty string when unreadable.
 */
function formatDate(iso: string, language: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  // Explicit regional locales: bare `en` would give the US order.
  return new Intl.DateTimeFormat(language === "he" ? "he-IL" : "en-GB", { dateStyle: "medium" }).format(date);
}

/**
 * One achievement as a card: medal, name, what it asks for, and either a progress bar (still
 * locked, count-based) or the date it was earned.
 *
 * @param props - The achievement and its state.
 * @returns A list item.
 */
function AchievementCard({
  definition,
  unlockedAt,
  current,
  goal,
}: {
  definition: AchievementDefinition;
  unlockedAt: string | undefined;
  current: number;
  goal: number;
}) {
  const { t, language } = useI18n();
  const unlocked = unlockedAt !== undefined;
  const name = t(`ach.${definition.id}.name` as MessageKey);
  const showBar = !unlocked && goal > 1;
  return (
    <li
      className={`plate plate-night flex items-start gap-3 p-3 ${unlocked ? "" : "opacity-80"}`}
      aria-label={`${name}. ${t(unlocked ? "ach.unlocked" : "ach.locked")}`}
    >
      <AchievementBadge icon={definition.icon} unlocked={unlocked} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="font-display text-base font-black leading-tight">{name}</p>
        <p className="text-sm text-muted">{t(`ach.${definition.id}.desc` as MessageKey)}</p>
        {unlocked ? (
          <p className="text-xs font-bold uppercase tracking-wide text-sun">
            {t("ach.unlockedOn", { date: formatDate(unlockedAt, language) })}
          </p>
        ) : showBar ? (
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className="h-2 flex-1 overflow-hidden rounded-full bg-paper/10">
              <span className="block h-full rounded-full bg-sun" style={{ width: `${Math.round((current / goal) * 100)}%` }} />
            </span>
            {/* Numbers stay left-to-right in Hebrew. */}
            <span className="text-xs font-bold tabular-nums text-muted">
              {t("ach.progress", { current, total: goal })}
            </span>
          </div>
        ) : null}
      </div>
    </li>
  );
}

/** What the page lists: a standalone achievement, or a ladder of levels shown as one card. */
type Item = { kind: "single"; definition: AchievementDefinition } | { kind: "ladder"; family: string; tiers: AchievementDefinition[] };

/**
 * Turns a category's achievements into list items, folding every ladder into one item placed where
 * its first level is.
 *
 * @param group - The category's achievements in catalog order.
 * @returns Items in display order.
 */
function toItems(group: readonly AchievementDefinition[]): Item[] {
  const items: Item[] = [];
  const seen = new Set<string>();
  for (const definition of group) {
    const family = definition.tier?.family;
    if (!family) {
      items.push({ kind: "single", definition });
    } else if (!seen.has(family)) {
      seen.add(family);
      const tiers = (LADDERS[family] ?? []).map((id) => getAchievement(id)).filter((d): d is AchievementDefinition => !!d);
      items.push({ kind: "ladder", family, tiers });
    }
  }
  return items;
}

/**
 * A ladder as one card: the medal and name of the highest level reached (or the first level while
 * none is), "Level k of n" with a pip per level, and what the next level asks with a progress bar.
 *
 * @param props - The ladder's levels, the unlock times and a way to read progress.
 * @returns A list item.
 */
function LadderCard({
  tiers,
  unlocked,
  progressFor,
}: {
  tiers: AchievementDefinition[];
  unlocked: Readonly<Record<string, string>>;
  progressFor: (definition: AchievementDefinition) => { current: number; goal: number };
}) {
  const { t, language } = useI18n();
  // Levels unlock in order in practice, but count what is really unlocked rather than stopping at the first gap.
  const earned = tiers.filter((definition) => unlocked[definition.id] !== undefined);
  const reached = earned.length;
  const top = earned.at(-1) ?? tiers[0]!;
  const next = tiers.find((definition) => unlocked[definition.id] === undefined);
  const nextProgress = next ? progressFor(next) : undefined;
  const topName = t(`ach.${top.id}.name` as MessageKey);
  const levelText = t("ach.level", { k: reached, n: tiers.length });
  return (
    <li
      className={`plate plate-night flex items-start gap-3 p-3 ${reached > 0 ? "" : "opacity-80"}`}
      aria-label={`${topName}. ${reached > 0 ? levelText : t("ach.locked")}`}
    >
      <AchievementBadge icon={top.icon} unlocked={reached > 0} />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p className="font-display text-base font-black leading-tight">{topName}</p>
        {/* One pip per level: filled for earned ones, so progress reads by shape as well as colour. */}
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="flex items-center gap-1">
            {tiers.map((definition, index) => (
              <span
                key={definition.id}
                className={`h-2.5 w-2.5 rounded-full border-2 border-sun ${index < reached ? "bg-sun" : "bg-transparent"}`}
              />
            ))}
          </span>
          <span className="text-xs font-bold uppercase tracking-wide text-sun">{levelText}</span>
        </div>
        {reached > 0 ? <p className="text-sm text-muted">{t(`ach.${top.id}.desc` as MessageKey)}</p> : null}
        {next && nextProgress ? (
          <div className="flex flex-col gap-1 rounded-lg bg-paper/5 px-2.5 py-1.5">
            <p className="text-xs font-bold text-muted">
              {t("ach.next", { name: t(`ach.${next.id}.name` as MessageKey) })}
              <span className="font-normal"> · {t(`ach.${next.id}.desc` as MessageKey)}</span>
            </p>
            {nextProgress.goal > 1 ? (
              <div className="flex items-center gap-2">
                <span aria-hidden="true" className="h-2 flex-1 overflow-hidden rounded-full bg-paper/10">
                  <span className="block h-full rounded-full bg-sun" style={{ width: `${Math.round((nextProgress.current / nextProgress.goal) * 100)}%` }} />
                </span>
                <span className="text-xs font-bold tabular-nums text-muted">
                  {t("ach.progress", { current: nextProgress.current, total: nextProgress.goal })}
                </span>
              </div>
            ) : null}
          </div>
        ) : (
          <p className="text-xs font-bold uppercase tracking-wide text-sun">{t("ach.maxLevel")}</p>
        )}
        {reached > 0 ? (
          <p className="text-xs text-muted">{t("ach.unlockedOn", { date: formatDate(unlocked[top.id]!, language) })}</p>
        ) : null}
      </div>
    </li>
  );
}

/**
 * The achievements page (`#/achievements`): every achievement grouped by theme, earned ones first
 * in each group. Locked count-based achievements show how far along the player is.
 *
 * @returns The page.
 */
export function AchievementsPage() {
  const { t } = useI18n();
  const { data, maps } = useAchievements();
  const { progress } = useProgress();
  const { signedIn } = useCloudSync();

  // Progress bars need the same numbers the evaluator uses, without an event.
  const ctx = useMemo<AchievementContext>(
    () => ({ levels: LEVELS, optimals: LEVEL_OPTIMALS, progress, maps, signedIn }),
    [progress, maps, signedIn],
  );
  /** Progress of one achievement from the player's current state. */
  const progressFor = (definition: AchievementDefinition) => progressOf(definition, ctx, data.counters);
  /** A standalone item sorts first when earned; a ladder never moves. */
  const isDone = (item: Item) => item.kind === "single" && data.unlocked[item.definition.id] !== undefined;
  const total = ACHIEVEMENTS.length;
  const done = ACHIEVEMENTS.filter((definition) => data.unlocked[definition.id] !== undefined).length;

  return (
    <div className="flex flex-col gap-6 pt-1">
      <div className="flex flex-col gap-4">
        <PlateKey to="/" icon="back" label={t("levels.back")} size="icon" tone="night" className="w-fit rtl:[&_svg]:-scale-x-100" />
        <h1 className="font-display text-3xl font-black uppercase leading-tight sm:text-4xl" style={{ fontStretch: "125%" }}>
          {t("ach.title")}
        </h1>
        <div className="flex max-w-sm flex-col gap-2">
          <p role="status" className="font-display text-lg font-black">
            {t("ach.summary", { done, total })}
          </p>
          <span aria-hidden="true" className="h-3 overflow-hidden rounded-full bg-paper/10">
            <span className="block h-full rounded-full bg-sun" style={{ width: `${Math.round((done / total) * 100)}%` }} />
          </span>
        </div>
      </div>

      {ACHIEVEMENT_CATEGORIES.map((category) => {
        const group = ACHIEVEMENTS.filter((definition) => definition.category === category);
        const groupDone = group.filter((definition) => data.unlocked[definition.id] !== undefined).length;
        // Standalone achievements: earned first. A ladder card always shows its progress, so it keeps its place.
        const items = toItems(group).sort((a, b) => Number(isDone(b)) - Number(isDone(a)));
        return (
          <section key={category} aria-labelledby={`ach-cat-${category}`} className="flex flex-col gap-3">
            <h2 id={`ach-cat-${category}`} className="flex items-baseline gap-3 font-display text-xl font-black uppercase">
              {t(`ach.cat.${category}` as MessageKey)}
              <span dir="ltr" className="text-sm font-bold tabular-nums text-muted">
                {groupDone}/{group.length}
              </span>
            </h2>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => {
                if (item.kind === "ladder") {
                  return <LadderCard key={item.family} tiers={item.tiers} unlocked={data.unlocked} progressFor={progressFor} />;
                }
                const { current, goal } = progressFor(item.definition);
                return (
                  <AchievementCard
                    key={item.definition.id}
                    definition={item.definition}
                    unlockedAt={data.unlocked[item.definition.id]}
                    current={current}
                    goal={goal}
                  />
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
