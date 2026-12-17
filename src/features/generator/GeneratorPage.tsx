import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BoardThumb } from "../../components/common/BoardThumb";
import { CountStepper } from "../../components/common/CountStepper";
import { LedMeter } from "../../components/common/LedMeter";
import { ObstacleGlyph } from "../../components/common/ObstacleGlyph";
import { Plate } from "../../components/common/Plate";
import { PlateKey } from "../../components/common/PlateKey";
import { SegmentedControl } from "../../components/common/SegmentedControl";
import type { Difficulty } from "../../game/engine";
import {
  createGeneratorConfig,
  obstacleOverrides,
  startGeneration,
  type GeneratedLevel,
  type GenerationJob,
  type GenerationProgress,
  type GenerationStatus,
} from "../../game/generator";
import { useI18n } from "../../hooks/useI18n";
import { levelRepository } from "../../storage/level-repository";

/** Bands the generator can target ("challenge" is hand-curated, so it is not offered). */
const BANDS: Difficulty[] = ["starter", "easy", "medium", "hard", "expert"];
/** How many maps a run may ask for. */
const COUNTS = [1, 3, 5];
/** Most rocks and broken cars every generated board may get (0 = none, a plain board). */
const MAX_ROCKS = 3;
const MAX_WRECKS = 2;

/**
 * Creates a short random seed. Shown to the player so a run can be repeated.
 *
 * @returns A 6-character base-36 string.
 */
function randomSeed(): string {
  return Math.random().toString(36).slice(2, 8).padEnd(6, "0");
}

/** What the page is doing right now. */
type RunState =
  | { phase: "idle" }
  | { phase: "running"; progress?: GenerationProgress }
  | { phase: "finished"; status: GenerationStatus }
  | { phase: "failed" };

/**
 * Generator screen: pick a difficulty, how many and any rocks or broken cars, then build verified
 * puzzles in a Web Worker and save the ones you like to My Maps (or save and play in one tap). The seed
 * is tucked away: it only matters to someone who wants to repeat a result.
 *
 * @returns The generator screen.
 */
