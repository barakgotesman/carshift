import { useCallback, useEffect, useRef, useState } from "react";
import { BoardThumb } from "../../components/common/BoardThumb";
import { PlateKey } from "../../components/common/PlateKey";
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
/** How many rocks and broken cars every generated board may get (0 = none, a plain board). */
const ROCK_COUNTS = [0, 1, 2, 3];
const WRECK_COUNTS = [0, 1, 2];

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
 * Generator screen: pick a difficulty, count and seed, then build verified
 * puzzles in a Web Worker and save the ones you like to My Maps.
 *
 * @returns The generator screen.
 */
export function GeneratorPage() {
  const { t } = useI18n();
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
   */
  const save = async (generated: GeneratedLevel) => {
    try {
      await levelRepository.save(
        { ...generated.level, createdAt: new Date().toISOString() },
        "created",
      );
      setSaved((previous) => new Set(previous).add(generated.level.id));
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
  };

  const running = run.phase === "running";
  const found = results.length;

  /** Message describing how the last run ended. */
  const summary = (): string | null => {
    if (run.phase === "failed") return t("gen.failed");
    if (run.phase !== "finished") return null;
    const key =
      run.status === "complete" ? "gen.complete" : run.status === "cancelled" ? "gen.cancelled" : "gen.budget";
    return t(key, { n: found });
  };

  return (
    <div className="flex flex-col gap-5 pt-1">
      <PlateKey to="/my-maps" icon="back" size="icon" tone="night" label={t("gen.back")} className="w-fit rtl:[&_svg]:-scale-x-100" />
      <h1 className="font-display text-4xl font-black uppercase leading-none" style={{ fontStretch: "125%" }}>
        {t("gen.title")}
      </h1>
      <p className="text-muted">{t("gen.intro")}</p>

      {/* Wide screens keep the controls on the left and fill the right with results as they arrive. */}
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:items-start lg:gap-10">
      <div className="pin-when-tall flex flex-col gap-5">
      <fieldset className="flex flex-col gap-2" disabled={running}>
        <legend className="mb-1 text-sm font-bold">{t("gen.difficulty")}</legend>
        <div className="flex flex-wrap gap-2">
          {BANDS.map((option) => (
            <PlateKey key={option} pressed={band === option} onClick={() => setBand(option)}>
              {t(`difficulty.${option}` as const)}
            </PlateKey>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2" disabled={running}>
        <legend className="mb-1 text-sm font-bold">{t("gen.count")}</legend>
        <div className="flex flex-wrap gap-2">
          {COUNTS.map((option) => (
            <PlateKey key={option} pressed={count === option} onClick={() => setCount(option)}>
              {String(option)}
            </PlateKey>
          ))}
        </div>
      </fieldset>

      {/* Rocks and broken cars never move. 0 and 0 gives plain boards, exactly as before. */}
      <fieldset className="flex flex-col gap-2" disabled={running}>
        <legend className="mb-1 text-sm font-bold">{t("gen.rocks")}</legend>
        <div className="flex flex-wrap gap-2">
          {ROCK_COUNTS.map((option) => (
            <PlateKey key={option} pressed={rocks === option} onClick={() => setRocks(option)}>
              {String(option)}
            </PlateKey>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2" disabled={running}>
        <legend className="mb-1 text-sm font-bold">{t("gen.wrecks")}</legend>
        <div className="flex flex-wrap gap-2">
          {WRECK_COUNTS.map((option) => (
            <PlateKey key={option} pressed={wrecks === option} onClick={() => setWrecks(option)}>
              {String(option)}
            </PlateKey>
          ))}
        </div>
        <p className="text-sm text-muted">{t("gen.blocksHint")}</p>
      </fieldset>

      <div className="flex flex-col gap-1">
        <label htmlFor="gen-seed" className="text-sm font-bold">
          {t("gen.seed")}
        </label>
        <div className="flex gap-2">
          <input
            id="gen-seed"
            value={seed}
            maxLength={40}
            disabled={running}
            // The seed is code-like text; keep it left-to-right even in Hebrew.
            dir="ltr"
            onChange={(e) => setSeed(e.target.value)}
            className="well min-h-12 flex-1 px-3 text-base font-normal"
          />
          <PlateKey onClick={() => setSeed(randomSeed())} disabled={running}>
            {t("gen.newSeed")}
          </PlateKey>
        </div>
        <p className="text-sm text-muted">{t("gen.seedHint")}</p>
      </div>

      {running ? (
        <PlateKey tone="orange" size="lg" className="w-full" onClick={() => jobRef.current?.cancel()}>
          {t("gen.stop")}
        </PlateKey>
      ) : (
        <PlateKey tone="green" size="lg" className="w-full" disabled={seed.trim() === ""} onClick={start}>
          {t("gen.start")}
        </PlateKey>
      )}

      {/* A polite live region announces progress and the outcome to screen readers. */}
      <p role="status" aria-live="polite" className="text-sm text-muted">
        {running
          ? t("gen.running", {
              done: found,
              total: count,
              attempts: run.progress?.attempts ?? 0,
            })
          : summary()}
      </p>
      {saveFailed ? <p role="alert">{t("gen.saveFailed")}</p> : null}
      </div>

      {found > 0 ? (
        <section aria-label={t("gen.results")} className="flex flex-col gap-4">
          <ul className="flex flex-col gap-4">
            {results.map((generated) => {
              const { level, solution } = generated;
              const isSaved = saved.has(level.id);
              return (
                <li key={level.id} className="plate plate-night flex flex-col gap-3 p-3 sm:flex-row">
                  <BoardThumb level={level} className="w-full sm:w-40" />
                  <div className="flex flex-1 flex-col gap-2">
                    <h2 className="font-display text-xl font-black">{level.title}</h2>
                    <p className="text-sm text-muted">
                      {t(`difficulty.${level.difficulty}` as const)} · {t("gen.moves", { n: solution.length })} ·{" "}
                      {t("gen.verified")}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <PlateKey tone="blue" disabled={isSaved} onClick={() => void save(generated)}>
                        {isSaved ? t("gen.saved") : t("gen.save")}
                      </PlateKey>
                      {isSaved ? (
                        <PlateKey to={`/play/${level.id}`} tone="green" icon="play">
                          {t("maps.play")}
                        </PlateKey>
                      ) : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
      </div>
    </div>
  );
}
