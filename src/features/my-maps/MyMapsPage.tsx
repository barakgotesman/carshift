import { useCallback, useEffect, useState } from "react";
import { BoardThumb } from "../../components/common/BoardThumb";
import { PlateKey } from "../../components/common/PlateKey";
import type { LevelDefinition } from "../../game/engine";
import { useI18n } from "../../hooks/useI18n";
import { levelRepository } from "../../storage/level-repository";
import { ImportMapPanel } from "../sharing/ImportMapPanel";
import { ShareActions } from "../sharing/ShareActions";

/**
 * Lists the maps saved on this device with play, edit, duplicate and delete.
 * Delete needs a second tap, so one slip never erases a map.
 *
 * @returns The My Maps screen.
 */
export function MyMapsPage() {
  const { t } = useI18n();
  const [maps, setMaps] = useState<LevelDefinition[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  /** Reloads the list from storage. */
  const reload = useCallback(async () => {
    try {
      setMaps(await levelRepository.list());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    // Initial load of external (IndexedDB) data.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
  }, [reload]);

  /**
   * Saves a copy of a map under a new id.
   *
   * @param map - Map to copy.
   */
  const duplicate = async (map: LevelDefinition) => {
    const id = `custom-${crypto.randomUUID().slice(0, 8)}`;
    const copy: LevelDefinition = {
      ...map,
      id,
      title: t("maps.copyTitle", { title: map.title }).slice(0, 80),
      createdAt: new Date().toISOString(),
    };
    await levelRepository.save(copy, "created");
    await reload();
  };

  /**
   * Deletes a map after the confirming second tap.
   *
   * @param id - Map id.
   */
  const remove = async (id: string) => {
    if (confirmId !== id) {
      setConfirmId(id);
      return;
    }
    await levelRepository.delete(id);
    setConfirmId(null);
    await reload();
  };

  return (
    <div className="flex flex-col gap-5 pt-1">
      <PlateKey to="/" icon="back" size="icon" tone="night" label={t("maps.back")} className="w-fit rtl:[&_svg]:-scale-x-100" />
      <h1 className="font-display text-4xl font-black uppercase leading-none" style={{ fontStretch: "125%" }}>
        {t("maps.title")}
      </h1>
      <p className="text-muted">{t("maps.intro")}</p>
      {/* Stacked on phones; one row of three equal keys on wide screens. */}
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-3 lg:items-stretch lg:gap-4">
        <PlateKey to="/create" tone="orange" size="lg" className="w-full">
          {t("maps.new")}
        </PlateKey>
        <PlateKey to="/generate" tone="blue" className="w-full">
          {t("maps.generate")}
        </PlateKey>
        <PlateKey tone="paper" className="w-full" pressed={importing} onClick={() => setImporting((open) => !open)}>
          {t("import.open")}
        </PlateKey>
      </div>
      {importing ? <ImportMapPanel onImported={() => void reload()} onClose={() => setImporting(false)} /> : null}
      {failed ? <p role="alert">{t("maps.loadFailed")}</p> : null}
      {maps && maps.length === 0 ? <p className="plate plate-night p-4">{t("maps.empty")}</p> : null}
      <ul className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:gap-5">
        {(maps ?? []).map((map) => (
          <li key={map.id} className="plate plate-night flex flex-col gap-3 p-3 sm:flex-row">
            <BoardThumb level={map} className="w-full sm:w-40" />
            <div className="flex flex-1 flex-col gap-2">
              <h2 className="font-display text-xl font-black">{map.title}</h2>
              <p className="text-sm text-muted">
                {t(`difficulty.${map.difficulty}` as const)} · {t("maps.vehicles", { n: map.vehicles.length })}
              </p>
              <div className="flex flex-wrap gap-2">
                <PlateKey to={`/play/${map.id}`} tone="green" icon="play">
                  {t("maps.play")}
                </PlateKey>
                <PlateKey to={`/create/${map.id}`} tone="blue">
                  {t("maps.edit")}
                </PlateKey>
                <PlateKey onClick={() => void duplicate(map)}>{t("maps.duplicate")}</PlateKey>
                <ShareActions level={map} />
                <PlateKey tone={confirmId === map.id ? "orange" : "paper"} onClick={() => void remove(map.id)}>
                  {confirmId === map.id ? t("maps.confirmDelete") : t("maps.delete")}
                </PlateKey>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
