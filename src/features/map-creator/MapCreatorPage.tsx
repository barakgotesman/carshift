import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Plate } from "../../components/common/Plate";
import { PlateKey } from "../../components/common/PlateKey";
import { TabList, TabPanel, type TabItem } from "../../components/common/Tabs";
import { DIFFICULTY_ORDER } from "../../data/level-packs";
import { validateLevel, type Difficulty, type ExitSide, type LevelDefinition, type Orientation } from "../../game/engine";
import { verifyLevel, type VerificationResult } from "../../game/solver";
import { useI18n } from "../../hooks/useI18n";
import { toStorageError } from "../../storage/errors";
import { levelRepository } from "../../storage/level-repository";
import { ShareActions } from "../sharing/ShareActions";
import { EditorBoard } from "./EditorBoard";
import {
  EXIT_SIDES,
  createEditorState,
  draftFromLevel,
  draftToLevel,
  editorReducer,
  type EditorDraft,
} from "./editor-state";

/** Solver budget for checking an authored map: generous, but never freezes the page. */
const CHECK_BUDGET = { maxVisitedStates: 400_000, timeLimitMs: 5_000 } as const;

/**
 * Generates a local id for a new map.
 *
 * @returns An id such as `custom-1f3a9c2e`.
 */
function newLevelId(): string {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(16).slice(2, 10);
  return `custom-${random}`;
}

/**
 * Route component for `/create` and `/create/:levelId`. Loads the map being
 * edited (if any) and mounts the editor session once it is ready.
 *
 * @returns The Map Creator screen.
 */
export function MapCreatorPage() {
  const { levelId } = useParams();
  const { t } = useI18n();
  const [loaded, setLoaded] = useState<{ id: string; level?: LevelDefinition } | "loading" | "missing">(
    levelId ? "loading" : { id: "" },
  );
  useEffect(() => {
    if (!levelId) return;
    let cancelled = false;
    levelRepository
      .getById(levelId)
      .then((level) => {
        if (!cancelled) setLoaded(level ? { id: levelId, level } : "missing");
      })
      .catch(() => {
        if (!cancelled) setLoaded("missing");
      });
    return () => {
      cancelled = true;
    };
  }, [levelId]);

  if (loaded === "loading") return <p className="py-10">…</p>;
  if (loaded === "missing") {
    return (
      <div className="flex flex-col items-start gap-4 py-10">
        <p>{t("edit.loadFailed")}</p>
        <PlateKey to="/my-maps" tone="night">
          {t("game.myMaps")}
        </PlateKey>
      </div>
    );
  }
  // Keyed so switching maps always starts a clean editor.
  return <CreatorSession key={levelId ?? "new"} existing={loaded.level} />;
}

/**
 * The editor for one map: owns the draft history, live validation, the
 * solver check and saving. All geometry rules live in `editor-state` and the
 * engine; this component only wires them to the screen.
 *
 * @param props - The saved level being edited, or `undefined` for a new map.
 * @returns The editor screen.
 */