export function GeneratorPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [band, setBand] = useState<Difficulty>("starter");
  const [count, setCount] = useState(3);
  const [rocks, setRocks] = useState(0);
  const [wrecks, setWrecks] = useState(0);
  const [seed, setSeed] = useState(randomSeed);
  const [run, setRun] = useState<RunState>({ phase: "idle" });
  const [results, setResults] = useState<GeneratedLevel[]>([]);
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [saveFailed, setSaveFailed] = useState(false);
  const jobRef = useRef<GenerationJob | null>(null);

  // Leaving the page must stop the worker, otherwise it keeps burning CPU.
  useEffect(() => () => jobRef.current?.cancel(), []);

  /** Starts a run with the current settings. */
  const start = useCallback(() => {
    setResults([]);
    setSaved(new Set());
    setSaveFailed(false);
    setRun({ phase: "running" });
    let job: GenerationJob;
    try {
      // Blocks take cells, so with any of them the vehicle range is lowered to what the board can hold.
      const plain = createGeneratorConfig(band, { seed });
      const config = createGeneratorConfig(band, { seed, ...obstacleOverrides(plain, rocks, wrecks) });
      job = startGeneration(config, count, (progress) => {
        setRun({ phase: "running", progress });
        // Show each level the moment it is verified instead of waiting for the end.
        const found = progress.latest;
        if (found) setResults((previous) => [...previous, found]);
      });
    } catch {
      setRun({ phase: "failed" });
      return;
    }
    jobRef.current = job;
    job.result.then(
      (result) => {
        // The final result is the source of truth; progress snapshots only preview it.
        setResults(result.levels);
        setRun({ phase: "finished", status: result.status });
      },
      () => setRun({ phase: "failed" }),
    );
  }, [band, count, seed, rocks, wrecks]);

  /**
   * Saves one generated map to the local library.
   *
   * @param generated - Map to save.
   * @returns `true` when it was saved.
   */
  const save = async (generated: GeneratedLevel): Promise<boolean> => {
    try {
      await levelRepository.save({ ...generated.level, createdAt: new Date().toISOString() }, "created");
      setSaved((previous) => new Set(previous).add(generated.level.id));
      setSaveFailed(false);
      return true;
    } catch {
      setSaveFailed(true);
      return false;
    }
  };

  /**
   * Saves a map and opens it, so a puzzle goes from "found" to "playing" in one tap.
   *
   * @param generated - Map to save and play.
   */
  const saveAndPlay = async (generated: GeneratedLevel) => {
    if (saved.has(generated.level.id) || (await save(generated))) navigate(`/play/${generated.level.id}`);
  };

  const running = run.phase === "running";
  const found = results.length;

  /** Message describing how the last run ended. */
  const summary = (): string | null => {
    if (run.phase === "failed") return t("gen.failed");
    if (run.phase !== "finished") return null;
    const key = run.status === "complete" ? "gen.complete" : run.status === "cancelled" ? "gen.cancelled" : "gen.budget";
    return t(key, { n: found });
  };

  return (
    <div className="flex flex-col gap-5 pt-1">
      <PlateKey to="/my-maps" icon="back" size="icon" tone="night" label={t("gen.back")} className="w-fit rtl:[&_svg]:-scale-x-100" />
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl font-black uppercase leading-none" style={{ fontStretch: "125%" }}>
          {t("gen.title")}
        </h1>
        <p className="max-w-prose text-muted">{t("gen.intro")}</p>
      </div>

      {/* Wide screens keep the settings on one side and fill the other with results as they arrive. */}
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start lg:gap-8">
        <Plate className="pin-when-tall">
          <SegmentedControl<Difficulty>
            label={t("gen.difficulty")}
            options={BANDS.map((option) => ({ value: option, label: t(`difficulty.${option}` as const) }))}
            value={band}
            onChange={setBand}
            disabled={running}
          />
          <SegmentedControl<number>
            label={t("gen.count")}
            options={COUNTS.map((option) => ({ value: option, label: String(option) }))}
            value={count}
            onChange={setCount}
            disabled={running}
          />

          {/* Rocks and broken cars never move. 0 and 0 gives plain boards, exactly as before. */}
          <div className="flex flex-col gap-3">
            <p className="text-sm font-bold">{t("gen.blocks")}</p>
            <CountStepper
              label={t("gen.rocks")}
              picture={
                <svg viewBox="0 0 1 1" width={44} height={44} aria-hidden="true">
                  <ObstacleGlyph block={{ kind: "rock", row: 0, col: 0 }} />
                </svg>
              }
              value={rocks}
              min={0}
              max={MAX_ROCKS}
              onChange={setRocks}
              disabled={running}
            />
            <CountStepper
              label={t("gen.wrecks")}
              picture={
                <svg viewBox="0 0 2 1" width={54} height={27} aria-hidden="true">
                  <ObstacleGlyph block={{ kind: "wreck", row: 0, col: 0, length: 2, orientation: "horizontal" }} />
                </svg>
              }
              value={wrecks}
              min={0}
              max={MAX_WRECKS}
              onChange={setWrecks}
              disabled={running}
            />
            {rocks + wrecks > 0 ? <p className="text-xs text-muted">{t("gen.blocksHint")}</p> : null}
          </div>

          {/* The seed only matters to someone repeating a result, so it stays folded away. */}
          <details className="group well px-3 py-2">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-bold [&::-webkit-details-marker]:hidden">
              <span aria-hidden="true" className="inline-block text-xs transition-transform group-open:rotate-90 rtl:-scale-x-100">
                ▶
              </span>
              <span>{t("gen.seedSummary")}</span>
              <span dir="ltr" className="ms-auto truncate font-normal text-muted">
                {seed}
              </span>
            </summary>
            <div className="flex flex-col gap-2 pb-2 pt-1">
              <div className="flex gap-2">
                <label htmlFor="gen-seed" className="sr-only">
                  {t("gen.seed")}
                </label>
                <input
                  id="gen-seed"
                  value={seed}
                  maxLength={40}
                  disabled={running}
                  // The seed is code-like text; keep it left-to-right even in Hebrew.
                  dir="ltr"
                  onChange={(e) => setSeed(e.target.value)}
                  className="well min-h-12 min-w-0 flex-1 px-3 text-base font-normal"
                />
                <PlateKey onClick={() => setSeed(randomSeed())} disabled={running}>
                  {t("gen.newSeed")}
                </PlateKey>
              </div>
              <p className="text-xs text-muted">{t("gen.seedHint")}</p>
            </div>
          </details>

          {/* On a phone the key follows the thumb down the page instead of sitting below the fold. */}
          <div className="sticky bottom-3 z-10 flex flex-col gap-3 lg:static">
            {running ? (
              <PlateKey tone="orange" size="lg" className="w-full" onClick={() => jobRef.current?.cancel()}>
                {t("gen.stop")}
              </PlateKey>
            ) : (
              <PlateKey tone="green" size="lg" className="w-full" disabled={seed.trim() === ""} onClick={start}>
                {t("gen.start")}
              </PlateKey>
            )}
          </div>

          {running ? (
            <LedMeter
              value={found}
              max={count}
              label={t("gen.running", { done: found, total: count, attempts: run.progress?.attempts ?? 0 })}
            />
          ) : null}
          {/* A polite live region announces the outcome to screen readers (and shows it to everyone). */}
          <p role="status" aria-live="polite" className={running ? "sr-only" : "text-sm text-muted"}>
            {running ? t("gen.running", { done: found, total: count, attempts: run.progress?.attempts ?? 0 }) : summary()}
          </p>
          {saveFailed ? <p role="alert">{t("gen.saveFailed")}</p> : null}
        </Plate>

        <section aria-label={t("gen.results")} className="flex flex-col gap-4">
          {found > 0 ? (
            <ul className="flex flex-col gap-4">
              {results.map((generated) => {
                const { level, solution } = generated;
                const isSaved = saved.has(level.id);
                const rockCount = level.obstacles?.filter((b) => b.kind === "rock").length ?? 0;
                const wreckCount = level.obstacles?.filter((b) => b.kind === "wreck").length ?? 0;
                return (
                  <li key={level.id} className="plate plate-night flex flex-col gap-3 p-3 sm:flex-row sm:gap-4 sm:p-4">
                    <BoardThumb level={level} className="mx-auto w-full max-w-[16rem] sm:mx-0 sm:w-48 sm:max-w-none" />
                    <div className="flex flex-1 flex-col gap-3">
                      <h2 className="font-display text-xl font-black leading-tight">{level.title}</h2>
                      {/* The facts as small chips: easier to scan than one long line. */}
                      <ul className="flex list-none flex-wrap gap-1.5 text-xs font-bold">
                        <li className="well px-2.5 py-1">{t(`difficulty.${level.difficulty}` as const)}</li>
                        <li className="well px-2.5 py-1">{t("gen.moves", { n: solution.length })}</li>
                        {rockCount > 0 ? <li className="well px-2.5 py-1">{t("gen.rocksCount", { n: rockCount })}</li> : null}
                        {wreckCount > 0 ? <li className="well px-2.5 py-1">{t("gen.wrecksCount", { n: wreckCount })}</li> : null}
                        <li className="well px-2.5 py-1 text-transit">{t("gen.verified")}</li>
                      </ul>
                      <div className="mt-auto flex flex-wrap gap-2">
                        <PlateKey tone="green" icon="go" onClick={() => void saveAndPlay(generated)}>
                          {t("gen.saveAndPlay")}
                        </PlateKey>
                        <PlateKey tone="blue" disabled={isSaved} onClick={() => void save(generated)}>
                          {isSaved ? t("gen.saved") : t("gen.save")}
                        </PlateKey>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            // Before the first run the space is not left empty: it says what will appear here.
            <div className="plate plate-night hatched hidden flex-col items-center gap-3 p-8 text-center lg:flex">
              <svg viewBox="0 0 2 1" width={96} height={48} aria-hidden="true">
                <ObstacleGlyph block={{ kind: "wreck", row: 0, col: 0, length: 2, orientation: "horizontal" }} />
              </svg>
              <p className="max-w-xs text-sm text-muted">{t("gen.empty")}</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
