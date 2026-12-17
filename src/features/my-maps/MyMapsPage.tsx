import { useCallback, useEffect, useMemo, useState } from "react";
import { ObstacleGlyph } from "../../components/common/ObstacleGlyph";
import { PlateKey } from "../../components/common/PlateKey";
import { SegmentedControl } from "../../components/common/SegmentedControl";
import type { LevelDefinition } from "../../game/engine";
import { useI18n } from "../../hooks/useI18n";
import { levelRepository } from "../../storage/level-repository";
import { ImportMapPanel } from "../sharing/ImportMapPanel";
import { MapCard } from "./MapCard";

/** Search and sorting only appear once the list is long enough to need them. */
const TOOLS_FROM = 4;

/** How the list is ordered: as stored (newest saved first) or by name. */
type SortOrder = "newest" | "name";

/**
 * Lists the maps saved on this device. Play and Edit are always at hand; Duplicate, Share, Copy JSON
 * and Delete sit behind "More" on each card. Delete needs a second tap, so one slip never erases a map.
 * With a longer list there is a search box and a sort switch.
 *
 * @returns The My Maps screen.
 */
export function MyMapsPage() {
  const { t } = useI18n();
  const [maps, setMaps] = useState<LevelDefinition[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState<SortOrder>("newest");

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
    setMenuId(null);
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
    setMenuId(null);
    await reload();
  };

  /**
   * Opens or closes the "More" menu of one card. Only one is open at a time, and a pending delete is
   * forgotten when the menu closes, so the confirmation never lingers.
   *
   * @param id - Map id.
   */
  const toggleMenu = (id: string) => {
    setMenuId((current) => (current === id ? null : id));
    setConfirmId(null);
  };

  const total = maps?.length ?? 0;
  const showTools = total >= TOOLS_FROM;
  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matching = (maps ?? []).filter((map) => needle === "" || map.title.toLowerCase().includes(needle));
    return order === "name" ? [...matching].sort((a, b) => a.title.localeCompare(b.title)) : matching;
  }, [maps, query, order]);

  return (
    <div className="flex flex-col gap-5 pt-1">
      <PlateKey to="/" icon="back" size="icon" tone="night" label={t("maps.back")} className="w-fit rtl:[&_svg]:-scale-x-100" />
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl font-black uppercase leading-none" style={{ fontStretch: "125%" }}>
          {t("maps.title")}
        </h1>
        <p className="max-w-prose text-muted">{t("maps.intro")}</p>
      </div>

      {/* New map is the main action; the other two are quieter. Two columns on a phone, three on a wide screen. */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
        <PlateKey to="/create" tone="orange" className="col-span-2 w-full lg:col-span-1">
          {t("maps.new")}
        </PlateKey>
        <PlateKey to="/generate" tone="paper" className="w-full">
          {t("maps.generate")}
        </PlateKey>
        <PlateKey tone="paper" className="w-full" pressed={importing} onClick={() => setImporting((open) => !open)}>
          {t("import.open")}
        </PlateKey>
      </div>
      {importing ? <ImportMapPanel onImported={() => void reload()} onClose={() => setImporting(false)} /> : null}
      {failed ? <p role="alert">{t("maps.loadFailed")}</p> : null}

      {showTools ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex flex-1 flex-col gap-1.5">
            <label htmlFor="maps-search" className="text-sm font-bold">
              {t("maps.search")}
            </label>
            <input
              id="maps-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="well min-h-12 w-full px-3 text-base font-normal"
            />
          </div>
          <div className="sm:w-60">
            <SegmentedControl<SortOrder>
              label={t("maps.sort")}
              options={[
                { value: "newest", label: t("maps.sortNewest") },
                { value: "name", label: t("maps.sortName") },
              ]}
              value={order}
              onChange={setOrder}
            />
          </div>
        </div>
      ) : null}

      {maps && total > 0 ? (
        <p role="status" aria-live="polite" className="text-sm text-muted">
          {visible.length === total ? t("maps.count", { n: total }) : t("maps.shown", { shown: visible.length, total })}
        </p>
      ) : null}

      {maps && total === 0 ? (
        // An empty list says what to do next instead of only reporting that it is empty.
        <div className="plate plate-night hatched flex flex-col items-center gap-3 p-8 text-center">
          <svg viewBox="0 0 2 1" width={96} height={48} aria-hidden="true">
            <ObstacleGlyph block={{ kind: "wreck", row: 0, col: 0, length: 2, orientation: "horizontal" }} />
          </svg>
          <p className="max-w-sm">{t("maps.empty")}</p>
        </div>
      ) : null}

      {maps && total > 0 && visible.length === 0 ? <p className="plate plate-night p-4">{t("maps.noMatch")}</p> : null}

      <ul className="flex list-none flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-5">
        {visible.map((map) => (
          <MapCard
            key={map.id}
            map={map}
            menuOpen={menuId === map.id}
            confirmingDelete={confirmId === map.id}
            onToggleMenu={() => toggleMenu(map.id)}
            onDuplicate={() => void duplicate(map)}
            onDelete={() => void remove(map.id)}
          />
        ))}
      </ul>
    </div>
  );
}
