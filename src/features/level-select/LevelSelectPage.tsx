import { useEffect, useMemo, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { BoardThumb } from "../../components/common/BoardThumb";
import { Icon } from "../../components/common/Icon";
import { LedMeter } from "../../components/common/LedMeter";
import { Plate } from "../../components/common/Plate";
import { PlateKey } from "../../components/common/PlateKey";
import { SegmentDisplay } from "../../components/common/SegmentDisplay";
import { StarRating } from "../../components/common/StarRating";
import { LEVEL_OPTIMALS } from "../../data/level-optimals";
import { BUILT_IN_LEVELS, DIFFICULTY_ORDER } from "../../data/level-packs";
import { frontierIndex, isLevelUnlocked } from "../../game/progression/unlock";
import { starsFor } from "../../game/rating/stars";
import { useI18n } from "../../hooks/useI18n";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { useProgress } from "../../hooks/useProgress";
import type { MessageKey } from "../../i18n";
import { HintsPanel } from "./HintsPanel";
import {
  countByBand,
  filterLevels,
  filterToParams,
  numberLevels,
  pageSlots,
  paginate,
  parseFilter,
  type LevelFilter,
  type StatusFilter,
} from "./level-filter";

/** The whole pack, numbered once. Numbers come from pack order and never change with filters. */
const NUMBERED = numberLevels(BUILT_IN_LEVELS);

/** Status choices with their labels. */
const STATUSES: { value: StatusFilter; label: MessageKey }[] = [
  { value: "all", label: "levels.statusAll" },
  { value: "todo", label: "levels.statusTodo" },
  { value: "done", label: "levels.statusDone" },
];

/**
 * Browses the bundled levels one page at a time. A pack can hold thousands of
 * levels, so the list is filtered by difficulty and progress and paged. The
 * filter and page live in the URL, so
 * coming back from a level returns to the same page. Each card is a small
 * picture of its board; finished levels show a check and best move count
 * (a shape cue, not colour alone).
 *
 * @returns The level selection screen.
 */
export function LevelSelectPage() {
  const { t } = useI18n();
  const { progress } = useProgress();
  // Phones get a shorter page bar (see pageSlots); 40rem is Tailwind's sm breakpoint.
  const compactPager = useMediaQuery("(max-width: 639px)");
  const [params, setParams] = useSearchParams();
  const resultsRef = useRef<HTMLElement>(null);

  const filter = useMemo(() => parseFilter(params), [params]);
  // Levels open in order (see game/progression): everything up to the first uncleared level, plus anything
  // already cleared. Locked levels are not listed at all, so every count and page below covers open levels only.
  const completedIds = useMemo(() => new Set(Object.keys(progress)), [progress]);
  const available = useMemo(
    () => NUMBERED.filter(({ level }) => isLevelUnlocked(BUILT_IN_LEVELS, completedIds, level.id)),
    [completedIds],
  );
  const matching = useMemo(() => filterLevels(available, filter, progress), [available, filter, progress]);
  const counts = useMemo(() => countByBand(available, filter.status, progress), [available, filter.status, progress]);
  const page = paginate(matching, filter.page);
  const solved = BUILT_IN_LEVELS.filter((level) => progress[level.id]).length;
  const frontier = frontierIndex(BUILT_IN_LEVELS, completedIds);
  // Number of the level the player is up to (what a locked level asks them to clear first).
  const upToNumber = Math.min(frontier, BUILT_IN_LEVELS.length - 1) + 1;
  const hiddenCount = BUILT_IN_LEVELS.length - available.length;
  // Only the very next locked level is shown (grey, with a padlock) as a goal; everything after it stays hidden.
  const nextLocked = useMemo(
    () => NUMBERED.find(({ level }) => !isLevelUnlocked(BUILT_IN_LEVELS, completedIds, level.id)),
    [completedIds],
  );
  // It belongs at the end of the list, and only where the filters could have shown it: its own difficulty
  // (or all) and not under "Done", since it is not cleared.
  const showNextLocked =
    nextLocked !== undefined &&
    page.page === page.pageCount &&
    (filter.band === "all" || filter.band === nextLocked.level.difficulty) &&
    filter.status !== "done";
  const filtered = filter.band !== "all" || filter.status !== "all";

  // After a page change, bring the top of the results into view (not on first load).
  const lastPage = useRef(page.page);
  useEffect(() => {
    if (lastPage.current !== page.page) resultsRef.current?.scrollIntoView({ block: "start" });
    lastPage.current = page.page;
  }, [page.page]);

  /**
   * Applies a filter change to the URL. Replacing (not pushing) keeps the back
   * button for leaving the screen, not for undoing each filter click.
   *
   * @param change - Fields to change; the page resets to 1 unless one is given.
   */
  const update = (change: Partial<LevelFilter>) => {
    setParams(filterToParams({ ...filter, page: 1, ...change }), { replace: true });
  };

  return (
    <div className="flex flex-col gap-4 pt-1 sm:gap-6">
      <div className="flex flex-col gap-3 sm:gap-4">
        {/* Back key and title share a row on phones to save a whole line of height. */}
        <div className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-4">
          <PlateKey
            to="/"
            icon="back"
            label={t("levels.back")}
            size="icon"
            tone="night"
            className="w-fit shrink-0 rtl:[&_svg]:-scale-x-100"
          />
          <h1 className="font-display text-3xl font-black uppercase leading-none sm:text-4xl" style={{ fontStretch: "125%" }}>
            {t("levels.title")}
          </h1>
        </div>
        {/* The intro repeats what the screen already shows; phones skip it to keep the list close to the top. */}
        <p className="hidden text-muted sm:block">{t("levels.intro")}</p>
        {/* Levels open one after another; say how many are still to come while there are any. */}
        {hiddenCount > 0 ? <p className="text-sm font-semibold text-muted">{t("levels.lockedHint", { n: hiddenCount })}</p> : null}
        <LedMeter
          value={solved}
          max={BUILT_IN_LEVELS.length}
          label={t("levels.overall", { done: solved, total: BUILT_IN_LEVELS.length })}
        />
        <HintsPanel />
      </div>

      {/* Filters sit beside the list on wide screens and above it on phones. */}
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start lg:gap-8 sm:gap-6">
        {/* On phones the three filters are slim strips with no visible titles (screen readers still get them). */}
        <aside aria-label={t("levels.filter")} className="flex flex-col gap-2 sm:gap-4 lg:sticky lg:top-4">
          <Plate title={t("levels.status")} titleClassName="sr-only sm:not-sr-only" compact>
            <div role="group" aria-label={t("levels.status")} className="flex gap-2">
              {STATUSES.map(({ value, label }) => (
                <PlateKey
                  key={value}
                  size="sm"
                  pressed={filter.status === value}
                  onClick={() => update({ status: value })}
                  className="flex-1"
                >
                  {t(label)}
                </PlateKey>
              ))}
            </div>
          </Plate>

          <Plate title={t("levels.band")} titleClassName="sr-only sm:not-sr-only" compact>
            {/* One swipeable row on phones (instead of wrapping onto several lines); a column beside the list on desktop. */}
            <div
              role="group"
              aria-label={t("levels.band")}
              className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap lg:mx-0 lg:flex-col lg:overflow-visible lg:p-0"
            >
              {(["all", ...DIFFICULTY_ORDER] as const)
                // A difficulty appears once one of its levels is open (or while it is the selected filter).
                .filter((band) => band === "all" || counts[band] > 0 || filter.band === band)
                .map((band) => (
                <PlateKey
                  key={band}
                  size="sm"
                  pressed={filter.band === band}
                  // A band with nothing left under the current status stays visible but inert.
                  disabled={counts[band] === 0 && filter.band !== band}
                  onClick={() => update({ band })}
                  className="shrink-0 lg:w-full"
                >
                  {band === "all" ? t("levels.bandAll") : t(`difficulty.${band}` as const)} ({counts[band]})
                </PlateKey>
              ))}
            </div>
          </Plate>
        </aside>

        <section ref={resultsRef} aria-label={t("levels.results")} className="flex scroll-mt-4 flex-col gap-4">
          {/* Announces the range after every filter or page change. */}
          <p role="status" aria-live="polite" className="text-sm font-bold text-muted">
            {page.total === 0 ? t("levels.empty") : t("levels.showing", { from: page.from, to: page.to, n: page.total })}
          </p>

          {page.total === 0 ? (
            <div className="plate plate-night flex flex-col items-start gap-3 p-4">
              <p>{t("levels.empty")}</p>
              {filtered ? (
                <PlateKey tone="blue" onClick={() => setParams(new URLSearchParams(), { replace: true })}>
                  {t("levels.clear")}
                </PlateKey>
              ) : null}
            </div>
          ) : (
            // Three small cards per row on phones (24 per page divides evenly), so a page is about half as tall as with two.
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:gap-4 xl:grid-cols-6">
              {page.items.map(({ level, number }) => {
                const done = progress[level.id];
                const optimal = LEVEL_OPTIMALS[level.id];
                const stars = done && optimal !== undefined ? starsFor(done.bestMoves, optimal) : undefined;
                return (
                  <li key={level.id}>
                    <Link
                      to={`/play/${level.id}`}
                      aria-label={`${t("levels.open", { n: number, title: level.title })}${done ? `. ${t("levels.completed", { n: done.bestMoves })}${stars ? `. ${t("levels.stars", { n: stars })}` : ""}${done.gold ? t("levels.gold") : ""}` : ""}`}
                      className="plate plate-night flex h-full flex-col gap-1.5 p-1.5 transition-transform duration-100 active:translate-y-0.5 active:scale-[0.98] sm:gap-2 sm:p-2.5"
                    >
                      <BoardThumb level={level} className="w-full" />
                      <span className="well flex items-center justify-between px-1.5 py-1 sm:px-2">
                        <SegmentDisplay value={number} digits={Math.max(2, String(number).length)} tone={done?.gold ? "sun" : done ? "green" : "paper"} height={22} />
                        {done ? (
                          // A shape cue only: the card's accessible name already says solved and the stars.
                          // Levels with no known optimum (never the case for bundled ones) keep the check.
                          <span aria-hidden="true" className="text-transit">
                            {stars ? <StarRating stars={stars} size={13} gold={done?.gold} label="" /> : <Icon name="check" size={16} />}
                          </span>
                        ) : null}
                      </span>
                      {/* Band by name as well as colour, since a filtered list mixes nothing but a full list does. */}
                      <span className="mt-auto truncate px-0.5 text-[0.65rem] font-bold uppercase tracking-wide text-muted sm:text-xs sm:tracking-wider">
                        {t(`difficulty.${level.difficulty}` as const)}
                      </span>
                    </Link>
                  </li>
                );
              })}
              {showNextLocked && nextLocked ? (
                <li key={`locked-${nextLocked.level.id}`}>
                  {/* Not a link: it cannot be opened yet. Greyed with a padlock, and its name says what unlocks it. */}
                  <div
                    role="img"
                    aria-label={t("levels.lockedCard", { n: nextLocked.number, m: upToNumber })}
                    className="plate plate-night flex h-full flex-col gap-1.5 p-1.5 opacity-60 sm:gap-2 sm:p-2.5"
                  >
                    <BoardThumb level={nextLocked.level} className="w-full opacity-50 grayscale" />
                    <span className="well flex items-center justify-between px-1.5 py-1 sm:px-2">
                      <SegmentDisplay
                        value={nextLocked.number}
                        digits={Math.max(2, String(nextLocked.number).length)}
                        tone="paper"
                        height={22}
                      />
                      <span aria-hidden="true" className="text-muted">
                        <Icon name="lock" size={16} />
                      </span>
                    </span>
                    <span className="mt-auto truncate px-0.5 text-[0.65rem] font-bold uppercase tracking-wide text-muted sm:text-xs sm:tracking-wider">
                      {t(`difficulty.${nextLocked.level.difficulty}` as const)}
                    </span>
                  </div>
                </li>
              ) : null}
            </ul>
          )}

          {page.pageCount > 1 ? (
            <nav aria-label={t("levels.pagination")} className="flex flex-wrap items-center justify-center gap-1.5 pt-2 sm:gap-2">
              <PlateKey
                icon="back"
                label={t("levels.prev")}
                size="icon"
                tone="night"
                disabled={page.page <= 1}
                onClick={() => update({ page: page.page - 1 })}
                className="rtl:[&_svg]:-scale-x-100"
              />
              {pageSlots(page.page, page.pageCount, compactPager).map((slot, i) =>
                slot === "gap" ? (
                  <span key={`gap-${i}`} aria-hidden="true" className="px-1 font-bold text-muted">
                    …
                  </span>
                ) : (
                  <PlateKey
                    key={slot}
                    tone={slot === page.page ? "orange" : "paper"}
                    aria-current={slot === page.page ? "page" : undefined}
                    label={t("levels.pageN", { n: slot })}
                    className="min-w-12"
                    onClick={() => update({ page: slot })}
                  >
                    {String(slot)}
                  </PlateKey>
                ),
              )}
              <PlateKey
                icon="back"
                label={t("levels.next")}
                size="icon"
                tone="night"
                disabled={page.page >= page.pageCount}
                onClick={() => update({ page: page.page + 1 })}
                // The arrow icon points back; flip it for "next", and flip it again in RTL.
                className="[&_svg]:-scale-x-100 rtl:[&_svg]:scale-x-100"
              />
            </nav>
          ) : null}
          {page.pageCount > 1 ? (
            <p className="text-center text-sm text-muted">{t("levels.pageOf", { page: page.page, pages: page.pageCount })}</p>
          ) : null}
        </section>
      </div>
    </div>
  );
}
