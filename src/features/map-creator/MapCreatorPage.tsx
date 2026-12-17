import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Plate } from "../../components/common/Plate";
import { PlateKey } from "../../components/common/PlateKey";
import { TabList, TabPanel, type TabItem } from "../../components/common/Tabs";
import { DIFFICULTY_ORDER } from "../../data/level-packs";
import { validateLevel, type Difficulty, type LevelDefinition, type Orientation } from "../../game/engine";
import { verifyLevel, type VerificationResult } from "../../game/solver";
import { useI18n } from "../../hooks/useI18n";
import { toStorageError } from "../../storage/errors";
import { levelRepository } from "../../storage/level-repository";
import { ShareActions } from "../sharing/ShareActions";
import { EditorBoard } from "./EditorBoard";
import { ItemStrip, OrientationToggle, PaletteTile } from "./ItemPalette";
import { SelectionBar } from "./SelectionBar";
import { describeProblem } from "./problem-text";
import {
  blockId,
  blockIndex,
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
  // Rocks and broken cars are part of the puzzle, so a change to them makes an old verdict stale too.
  const draftKey = useMemo(
    () => JSON.stringify(candidate.board) + JSON.stringify(candidate.vehicles) + JSON.stringify(candidate.obstacles ?? []),
    [candidate],
  );
  const problems = useMemo(() => {
    const result = validateLevel(candidate);
    return result.valid ? [] : result.errors;
  }, [candidate]);
  const fresh = verification && verification.key === draftKey ? verification.result : null;
  // The measured difficulty of the arrangement that was last checked (the author never picks it).
  const measured = fresh?.analysis?.suggestedDifficulty;
  // The difficulty stored with the map: set when it is saved, from the solver's measurement.
  const [difficulty, setDifficulty] = useState<Difficulty>(existing?.difficulty ?? "easy");
  const selected = draft.vehicles.find((v) => v.id === state.selectedId);
  // A rock or a broken car can be selected too (by a position-based id, see editor-state).
  const selectedBlockAt = blockIndex(state.selectedId);
  const selectedBlock = selectedBlockAt === undefined ? undefined : draft.obstacles?.[selectedBlockAt];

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
      // The app decides the difficulty from what it measured; the author does not pick it.
      const decided = result.analysis?.suggestedDifficulty ?? difficulty;
      await levelRepository.save({ ...candidate, difficulty: decided }, "created");
      setDifficulty(decided);
      setSaved(true);
      say(t("edit.saved"));
    } catch (error) {
      say(`${t("edit.saveFailed")} (${toStorageError(error).kind})`);
    }
  };

  /**
   * Edits title, description or tags (difficulty is measured, never typed in).
   *
   * @param meta - Fields to change.
   */
  const setMeta = (meta: Partial<Pick<EditorDraft, "title" | "description" | "tags">>) => {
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
   * Gives a vehicle a name a person can read, in the current language. The editor numbers the
   * vehicles it creates `car-1`, `truck-2` and so on, and the escape vehicle is `escape`; those are
   * internal ids, so they are shown as "Car 1", "Truck 2" and "Escape car" (or the Hebrew
   * equivalents). Any other id (from an imported map) is shown as it is.
   *
   * @param vehicle - Vehicle to name.
   * @returns A localised display name.
   */
  const vehicleName = (vehicle: { id: string; kind: string }): string => {
    if (vehicle.kind === "escape") return t("edit.escapeName");
    const made = /^(car|truck)-(\d+)$/.exec(vehicle.id);
    if (made) return `${t(made[1] === "truck" ? "edit.addTruck" : "edit.addCar")} ${made[2]}`;
    return vehicle.id;
  };

  /**
   * Names an exit side for use inside a sentence ("right", not "Right").
   *
   * @param side - Exit side.
   * @returns The localised, lower-case side name.
   */
  const sideWord = (side: EditorDraft["exit"]["side"]): string => t(`edit.side.${side}` as const).toLowerCase();

  /**
   * Names a rock or broken car for people, numbering each kind ("Rock 2", "Broken car 1").
   *
   * @param index - Position in the `obstacles` list.
   * @returns A localised display name.
   */
  const blockName = (index: number): string => {
    const list = draft.obstacles ?? [];
    const kind = list[index]?.kind ?? "rock";
    const number = list.slice(0, index + 1).filter((block) => block.kind === kind).length;
    return `${t(kind === "rock" ? "edit.rock" : "edit.wreck")} ${number}`;
  };

  /**
   * Moves the exit gate (dragged on the board or stepped with the arrow keys) and lines the
   * escape car up with it when there is room. Both happen as one undo step, and the change is
   * announced so the car never moves without the player being told.
   *
   * @param exit - New exit side and index.
   */
  const moveExit = (exit: EditorDraft["exit"]) => {
    const action = { type: "setExit", exit, alignEscape: true } as const;
    const next = editorReducer(state, action);
    if (next === state) return;
    dispatch(action);
    setSaved(false);
    const before = draft.vehicles.find((v) => v.kind === "escape");
    const after = next.present.vehicles.find((v) => v.kind === "escape");
    const aligned =
      before && after && (before.row !== after.row || before.col !== after.col || before.orientation !== after.orientation);
    const moved = t("edit.exitMoved", { side: sideWord(exit.side), n: exit.index + 1 });
    say(aligned ? `${moved} ${t("edit.exitAligned")}` : moved);
  };

  /**
   * Adds a rock or a broken car, or reports that there is no room for it.
   *
   * @param kind - Rock or broken car.
   */
  const addBlock = (kind: "rock" | "wreck") => {
    const action = { type: "addBlock", kind, orientation } as const;
    if (editorReducer(state, action) === state) {
      say(t("edit.noRoom"));
      return;
    }
    dispatch(action);
    setSaved(false);
  };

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
          const at = blockIndex(id);
          say(v ? t("edit.selected", { name: vehicleName(v) }) : at !== undefined ? t("edit.selected", { name: blockName(at) }) : "");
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
        selectionBar={
          // Only on the Vehicles panel: while the exit is edited the vehicles are locked.
          selectedBlock && selectedBlockAt !== undefined && tab === "vehicles" ? (
            <SelectionBar
              name={blockName(selectedBlockAt)}
              isEscape={false}
              isBlock
              canRotate={selectedBlock.kind === "wreck"}
              onRotate={() => {
                const action = { type: "rotate", id: blockId(selectedBlockAt) } as const;
                // A broken car turns around its top-left cell, so the new footprint can be blocked.
                if (editorReducer(state, action) === state) {
                  say(t("edit.cannotRotate"));
                  return;
                }
                dispatch(action);
                setSaved(false);
              }}
              onMakeEscape={() => undefined}
              onDelete={() => {
                dispatch({ type: "delete", id: blockId(selectedBlockAt) });
                setSaved(false);
                say(t("edit.deleted", { name: blockName(selectedBlockAt) }));
              }}
              onDone={() => dispatch({ type: "select", id: null })}
            />
          ) : selected && tab === "vehicles" ? (
            <SelectionBar
              name={vehicleName(selected)}
              isEscape={selected.kind === "escape"}
              onRotate={() => {
                const action = { type: "rotate", id: selected.id } as const;
                // Rotating pivots around the vehicle's top-left cell, so it can be blocked.
                if (editorReducer(state, action) === state) {
                  say(t("edit.cannotRotate"));
                  return;
                }
                dispatch(action);
                setSaved(false);
              }}
              onMakeEscape={() => {
                dispatch({ type: "setEscape", id: selected.id });
                setSaved(false);
                say(t("edit.nowEscape", { name: vehicleName(selected) }));
              }}
              onDelete={() => {
                dispatch({ type: "delete", id: selected.id });
                setSaved(false);
                say(t("edit.deleted", { name: vehicleName(selected) }));
              }}
              onDone={() => dispatch({ type: "select", id: null })}
            />
          ) : null
        }
        exitFocus={tab === "exit"}
        exitHandleLabel={t("edit.exitHandle", { side: sideWord(draft.exit.side), n: draft.exit.index + 1 })}
        onExitChange={moveExit}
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
        {/* Pictures, not words: the direction toggle turns the pictures on the tiles, so the choice shows. */}
        <OrientationToggle
          value={orientation}
          onChange={setOrientation}
          label={t("edit.add")}
          horizontalLabel={t("edit.horizontal")}
          verticalLabel={t("edit.vertical")}
        />
        <div className="grid grid-cols-2 gap-3">
          <PaletteTile kind="car" index={0} orientation={orientation} label={t("edit.addCar")} onAdd={() => add("car")} />
          <PaletteTile kind="truck" index={1} orientation={orientation} label={t("edit.addTruck")} onAdd={() => add("truck")} />
        </div>
        <p className="text-sm text-muted">{t("edit.vehiclesHint")}</p>
        {/* Rocks and broken cars never move when the map is played. */}
        <p className="mt-1 text-sm font-bold">{t("edit.blocks")}</p>
        <div className="grid grid-cols-2 gap-3">
          <PaletteTile kind="rock" orientation={orientation} label={t("edit.rock")} onAdd={() => addBlock("rock")} />
          <PaletteTile kind="wreck" orientation={orientation} label={t("edit.wreck")} onAdd={() => addBlock("wreck")} />
        </div>
        <p className="text-sm text-muted">{t("edit.blocksHint")}</p>
        {/* What is on the board, as pictures: tap one to select it. Also the direct way for keyboard and
            screen-reader users to pick any item. */}
        <ItemStrip
          label={t("edit.vehicles")}
          selectedId={state.selectedId}
          onSelect={(id) => dispatch({ type: "select", id })}
          items={[
            ...draft.vehicles.map((v, i) => ({
              id: v.id,
              kind: (v.kind === "truck" ? "truck" : "car") as "car" | "truck",
              orientation: v.orientation,
              index: i,
              escape: v.kind === "escape",
              label: t("edit.vehicleItem", { name: vehicleName(v), row: v.row + 1, col: v.col + 1 }),
            })),
            ...(draft.obstacles ?? []).map((block, index) => ({
              id: blockId(index),
              kind: block.kind,
              orientation: block.kind === "wreck" ? block.orientation : ("horizontal" as const),
              label: t("edit.blockItem", { name: blockName(index), row: block.row + 1, col: block.col + 1 }),
            })),
          ]}
        />
      </Plate>
      </TabPanel>

      <TabPanel id="exit" active={tab === "exit"}>
      <Plate>
        {/* No buttons: the gate itself is the control. Drag it on the board (any time, from any
            panel), or focus it and use the arrow keys. */}
        <p className="font-semibold">{t("edit.exitHint")}</p>
        <p className="well px-3.5 py-2 text-sm font-medium">
          {t("edit.exitNow", { side: sideWord(draft.exit.side), n: draft.exit.index + 1 })}
        </p>
        <p className="text-sm text-muted">{t("edit.exitAlignNote")}</p>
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
      </Plate>
      </TabPanel>

      <TabPanel id="check" active={tab === "check"}>
      <Plate>
        {problems.length > 0 ? (
          <div role="alert" className="flex flex-col gap-1">
            <p className="text-sm font-bold uppercase tracking-wider text-sun">{t("edit.problems")}</p>
            <ul className="list-disc ps-5 text-sm">
              {problems.map((p, i) => (
                <li key={i}>
                  {describeProblem(p, t, (id) => {
                    const found = draft.vehicles.find((v) => v.id === id);
                    return found ? vehicleName(found) : id;
                  })}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <p aria-live="polite" className="well px-3.5 py-2 font-semibold">
          {verdict()}
        </p>
        {/* The app measures the difficulty from the solver's numbers; the author does not choose it. */}
        <div className="well flex items-center justify-between gap-3 px-3.5 py-2">
          <span className="text-sm text-muted">{t("edit.difficulty")}</span>
          {measured ? (
            <span className="flex items-center gap-2 font-bold">
              <span aria-hidden="true" className="flex gap-0.5">
                {DIFFICULTY_ORDER.map((band, i) => (
                  <span
                    key={band}
                    className="h-2 w-2 rounded-[1px] bg-sun"
                    style={{ opacity: i <= DIFFICULTY_ORDER.indexOf(measured) ? 1 : 0.2 }}
                  />
                ))}
              </span>
              {t(`difficulty.${measured}` as const)}
            </span>
          ) : (
            <span className="text-sm text-muted">{t("edit.difficultyUnknown")}</span>
          )}
        </div>
        {measured ? <p className="text-sm text-muted">{t("edit.difficultyNote")}</p> : null}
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
              <ShareActions level={{ ...candidate, difficulty }} />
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
