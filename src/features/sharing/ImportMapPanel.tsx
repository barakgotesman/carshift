import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { BoardThumb } from "../../components/common/BoardThumb";
import { Plate } from "../../components/common/Plate";
import { PlateKey } from "../../components/common/PlateKey";
import { BUILT_IN_LEVELS } from "../../data/level-packs";
import { useI18n } from "../../hooks/useI18n";
import {
  LevelFileError,
  commitImport,
  prepareImport,
  type ImportPreview,
} from "../../services/import-export/level-share";
import { levelRepository } from "../../storage/level-repository";

/** Props of {@link ImportMapPanel}. */
export interface ImportMapPanelProps {
  /** Called after a map was added so the list can reload. */
  onImported: () => void;
  /** Called when the person closes the panel. */
  onClose: () => void;
}

/**
 * Import flow for a shared map: choose a file or paste JSON, see the
 * solver's verdict and a preview, then explicitly add it. Nothing is saved
 * until the person confirms, and an existing map is never overwritten.
 *
 * @param props - See {@link ImportMapPanelProps}.
 * @returns The import panel.
 */
export function ImportMapPanel({ onImported, onClose }: ImportMapPanelProps) {
  const { t } = useI18n();
  const [pasted, setPasted] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Stop any running solver check when the panel closes.
  useEffect(() => () => abortRef.current?.abort(), []);

  /**
   * Checks map text and shows the result; stores nothing.
   *
   * @param text - File or pasted contents.
   */
  const check = async (text: string) => {
    abortRef.current?.abort();
    const abort = new AbortController();
    abortRef.current = abort;
    setBusy(true);
    setPreview(null);
    setProblems([]);
    setMessage("");
    try {
      // Saved ids and built-in ids both count as taken, so nothing can shadow a built-in level.
      const taken = new Set([...(await levelRepository.list()).map((l) => l.id), ...BUILT_IN_LEVELS.map((l) => l.id)]);
      const result = await prepareImport(text, taken, abort.signal);
      if (!abort.signal.aborted) setPreview(result);
    } catch (error) {
      if (abort.signal.aborted) return;
      if (error instanceof LevelFileError) {
        if (error.code === "too-large") setMessage(t("import.tooLarge"));
        else if (error.code === "not-json") setMessage(t("import.notJson"));
        else {
          setMessage(t("import.invalid"));
          // Capped so a hostile file cannot flood the screen with messages.
          setProblems(error.issues.slice(0, 8).map((issue) => issue.message));
        }
      } else {
        setMessage(t("maps.loadFailed"));
      }
    } finally {
      if (!abort.signal.aborted) setBusy(false);
    }
  };

  /**
   * Reads the chosen file as text (never executed) and checks it.
   *
   * @param event - File input change event.
   */
  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    // Reset so choosing the same file again still fires a change event.
    input.value = "";
    if (!file) return;
    await check(await file.text());
  };

  /** Saves the previewed map after the person confirms. */
  const add = async () => {
    if (!preview) return;
    try {
      const saved = await commitImport(levelRepository, preview);
      setPreview(null);
      setPasted("");
      setMessage(t("import.added", { title: saved.title }));
      onImported();
    } catch {
      setMessage(t("import.saveFailed"));
    }
  };

  const verification = preview?.verification;
  const verdict = (): string => {
    if (!verification) return "";
    switch (verification.status) {
      case "verified":
        return t("edit.verified", { n: verification.solver?.minimumMoves ?? 0 });
      case "unsolvable":
        return t("import.unsolvable");
      case "not-verified":
        return t("edit.notVerified");
      case "replay-failed":
        return t("edit.replayFailed");
      default:
        return t("import.invalid");
    }
  };

  return (
    <Plate title={t("import.title")}>
      <p className="text-sm text-muted">{t("import.intro")}</p>
      <PlateKey tone="blue" onClick={() => fileInput.current?.click()}>
        {t("import.file")}
      </PlateKey>
      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => void handleFile(event)}
      />
      <label className="flex flex-col gap-1 text-sm font-bold">
        {t("import.paste")}
        {/* dir stays ltr: JSON keys and ids are language-neutral code. */}
        <textarea
          dir="ltr"
          value={pasted}
          rows={4}
          spellCheck={false}
          onChange={(e) => setPasted(e.target.value)}
          className="well px-3 py-2 font-mono text-sm font-normal"
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <PlateKey tone="blue" disabled={busy || pasted.trim() === ""} onClick={() => void check(pasted)}>
          {busy ? t("edit.checking") : t("import.check")}
        </PlateKey>
        <PlateKey tone="night" onClick={onClose}>
          {t("import.close")}
        </PlateKey>
      </div>

      <div role="status" aria-live="polite" className={message || problems.length > 0 ? "flex flex-col gap-1" : "sr-only"}>
        {message ? <p className="well px-3.5 py-2 text-sm font-semibold">{message}</p> : null}
        {problems.length > 0 ? (
          <ul className="list-disc ps-5 text-sm">
            {problems.map((problem, i) => (
              <li key={i}>{problem}</li>
            ))}
          </ul>
        ) : null}
      </div>

      {preview ? (
        <div className="flex flex-col gap-3 sm:flex-row">
          <BoardThumb level={preview.level} className="w-full sm:w-40" />
          <div className="flex flex-1 flex-col gap-2">
            {/* Imported text is rendered as text by React, never as HTML. */}
            <h3 className="font-display text-xl font-black">{preview.level.title}</h3>
            {preview.level.description ? <p className="text-sm">{preview.level.description}</p> : null}
            <p className="text-sm text-muted">
              {t(`difficulty.${preview.level.difficulty}` as const)} · {t("maps.vehicles", { n: preview.level.vehicles.length })}
            </p>
            <p className="well px-3.5 py-2 font-semibold">{verdict()}</p>
            {preview.idChanged ? <p className="text-sm">{t("import.idChanged")}</p> : null}
            <PlateKey tone="green" disabled={verification?.status !== "verified"} onClick={() => void add()}>
              {t("import.save")}
            </PlateKey>
          </div>
        </div>
      ) : null}
    </Plate>
  );
}