function CreatorSession({ existing }: { existing?: LevelDefinition }) {
  const { t } = useI18n();
  const [state, dispatch] = useReducer(
    editorReducer,
    existing,
    (level) => createEditorState(level ? draftFromLevel(level) : undefined),
  );
  const draft = state.present;
  // Id and creation time are fixed for the session so saving twice updates one map.
  const [levelId] = useState(() => existing?.id ?? newLevelId());
  const [createdAt] = useState(() => existing?.createdAt ?? new Date().toISOString());
  const [orientation, setOrientation] = useState<Orientation>("horizontal");
  const [notice, setNotice] = useState("");
  const [checking, setChecking] = useState(false);
  const [saved, setSaved] = useState<boolean>(existing !== undefined);
  // The four tool panels share one slot, so the page is a board plus one panel instead of a long scroll.
  const [tab, setTab] = useState("vehicles");
  const [verification, setVerification] = useState<{ key: string; result: VerificationResult } | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const candidate = useMemo(() => draftToLevel(draft, levelId, createdAt), [draft, levelId, createdAt]);
  // Identifies the exact arrangement a verification belongs to.
  const draftKey = useMemo(() => JSON.stringify(candidate.board) + JSON.stringify(candidate.vehicles), [candidate]);
  const problems = useMemo(() => {
    const result = validateLevel(candidate);
    return result.valid ? [] : result.errors;
  }, [candidate]);
  const fresh = verification && verification.key === draftKey ? verification.result : null;
  const suggested = fresh?.analysis?.suggestedDifficulty;
  const selected = draft.vehicles.find((v) => v.id === state.selectedId);

  // Stop any running search when leaving the screen.
  useEffect(() => () => abortRef.current?.abort(), []);

  /**
   * Updates the transient message announced under the board.
   *
   * @param text - Message to show.
   */
  const say = useCallback((text: string) => setNotice(text), []);

  /** Runs the solver on the current layout and stores the verdict. */
  const check = useCallback(async (): Promise<VerificationResult | null> => {
    if (problems.length > 0) {
      say(t("edit.fixFirst"));
      return null;
    }
    abortRef.current?.abort();
    const abort = new AbortController();
    abortRef.current = abort;
    setChecking(true);
    const key = draftKey;
    // The same verifier used for imports: validate, solve, then replay through the engine.
    const result = await verifyLevel(candidate, { ...CHECK_BUDGET, signal: abort.signal });
    if (abort.signal.aborted) return null;
    setChecking(false);
    setVerification({ key, result });
    return result;
  }, [problems.length, say, t, candidate, draftKey]);

  /** Verifies (if needed) and stores the map locally. Only verified maps are saved. */
  const save = async () => {
    const result = fresh ?? (await check());
    if (!result || result.status !== "verified") return;
    try {
      await levelRepository.save({ ...candidate, difficulty: draft.difficulty }, "created");
      setSaved(true);
      say(t("edit.saved"));
    } catch (error) {
      say(`${t("edit.saveFailed")} (${toStorageError(error).kind})`);
    }
  };

  /**
   * Edits title, description, difficulty or tags.
   *
   * @param meta - Fields to change.
   */
  const setMeta = (meta: Partial<Pick<EditorDraft, "title" | "description" | "difficulty" | "tags">>) => {
    dispatch({ type: "setMeta", meta });
    setSaved(false);
  };

  const verdict = (): string => {
    if (checking) return t("edit.checking");
    if (!fresh) return t("edit.stale");
    switch (fresh.status) {
      case "verified":
        return t("edit.verified", { n: fresh.solver?.minimumMoves ?? 0 });
      case "unsolvable":
        return t("edit.unsolvable");
      case "not-verified":
        return t("edit.notVerified");
      case "replay-failed":
        return t("edit.replayFailed");
      default:
        return t("edit.fixFirst");
    }
  };
  const metrics = fresh?.analysis?.metrics;
  // The Check tab carries the problem count and a check mark once verified, so the result is
  // visible from any tab.
  const tabs: TabItem[] = [
    { id: "vehicles", label: t("edit.tab.vehicles") },
    { id: "exit", label: t("edit.exit") },
    { id: "details", label: t("edit.details") },
    {
      id: "check",
      label: problems.length > 0 ? `${t("edit.tab.check")} (${problems.length})` : t("edit.tab.check"),
      ...(fresh?.status === "verified" ? { icon: "check" as const } : {}),
    },
  ];

  /**
   * Adds a vehicle, or reports that the board is full.
   *
   * @param kind - Car or truck.
   */
  const add = (kind: "car" | "truck") => {
    const action = { type: "add", kind, orientation } as const;
    // The reducer returns the same object when nothing fits, which is how we detect a full board.
    if (editorReducer(state, action) === state) {
      say(t("edit.noRoom"));
      return;
    }
    dispatch(action);
    setSaved(false);
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 pt-1 lg:max-w-6xl">
      <div className="flex items-center gap-3">
        <PlateKey to="/my-maps" icon="back" size="icon" tone="night" label={t("game.myMaps")} className="rtl:[&_svg]:-scale-x-100" />
        <h1 className="font-display text-3xl font-black uppercase leading-none" style={{ fontStretch: "125%" }}>
          {t("edit.title")}
        </h1>
      </div>

      {/* Wide screens pin the board and its history keys on the left; the tool panels scroll on the right. */}
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-start lg:gap-8">
      {/* The board is a square, so capping its width caps its height. 11rem covers the status line, the
          history keys, the gaps and the pinned offset, so the whole column fits the viewport and nothing
          is cut off while the panels scroll. The 15rem floor keeps the board usable on very short screens. */}
      <div className="flex flex-col gap-4 lg:sticky lg:top-4 lg:mx-auto lg:w-full lg:max-w-[max(15rem,calc(100dvh-11rem))]">
      <EditorBoard
        draft={draft}
        selectedId={state.selectedId}
        ariaLabel={t("edit.boardLabel")}
        onSelect={(id) => {
          dispatch({ type: "select", id });
          const v = draft.vehicles.find((x) => x.id === id);
          say(v ? t("edit.selected", { name: v.id }) : "");
        }}
        onPlace={(id, row, col) => {
          dispatch({ type: "place", id, row, col });
          setSaved(false);
        }}
        onRotate={(id) => {
          dispatch({ type: "rotate", id });
          setSaved(false);
        }}
        onDelete={(id) => {
          dispatch({ type: "delete", id });
          setSaved(false);
        }}
        onInvalid={() => say(t("edit.invalidMove"))}
      />

      <p aria-live="polite" className="well flex min-h-11 items-center px-3.5 py-1.5 text-sm font-medium">
        {notice || t("edit.noSelection")}
      </p>

      {/* History and board-wide actions. */}
      <div className="flex gap-2">
        <PlateKey size="tile" icon="undo" disabled={state.past.length === 0} onClick={() => dispatch({ type: "undo" })}>
          <span className="deck-label">{t("game.undo")}</span>
        </PlateKey>
        <PlateKey size="tile" icon="redo" disabled={state.future.length === 0} onClick={() => dispatch({ type: "redo" })}>
          <span className="deck-label">{t("game.redo")}</span>
        </PlateKey>
        <PlateKey size="tile" icon="restart" onClick={() => dispatch({ type: "clear" })}>
          <span className="deck-label">{t("edit.clear")}</span>
        </PlateKey>
      </div>

      </div>

      <div className="flex flex-col gap-4">
      <TabList tabs={tabs} active={tab} onChange={setTab} label={t("edit.panels")} />
      <TabPanel id="vehicles" active={tab === "vehicles"}>
      <Plate>
        <div className="flex gap-2" role="group" aria-label={t("edit.add")}>
          {(["horizontal", "vertical"] as const).map((o) => (
            <PlateKey key={o} pressed={orientation === o} onClick={() => setOrientation(o)} className="flex-1">
              {t(o === "horizontal" ? "edit.horizontal" : "edit.vertical")}
            </PlateKey>
          ))}
        </div>
        <div className="flex gap-2">
          <PlateKey tone="blue" className="flex-1" onClick={() => add("car")}>
            {t("edit.addCar")}
          </PlateKey>
          <PlateKey tone="blue" className="flex-1" onClick={() => add("truck")}>
            {t("edit.addTruck")}
          </PlateKey>
        </div>
        {selected ? (
          <div className="flex flex-wrap gap-2">
            <PlateKey onClick={() => dispatch({ type: "rotate", id: selected.id })}>{t("edit.rotate")}</PlateKey>
            {selected.kind === "escape" ? null : (
              <>
                <PlateKey tone="orange" onClick={() => dispatch({ type: "setEscape", id: selected.id })}>
                  {t("edit.makeEscape")}
                </PlateKey>
                <PlateKey tone="night" onClick={() => dispatch({ type: "delete", id: selected.id })}>
                  {t("edit.delete")}
                </PlateKey>
              </>
            )}
          </div>
        ) : null}
        {/* A list gives screen-reader and keyboard users a direct way to pick any vehicle. */}
        <ul aria-label={t("edit.vehicles")} className="flex flex-wrap gap-2">
          {draft.vehicles.map((v) => (
            <li key={v.id}>
              <button
                type="button"
                aria-pressed={v.id === state.selectedId}
                aria-label={t("edit.vehicleItem", { name: v.id, row: v.row + 1, col: v.col + 1 })}
                onClick={() => dispatch({ type: "select", id: v.id })}
                className={`well min-h-11 px-3 text-sm font-bold ${v.id === state.selectedId ? "ring-2 ring-sun" : ""}`}
              >
                {v.id}
                {v.kind === "escape" ? " ★" : ""}
              </button>
            </li>
          ))}
        </ul>
      </Plate>
      </TabPanel>

      <TabPanel id="exit" active={tab === "exit"}>
      <Plate>
        <div className="flex flex-wrap gap-2" role="group" aria-label={t("edit.exitSide")}>
          {EXIT_SIDES.map((side: ExitSide) => (
            <PlateKey
              key={side}
              pressed={draft.exit.side === side}
              onClick={() => dispatch({ type: "setExit", exit: { side, index: Math.min(draft.exit.index, 5) } })}
            >
              {t(`edit.side.${side}` as const)}
            </PlateKey>
          ))}
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label={t("edit.exitPosition")}>
          {Array.from({ length: draft.exit.side === "left" || draft.exit.side === "right" ? draft.rows : draft.cols }, (_, i) => (
            <PlateKey
              key={i}
              pressed={draft.exit.index === i}
              label={t("edit.position", { n: i + 1 })}
              onClick={() => dispatch({ type: "setExit", exit: { ...draft.exit, index: i } })}
            >
              {i + 1}
            </PlateKey>
          ))}
        </div>
      </Plate>
      </TabPanel>

      <TabPanel id="details" active={tab === "details"}>
      <Plate>
        <label className="flex flex-col gap-1 text-sm font-bold">
          {t("edit.name")}
          <input
            value={draft.title}
            maxLength={80}
            onChange={(e) => setMeta({ title: e.target.value })}
            className="well min-h-11 px-3 text-base font-normal"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-bold">
          {t("edit.description")}
          <textarea
            value={draft.description}
            maxLength={500}
            rows={2}
            onChange={(e) => setMeta({ description: e.target.value })}
            className="well px-3 py-2 text-base font-normal"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-bold">
          {t("edit.tags")}
          <input
            defaultValue={draft.tags.join(", ")}
            onChange={(e) =>
              setMeta({
                tags: e.target.value
                  .split(",")
                  .map((tag) => tag.trim().slice(0, 30))
                  .filter(Boolean)
                  .slice(0, 10),
              })
            }
            className="well min-h-11 px-3 text-base font-normal"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-bold">
          {t("edit.difficulty")}
          <select
            value={draft.difficulty}
            onChange={(e) => setMeta({ difficulty: e.target.value as Difficulty })}
            className="well min-h-11 px-3 text-base font-normal"
          >
            {DIFFICULTY_ORDER.map((band) => (
              <option key={band} value={band}>
                {t(`difficulty.${band}` as const)}
              </option>
            ))}
          </select>
        </label>
        {suggested && suggested !== draft.difficulty ? (
          <PlateKey tone="sun" onClick={() => setMeta({ difficulty: suggested })}>
            {t("edit.suggested", { band: t(`difficulty.${suggested}` as const) })} · {t("edit.useSuggested")}
          </PlateKey>
        ) : null}
      </Plate>
      </TabPanel>

      <TabPanel id="check" active={tab === "check"}>
      <Plate>
        {problems.length > 0 ? (
          <div role="alert" className="flex flex-col gap-1">
            <p className="text-sm font-bold uppercase tracking-wider text-sun">{t("edit.problems")}</p>
            <ul className="list-disc ps-5 text-sm">
              {problems.map((p, i) => (
                <li key={i}>{p.message}</li>
              ))}
            </ul>
          </div>
        ) : null}
        <p aria-live="polite" className="well px-3.5 py-2 font-semibold">
          {verdict()}
        </p>
        {metrics ? (
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted">{t("edit.metric.vehicles")}</dt>
            <dd className="text-end font-bold tabular-nums">{metrics.vehicleCount}</dd>
            <dt className="text-muted">{t("edit.metric.blockers")}</dt>
            <dd className="text-end font-bold tabular-nums">{metrics.directBlockers}</dd>
            <dt className="text-muted">{t("edit.metric.depth")}</dt>
            <dd className="text-end font-bold tabular-nums">{metrics.dependencyDepth}</dd>
            <dt className="text-muted">{t("edit.metric.temp")}</dt>
            <dd className="text-end font-bold tabular-nums">{metrics.temporaryMoves}</dd>
            <dt className="text-muted">{t("edit.metric.states")}</dt>
            <dd className="text-end font-bold tabular-nums">{metrics.visitedStates}</dd>
            <dt className="text-muted">{t("edit.metric.score")}</dt>
            <dd className="text-end font-bold tabular-nums">{fresh?.analysis?.score.toFixed(1)}</dd>
          </dl>
        ) : null}
        {fresh?.solver?.solution ? (
          <details>
            <summary className="min-h-11 cursor-pointer font-bold">{t("edit.solution")}</summary>
            <ol className="ps-5 text-sm">
              {fresh.solver.solution.map((m, i) => (
                <li key={i}>{t("edit.step", { n: i + 1, name: m.vehicleId, row: m.toRow + 1, col: m.toCol + 1 })}</li>
              ))}
            </ol>
          </details>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <PlateKey tone="blue" disabled={checking} onClick={() => void check()}>
            {t("edit.check")}
          </PlateKey>
          <PlateKey tone="orange" disabled={checking || problems.length > 0} onClick={() => void save()}>
            {t("edit.save")}
          </PlateKey>
          {saved ? (
            <>
              <PlateKey to={`/play/${levelId}`} icon="play" tone="green">
                {t("edit.playTest")}
              </PlateKey>
              {/* Only the saved, solver-verified version is shared, never unsaved edits. */}
              <ShareActions level={{ ...candidate, difficulty: draft.difficulty }} />
            </>
          ) : null}
        </div>
        <p className="text-sm text-muted">{t("edit.saveNeedsCheck")}</p>
      </Plate>
      </TabPanel>

      </div>
      </div>

      <Link to="/my-maps" className="self-start font-semibold underline underline-offset-4">
        {t("game.myMaps")}
      </Link>
    </div>
  );
}
